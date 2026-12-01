import { Mount, UiSchema } from "@effect/ui";
import {
  evaluateGesture,
  pointerSlotOf,
  type EditEvaluation,
  type EditGesture,
} from "@omnisuite/calendar-core";
import { Effect, Queue, Schema, Stream } from "effect";
import {
  beginGesture,
  cancelGesture,
  quiet,
  resizeEdges,
  retargetGesture,
  settleGesture,
  showEvaluation,
  type EditorContext,
  type EditorState,
  type EditorStep,
} from "./editor.js";
import { followPointerGestures, type Point } from "./pointer-gesture.js";

// Pointer editing: a move begins by the pointer gesture start rule, and a resize begins at once
// on a resize handle. The mount on the root measures the DOM and reports facts in slot units;
// `applyPointerFact` turns them into the gesture through the editor, with no DOM.

/**
 * What the pointer did, measured: `slot` is its position along the time axis, in slots, or null
 * when the lane it is measured against is not there or has no width.
 */
export const PointerFact = UiSchema.TaggedEnum({
  /** A move was picked up, or a resize handle pressed, on an occurrence. */
  Pressed: {
    operation: Schema.Literals(["move", "resize"]),
    edge: Schema.optional(Schema.Literals(resizeEdges)),
    eventId: Schema.String,
    resourceId: Schema.String,
    slot: Schema.NullOr(Schema.Number),
    /** The resource row under the pointer, if any. */
    targetResourceId: Schema.NullOr(Schema.String),
  },
  Moved: { slot: Schema.NullOr(Schema.Number), targetResourceId: Schema.NullOr(Schema.String) },
  /**
   * The pointer was released; `canceled` by Escape or by the browser. `at` is where it was let
   * go, without which the gesture ends where the pointer was last recorded.
   */
  Released: {
    canceled: Schema.Boolean,
    at: Schema.optional(
      Schema.Struct({
        slot: Schema.NullOr(Schema.Number),
        targetResourceId: Schema.NullOr(Schema.String),
      }),
    ),
  },
});
export type PointerFact = typeof PointerFact.Type;

/**
 * Where the pointer was when what the gesture would do last changed, and where it began. It is
 * not every position: a move that changes nothing is not recorded.
 */
export const PointerPosition = Schema.Struct({
  startSlot: Schema.Number,
  slot: Schema.NullOr(Schema.Number),
  targetResourceId: Schema.NullOr(Schema.String),
});
export type PointerPosition = typeof PointerPosition.Type;

/** An editor state with the pointer's position, for the length of a pointer gesture. */
export interface PointerState extends EditorState {
  readonly pointer: PointerPosition | null;
}

/**
 * What releasing the pointer at `pointer` would do; undefined while a move is over no resource,
 * or while the pointer cannot be measured along the time axis. An edge follows the pointer along
 * the time axis wherever the pointer is vertically.
 */
const evaluatePointer = (
  context: EditorContext,
  gesture: EditGesture,
  pointer: PointerPosition,
): EditEvaluation<any> | undefined =>
  pointer.slot === null
    ? undefined
    : evaluateGesture(context.timeline, context.editing, gesture, {
        shift: { slots: pointer.slot - pointer.startSlot },
        targetResourceId: pointer.targetResourceId ?? undefined,
      });

/**
 * Shows what releasing at `pointer` would do. The pointer moves far more often than that
 * changes: a move that changes nothing returns the state it was given, so nothing is drawn
 * again.
 */
const showAt = <S extends PointerState>(
  state: S,
  context: EditorContext,
  pointer: PointerPosition,
): EditorStep<S> => {
  if (!state.gesture) return quiet(state);
  const targeted =
    state.gesture.operation === "move" && pointer.targetResourceId !== null
      ? retargetGesture(state, pointer.targetResourceId)
      : state;
  const step = showEvaluation(targeted, evaluatePointer(context, targeted.gesture!, pointer));
  return step.state === state && state.pointer
    ? step
    : { ...step, state: { ...step.state, pointer } };
};

/** Shows the pointer gesture again where the pointer is, as after the props changed. */
export const reevaluatePointer = <S extends PointerState>(
  state: S,
  context: EditorContext,
): EditorStep<S> =>
  state.gesture?.input === "pointer" && state.pointer
    ? showAt(state, context, state.pointer)
    : quiet(state);

/** The next state after a fact the pointer mount reported. */
export function applyPointerFact<S extends PointerState>(
  state: S,
  context: EditorContext,
  fact: PointerFact,
): EditorStep<S> {
  const ignored = quiet(state);
  switch (fact._tag) {
    case "Pressed": {
      const begun = beginGesture(state, context, {
        input: "pointer",
        operation: fact.operation,
        eventId: fact.eventId,
        resourceId: fact.resourceId,
        edge: fact.edge,
      });
      if (!begun) return ignored;
      // Without a lane to measure against there is no destination, wherever the gesture began.
      return showAt({ ...begun, pointer: null }, context, {
        startSlot: fact.slot ?? 0,
        slot: fact.slot,
        targetResourceId: fact.targetResourceId,
      });
    }
    case "Moved":
      return state.gesture?.input === "pointer" && state.pointer
        ? showAt(state, context, {
            ...state.pointer,
            slot: fact.slot,
            targetResourceId: fact.targetResourceId,
          })
        : ignored;
    case "Released": {
      const { gesture, pointer } = state;
      if (gesture?.input !== "pointer") return ignored;
      if (fact.canceled || !pointer)
        return quiet({ ...cancelGesture(state, "escape"), pointer: null });
      // Where the pointer was let go, which a move that changed nothing did not record.
      const last = fact.at ? { ...pointer, ...fact.at } : pointer;
      const shown = fact.at ? showAt(state, context, last) : ignored;
      const settled = settleGesture(
        shown.state,
        context,
        evaluatePointer(context, shown.state.gesture!, last),
      );
      return {
        state: { ...settled.state, pointer: null },
        notices: [...shown.notices, ...settled.notices],
      };
    }
  }
}

// ---------------------------------------------------------------------------
// The DOM side: one mount on the root
// ---------------------------------------------------------------------------

const rowOf = (element: Element) =>
  element.closest<HTMLElement>("[data-timeline-row][data-resource-id]");

/**
 * Follows the pointer over one timeline. A press on an event with `data-movable` moves it; a
 * press on a `data-timeline-resize-handle` resizes it. While a gesture is followed, its position
 * is measured against the lanes, in slots of the timeline's `span`, and against the rows under
 * the pointer inside the viewport, which scrolls while the pointer nears its edge.
 *
 * `source` is the row of the pointer gesture the editor follows, or null. When it goes back to
 * null under a gesture the editor ended, such as for an event that changed, the drag stops.
 * `refused` counts the presses the editor did not take, such as one during a keyboard gesture:
 * when it goes up under a press, that press is let go, and its drag stops.
 */
export const TimelinePointer = Mount.makeStream(
  "TimelinePointer",
  {
    args: {
      span: Schema.Number,
      source: Schema.NullOr(Schema.String),
      refused: Schema.Number,
    },
  },
  (node: HTMLElement, args, changes) =>
    Stream.callback<PointerFact>((queue) =>
      Effect.gen(function* () {
        let span = args.span;
        let refused = args.refused;
        const offer = (fact: PointerFact) => Queue.offerUnsafe(queue, fact);

        const lanes = () =>
          Array.from(node.querySelectorAll<HTMLElement>("[data-timeline-lane]")).flatMap((lane) => {
            const row = rowOf(lane);
            return row ? [{ lane, row, resourceId: row.dataset.resourceId! }] : [];
          });
        // From the lane's inline start, so a lane that runs right to left is not mirrored.
        const slotAt = (x: number, resourceId: string) => {
          const lane = lanes().find((entry) => entry.resourceId === resourceId)?.lane;
          if (!lane) return null;
          return (
            pointerSlotOf(
              { span },
              lane.getBoundingClientRect(),
              x,
              getComputedStyle(lane).direction === "rtl" ? "rtl" : "ltr",
            ) ?? null
          );
        };
        // The resource row under the point, by its measured position; groups have none.
        const targetAt = (point: Point) => {
          const view = node.querySelector("[data-timeline-viewport]")?.getBoundingClientRect();
          if (
            view &&
            (point.x < view.left ||
              point.x >= view.right ||
              point.y < view.top ||
              point.y >= view.bottom)
          )
            return null;
          for (const { lane, row, resourceId } of lanes()) {
            const box = row.getBoundingClientRect();
            const across = lane.getBoundingClientRect();
            if (
              point.y >= box.top &&
              point.y < box.bottom &&
              point.x >= across.left &&
              point.x < across.right
            )
              return resourceId;
          }
          return null;
        };
        // Above or below the lanes, as over the axis, the pointer counts as on the nearest row
        // that shows, so that the preview holds there while the rows scroll. Beside them, over
        // the resource column or out of the viewport, it has no position: there the gesture has
        // no destination, and a release cancels it, so the event stays where it was.
        const onLanes = ({ x, y }: Point): Point | undefined => {
          const area = scrollArea();
          if (!area) return { x, y };
          if (x < area.left || x >= area.right) return undefined;
          const rows = lanes()
            .map(({ row }) => row.getBoundingClientRect())
            .filter((box) => box.bottom > area.top && box.top < area.bottom);
          const top = Math.max(area.top, ...rows.map((box) => box.top).slice(0, 1));
          const bottom = Math.min(area.bottom, ...rows.map((box) => box.bottom).slice(-1));
          return { x, y: Math.max(top, Math.min(bottom - 1, y)) };
        };
        const positionAt = (point: Point, sourceResourceId: string) => {
          const at = onLanes(point);
          return at
            ? { slot: slotAt(at.x, sourceResourceId), targetResourceId: targetAt(at) }
            : { slot: null, targetResourceId: null };
        };
        // The part of the viewport the lanes show through: below the axis, and past the
        // resource column when it sticks to the inline start.
        const scrollArea = () => {
          const viewport = node.querySelector<HTMLElement>("[data-timeline-viewport]");
          if (!viewport) return undefined;
          const box = viewport.getBoundingClientRect();
          const axis = viewport.querySelector("[data-timeline-axis]")?.getBoundingClientRect();
          return {
            element: viewport,
            top: axis ? Math.max(box.top, Math.min(axis.bottom, box.bottom)) : box.top,
            right: box.right,
            bottom: box.bottom,
            left: axis
              ? Math.max(box.left, Math.min(axis.left + viewport.scrollLeft, box.right))
              : box.left,
          };
        };

        const control = yield* followPointerGestures<{
          readonly operation: "move" | "resize";
          readonly eventId: string;
          readonly resourceId: string;
          readonly edge?: "start" | "end";
        }>(node, {
          pick: (target) => {
            const handle = target.closest<HTMLElement>("[data-timeline-resize-handle]");
            const edge = handle?.dataset.edge;
            const element = handle
              ? handle.closest<HTMLElement>("[data-timeline-event]")
              : target.closest<HTMLElement>(
                  "[data-timeline-event][data-movable][data-occurrence-id]",
                );
            if (!element || (handle && edge !== "start" && edge !== "end")) return undefined;
            const eventId = element.getAttribute("data-event-id");
            const resourceId = element.parentElement && rowOf(element)?.dataset.resourceId;
            if (!eventId || !resourceId) return undefined;
            return handle
              ? {
                  element,
                  resize: true,
                  press: {
                    operation: "resize",
                    eventId,
                    resourceId,
                    edge: edge as "start" | "end",
                  },
                }
              : { element, resize: false, press: { operation: "move", eventId, resourceId } };
          },
          started: (press, from) =>
            offer(
              PointerFact.Pressed({
                ...press,
                slot: slotAt(from.x, press.resourceId),
                targetResourceId: targetAt(from),
              }),
            ),
          moved: (press, at) => offer(PointerFact.Moved(positionAt(at, press.resourceId))),
          // Measured now: the editor records a position only when what it would do changes.
          released: (press, canceled, at) =>
            offer(
              PointerFact.Released({
                canceled,
                ...(!canceled && { at: positionAt(at, press.resourceId) }),
              }),
            ),
          scrollArea,
        });
        control.sync({ enabled: true, busy: args.source !== null });

        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            span = next.span;
            // The editor never took the press, such as one during a keyboard gesture.
            if (next.refused !== refused) control.refuse();
            refused = next.refused;
            // A gesture the editor took and then ended itself is let go without a release.
            control.sync({ enabled: true, busy: next.source !== null });
          }),
        ).pipe(Effect.forkScoped);
      }),
    ),
);
