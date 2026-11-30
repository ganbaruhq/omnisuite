import { Mount, UiSchema } from "@effect/ui";
import {
  Accessibility,
  DragDropManager,
  Draggable,
  Feedback,
  PointerActivationConstraints,
  PointerSensor,
} from "@dnd-kit/dom";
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

// Pointer editing: a move is a dnd-kit drag that begins after the
// pointer is held on an event, and a resize begins at once on a resize handle. The mount on the
// root measures the DOM and reports facts in slot units; `applyPointerFact` turns them into the
// gesture through the editor, with no DOM.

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

interface Point {
  readonly x: number;
  readonly y: number;
}

// A drag begins after the pointer has been held in place. A mouse cannot scroll by dragging, so
// its move begins the drag without the hold.
const sensors = [
  PointerSensor.configure({
    activationConstraints: (event) => [
      event.pointerType === "mouse"
        ? new PointerActivationConstraints.Distance({ value: 6 })
        : new PointerActivationConstraints.Delay({ value: 200, tolerance: 8 }),
    ],
    // A press on a resize handle resizes at once; it must not also be held for a move.
    preventActivation: (event, source) =>
      (event.target instanceof Element &&
        event.target.closest("[data-timeline-resize-handle]") !== null) ||
      PointerSensor.defaults.preventActivation?.(event, source) === true,
  }),
];

const rowOf = (element: Element) =>
  element.closest<HTMLElement>("[data-timeline-row][data-resource-id]");

/**
 * Follows the pointer over one timeline. The root's events with `data-movable` are dnd-kit
 * draggables, kept in step with the DOM; a press on a `data-timeline-resize-handle` starts a
 * resize. While a gesture is followed, its position is measured against the lanes, in slots of
 * the timeline's `span`, and against the rows under the pointer inside the viewport.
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
        const document = node.ownerDocument;
        let span = args.span;
        let refused = args.refused;
        // The gesture followed here, from the press until the release.
        let following:
          | {
              readonly operation: "move" | "resize";
              readonly sourceResourceId: string;
              /** The pointer that pressed: another one neither steers nor ends the gesture. */
              readonly pointerId: number | undefined;
              point: Point;
              /** Whether the editor has taken the gesture up, so a null `source` ends it. */
              taken: boolean;
            }
          | undefined;
        let stopFollowing: (() => void) | undefined;
        const offer = (fact: PointerFact) => Queue.offerUnsafe(queue, fact);
        // Where the pointer went down and where it last was. A mouse's drag begins on the move
        // that carried it far enough: the press is where it went down, and that move is the
        // gesture's first.
        let down: { readonly pointerId: number; readonly point: Point } | undefined;
        let last: { readonly pointerId: number; readonly point: Point } | undefined;
        const seen = (event: PointerEvent) => ({
          pointerId: event.pointerId,
          point: { x: event.clientX, y: event.clientY },
        });
        const onAnyDown = (event: PointerEvent) => {
          down = last = seen(event);
        };
        const onAnyMove = (event: PointerEvent) => {
          last = seen(event);
        };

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
        const positionAt = (point: Point, sourceResourceId: string) => ({
          slot: slotAt(point.x, sourceResourceId),
          targetResourceId: targetAt(point),
        });
        const measure = (point: Point) => {
          if (!following) return;
          following.point = point;
          offer(PointerFact.Moved(positionAt(point, following.sourceResourceId)));
        };
        const isOtherPointer = (event: PointerEvent) =>
          following?.pointerId !== undefined && event.pointerId !== following.pointerId;
        const press = (
          operation: "move" | "resize",
          element: Element,
          point: Point,
          pointerId: number | undefined,
          edge?: "start" | "end",
        ) => {
          const eventId = element.getAttribute("data-event-id");
          const resourceId = element.parentElement && rowOf(element)?.dataset.resourceId;
          if (!eventId || !resourceId) return false;
          following = { operation, sourceResourceId: resourceId, pointerId, point, taken: false };
          offer(
            PointerFact.Pressed({
              operation,
              ...(edge && { edge }),
              eventId,
              resourceId,
              slot: slotAt(point.x, resourceId),
              targetResourceId: targetAt(point),
            }),
          );
          return true;
        };
        // While a gesture is followed, the pointer is followed on the document, so it goes on
        // wherever the pointer is. Scrolling moves the rows under a still pointer.
        const follow = (extra: () => () => void) => {
          const onMove = (event: PointerEvent) => {
            if (!isOtherPointer(event)) measure({ x: event.clientX, y: event.clientY });
          };
          const onScroll = () => following && measure(following.point);
          document.addEventListener("pointermove", onMove, true);
          document.addEventListener("scroll", onScroll, true);
          const removeExtra = extra();
          stopFollowing = () => {
            document.removeEventListener("pointermove", onMove, true);
            document.removeEventListener("scroll", onScroll, true);
            removeExtra();
          };
        };
        const end = (canceled: boolean) => {
          if (!following) return;
          // Measured now: the editor records a position only when what it would do changes.
          const at = canceled ? undefined : positionAt(following.point, following.sourceResourceId);
          following = undefined;
          stopFollowing?.();
          stopFollowing = undefined;
          offer(PointerFact.Released({ canceled, ...(at && { at }) }));
        };

        // Moves: dnd-kit, without its floating clone and its announcements, which the calendar
        // draws itself.
        const manager = yield* Effect.acquireRelease(
          Effect.sync(
            () =>
              new DragDropManager({
                sensors,
                plugins: (defaults) =>
                  defaults.filter((plugin) => plugin !== Feedback && plugin !== Accessibility),
              }),
          ),
          (manager) => Effect.sync(() => manager.destroy()),
        );
        manager.monitor.addEventListener("dragstart", (event) => {
          const element = event.operation.source?.element;
          const activator = event.operation.activatorEvent;
          const point =
            activator && "clientX" in activator
              ? { x: (activator as PointerEvent).clientX, y: (activator as PointerEvent).clientY }
              : undefined;
          if (!element || !point || following) return;
          const pointerId = (activator as Partial<PointerEvent>).pointerId;
          const from = down && down.pointerId === pointerId ? down.point : point;
          if (!press("move", element, from, pointerId)) return;
          follow(() => () => {});
          if (last && last.pointerId === pointerId) measure(last.point);
        });
        manager.monitor.addEventListener("dragend", (event) => {
          if (following?.operation === "move") end(event.canceled);
        });

        const draggables = new Map<Element, Draggable>();
        const sync = () => {
          const movable = new Set(
            node.querySelectorAll("[data-timeline-event][data-movable][data-occurrence-id]"),
          );
          for (const [element, draggable] of draggables)
            if (!movable.has(element) || !element.isConnected) {
              draggable.destroy();
              draggables.delete(element);
            }
          for (const element of movable)
            if (!draggables.has(element))
              draggables.set(
                element,
                new Draggable(
                  { id: element.getAttribute("data-occurrence-id")!, element },
                  manager,
                ),
              );
        };
        const observer = new MutationObserver(sync);

        // Resizes: a press on a handle resizes at once, followed until the release or Escape.
        const onPointerDown = (event: PointerEvent) => {
          if (following || event.defaultPrevented || !event.isPrimary || event.button !== 0) return;
          const handle =
            event.target instanceof Element
              ? event.target.closest<HTMLElement>("[data-timeline-resize-handle]")
              : null;
          const element = handle?.closest("[data-timeline-event]");
          const edge = handle?.dataset.edge;
          if (!handle || !element || !node.contains(handle) || (edge !== "start" && edge !== "end"))
            return;
          // No text selection, and no native drag, while the edge is followed.
          event.preventDefault();
          const point = { x: event.clientX, y: event.clientY };
          if (!press("resize", element, point, event.pointerId, edge)) return;
          follow(() => {
            const onUp = (up: PointerEvent) => {
              if (isOtherPointer(up)) return;
              if (following) following.point = { x: up.clientX, y: up.clientY };
              end(false);
            };
            const onCancel = (cancel: PointerEvent) => {
              if (!isOtherPointer(cancel)) end(true);
            };
            const onKey = (key: KeyboardEvent) => {
              if (key.key !== "Escape") return;
              key.preventDefault();
              end(true);
            };
            document.addEventListener("pointerup", onUp, true);
            document.addEventListener("pointercancel", onCancel, true);
            document.addEventListener("keydown", onKey, true);
            return () => {
              document.removeEventListener("pointerup", onUp, true);
              document.removeEventListener("pointercancel", onCancel, true);
              document.removeEventListener("keydown", onKey, true);
            };
          });
        };

        yield* Effect.acquireRelease(
          Effect.sync(() => {
            sync();
            observer.observe(node, {
              subtree: true,
              childList: true,
              attributes: true,
              attributeFilter: ["data-movable", "data-occurrence-id"],
            });
            node.addEventListener("pointerdown", onPointerDown);
            node.addEventListener("pointerdown", onAnyDown, true);
            document.addEventListener("pointermove", onAnyMove, true);
          }),
          () =>
            Effect.sync(() => {
              observer.disconnect();
              node.removeEventListener("pointerdown", onPointerDown);
              node.removeEventListener("pointerdown", onAnyDown, true);
              document.removeEventListener("pointermove", onAnyMove, true);
              stopFollowing?.();
              stopFollowing = undefined;
              following = undefined;
              for (const draggable of draggables.values()) draggable.destroy();
              draggables.clear();
            }),
        );

        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            span = next.span;
            const wasRefused = next.refused !== refused;
            refused = next.refused;
            if (!following) return;
            if (next.source !== null) {
              following.taken = true;
              return;
            }
            if (!following.taken && !wasRefused) return;
            // The editor ended the gesture itself, or never took the press: let go without
            // reporting a release.
            const wasMove = following.operation === "move";
            following = undefined;
            stopFollowing?.();
            stopFollowing = undefined;
            if (wasMove) manager.actions.stop({ canceled: true });
          }),
        ).pipe(Effect.forkScoped);
      }),
    ),
);
