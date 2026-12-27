import {
  decodeEditingResult,
  editFingerprintOf,
  evaluateMove,
  type Editing,
} from "@omnisuite/calendar-core";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import {
  capacityLayout,
  type CapacityEvent,
  type CapacityLanes,
  type CapacityLayout,
  type CapacityLayoutInput,
  type CapacityPlacement,
  type CapacityResource,
  type CapacityRow,
} from "./capacity.ts";
import { followDrags, type Area, type Point } from "./pointer-drag.ts";

/** Where an event was dropped. Nothing changes until the parent passes the event back moved. */
export interface CapacityMove<T extends CapacityEvent = CapacityEvent> {
  /** The event as it was supplied. */
  readonly event: T;
  /** The new times, as UTC instants. */
  readonly start: string;
  readonly end: string;
  /** The event's resources after the move: the target in place of the source. */
  readonly resourceIds: readonly string[];
  readonly sourceResourceId: string;
  readonly targetResourceId: string;
  /** Whether the event would be over the target's limit. */
  readonly overLimit: boolean;
}

/** What a move in progress would do if it ended now. */
export interface CapacityDrop<T extends CapacityEvent> {
  /** False when the event would stay where it is. */
  readonly changed: boolean;
  readonly move: CapacityMove<T>;
  readonly placement: CapacityPlacement<T>;
  /** The target's row as it would be after the drop. */
  readonly row: CapacityRow<CapacityResource, T>;
}

interface Gesture {
  readonly input: "pointer" | "keyboard";
  readonly eventId: string;
  readonly sourceResourceId: string;
  /** Undefined while the pointer is beside the board. */
  readonly targetResourceId: string | undefined;
  /** How far the event has moved: columns for the pointer, whole snap steps for the keyboard. */
  readonly by: number;
  /** The event's values when the gesture began. */
  readonly fingerprint: string;
}

/** The rules of a movable board, or undefined when `snap` is not a duration in one unit. */
export function movingOf(snap: string): Editing | undefined {
  const decoded = decodeEditingResult({ snap, startEditable: true, resourceEditable: true });
  return decoded._tag === "Success" ? decoded.success : undefined;
}

/** What dropping an event would do, with the target's limit applied to it where it lands. */
export function dropOf<R extends CapacityResource, T extends CapacityEvent>(
  input: CapacityLayoutInput<R, T>,
  layout: CapacityLayout<R, T>,
  editing: Editing,
  gesture: Pick<Gesture, "input" | "eventId" | "sourceResourceId" | "targetResourceId" | "by">,
): CapacityDrop<T> | undefined {
  const { eventId, sourceResourceId, targetResourceId, by } = gesture;
  const event = input.events.find(({ id }) => id === eventId);
  if (!event || targetResourceId === undefined) return undefined;
  const result = evaluateMove(layout.timeline, editing, {
    eventId,
    sourceResourceId,
    targetResourceId,
    ...(by !== 0 && { shift: gesture.input === "pointer" ? { slots: by } : { steps: by } }),
  });
  if (result.status !== "allowed" && result.status !== "unchanged") return undefined;
  const { start, end, resourceIds } = result.proposal.after;
  const row = capacityLayout({
    ...input,
    events: input.events.map((item) =>
      item === event ? { ...item, start, end, resourceIds } : item,
    ),
  })?.rows.find(({ resource }) => resource.id === targetResourceId);
  const isMoved = (item: CapacityPlacement<T>) => item.event.id === eventId;
  const over = row?.overflow.placements.find(isMoved);
  const placement = over ?? row?.within.placements.find(isMoved);
  return (
    row &&
    placement && {
      changed: result.status === "allowed",
      placement,
      row,
      move: {
        event,
        start,
        end,
        resourceIds,
        sourceResourceId,
        targetResourceId,
        overLimit: over !== undefined,
      },
    }
  );
}

/**
 * The lanes of a target row while an event is held over it: laid out as after the drop, with the
 * held event's own rendering, when this is its row, still where it was. The lanes never get
 * fewer, so the rows below do not jump up under the pointer.
 */
export function lanesAround<T extends CapacityEvent>(
  after: CapacityLanes<T>,
  before: CapacityLanes<T>,
  heldId: string,
  isSource: boolean,
  events: readonly T[],
): CapacityLanes<T> & { readonly preview: CapacityPlacement<T> | undefined } {
  const isHeld = ({ event }: CapacityPlacement<T>) => event.id === heldId;
  const held = isSource ? before.placements.find(isHeld) : undefined;
  const placements = after.placements.filter((item) => !isHeld(item));
  if (held) {
    // In its usual place in the list: moving its element would take the focus from it.
    const isLater = ({ start, event }: CapacityPlacement<T>) =>
      start.epochMilliseconds === held.start.epochMilliseconds
        ? events.indexOf(event) > events.indexOf(held.event)
        : start.epochMilliseconds > held.start.epochMilliseconds;
    const next = placements.findIndex(isLater);
    placements.splice(next === -1 ? placements.length : next, 0, held);
  }
  return {
    placements,
    preview: after.placements.find(isHeld),
    laneCount: Math.max(after.laneCount, before.laneCount),
  };
}

const clamp = (value: number, low: number, high: number) =>
  Math.max(low, Math.min(value, Math.max(low, high)));

/** The part of the board events show in: under the sticky axis and beside the sticky column. */
function areaOf(board: HTMLElement): Area {
  const rect = board.getBoundingClientRect();
  const left = rect.left + board.clientLeft;
  const right = left + board.clientWidth;
  const header = board.querySelector("[data-capacity-header]")!.getBoundingClientRect();
  const column = board.querySelector("[data-capacity-column]")!.getBoundingClientRect();
  const rtl = getComputedStyle(board).direction === "rtl";
  return {
    top: header.bottom,
    bottom: rect.top + board.clientTop + board.clientHeight,
    left: rtl ? left : column.right,
    right: rtl ? column.left : right,
  };
}

/** The pointer's place on the axis, in columns from the start of the range. */
function columnAt(board: HTMLElement, { x }: Point, span: number) {
  const axis = board.querySelector("[data-capacity-axis]")!.getBoundingClientRect();
  const rtl = getComputedStyle(board).direction === "rtl";
  return ((rtl ? axis.right - x : x - axis.left) / axis.width) * span;
}

/** The resource under the pointer; above or below the board, the nearest that shows. */
function rowAt(board: HTMLElement, { x, y }: Point) {
  const area = areaOf(board);
  if (x < area.left || x > area.right) return undefined;
  const at = clamp(y, area.top, area.bottom - 1);
  const rows = [...board.querySelectorAll<HTMLElement>("[data-resource-id]")];
  const row = rows.findLast((item) => item.getBoundingClientRect().top <= at) ?? rows[0];
  return row?.dataset.resourceId;
}

export type CapacityMoveStatus = "moving" | "moved" | "cancelled";

export interface CapacityDragOptions<R extends CapacityResource, T extends CapacityEvent> {
  readonly board: HTMLElement | null;
  readonly input: CapacityLayoutInput<R, T>;
  readonly layout: CapacityLayout<R, T> | undefined;
  /** Undefined for a read-only board. */
  readonly editing: Editing | undefined;
  readonly onMove: ((move: CapacityMove<T>) => void) | undefined;
}

/** Moves events of a board by pointer and by keyboard, and says what a drop would do. */
export function useCapacityDrag<R extends CapacityResource, T extends CapacityEvent>(
  options: CapacityDragOptions<R, T>,
) {
  const { board, input, layout, editing } = options;
  const [gesture, setGesture] = useState<Gesture>();
  const [outcome, setOutcome] = useState<{ status: CapacityMoveStatus; drop?: CapacityDrop<T> }>();
  const latest = useRef(options);
  // Event handlers run between renders, so they read the gesture here.
  const active = useRef<Gesture>(undefined);
  /** Finds what is under the resting pointer again. */
  const locate = useRef<() => void>(undefined);
  const refocus = useRef<{ eventId: string; resourceId: string }>(undefined);
  const enabled = editing !== undefined && layout !== undefined;

  const show = (next: Gesture | undefined) => {
    active.current = next;
    setGesture(next);
  };
  const evaluate = (next: Gesture) => {
    const now = latest.current;
    return now.layout && now.editing && dropOf(now.input, now.layout, now.editing, next);
  };
  const fingerprintOf = (eventId: string) => {
    const event = latest.current.layout?.timeline.events.find(({ id }) => id === eventId);
    return event && editFingerprintOf(event);
  };
  const begin = (kind: Gesture["input"], eventId: string, resourceId: string) => {
    const fingerprint = fingerprintOf(eventId);
    if (active.current || fingerprint === undefined) return;
    setOutcome(undefined);
    show({
      input: kind,
      eventId,
      sourceResourceId: resourceId,
      targetResourceId: resourceId,
      by: 0,
      fingerprint,
    });
  };
  const finish = (canceled: boolean) => {
    const ended = active.current;
    if (!ended) return;
    show(undefined);
    const drop = canceled ? undefined : evaluate(ended);
    if (!drop?.changed) return setOutcome({ status: "cancelled" });
    refocus.current = { eventId: ended.eventId, resourceId: drop.move.targetResourceId };
    setOutcome({ status: "moved", drop });
    latest.current.onMove?.(drop.move);
  };
  const handlers = useRef({ begin, finish });

  useLayoutEffect(() => {
    latest.current = options;
    handlers.current = { begin, finish };
    // An event that changed or went away under the gesture is no longer the one picked up.
    const held = active.current;
    if (held && fingerprintOf(held.eventId) !== held.fingerprint) finish(true);
  });

  // A moved event is drawn anew in its new row, and takes the focus with it.
  useLayoutEffect(() => {
    const target = refocus.current;
    if (!board || !target) return;
    refocus.current = undefined;
    board
      .querySelector<HTMLElement>(
        `[data-resource-id="${CSS.escape(target.resourceId)}"] [data-event-id="${CSS.escape(target.eventId)}"] [data-capacity-event]`,
      )
      ?.focus({ preventScroll: true });
  }, [board, layout]);

  useEffect(() => {
    if (!board || !enabled) return;
    let grabbedAt = 0;
    let pointer: Point | undefined;
    const follow = () => {
      const held = active.current;
      const shown = latest.current.layout;
      if (held?.input !== "pointer" || !pointer || !shown) return;
      const targetResourceId = rowAt(board, pointer);
      const by = columnAt(board, pointer, shown.span) - grabbedAt;
      if (targetResourceId !== held.targetResourceId || by !== held.by)
        show({ ...held, targetResourceId, by });
    };
    locate.current = follow;
    const stop = followDrags(board, {
      pick: (target) =>
        active.current
          ? undefined
          : (target.closest<HTMLElement>("[data-capacity-event]") ?? undefined),
      area: () => areaOf(board),
      started: (element, from) => {
        pointer = from;
        const eventId = element.closest<HTMLElement>("[data-event-id]")!.dataset.eventId!;
        const row = element.closest<HTMLElement>("[data-resource-id]")!.dataset.resourceId!;
        grabbedAt = columnAt(board, from, latest.current.layout!.span);
        handlers.current.begin("pointer", eventId, row);
      },
      moved: (at) => {
        pointer = at;
        follow();
      },
      released: (canceled) => handlers.current.finish(canceled),
    });
    return () => {
      stop();
      locate.current = undefined;
      if (active.current?.input === "pointer") handlers.current.finish(true);
    };
  }, [board, enabled]);

  const { eventId, sourceResourceId, targetResourceId, by } = gesture ?? {};
  const kind = gesture?.input;
  const drop = useMemo(
    () =>
      kind && layout && editing && eventId !== undefined && sourceResourceId !== undefined
        ? dropOf(input, layout, editing, {
            input: kind,
            eventId,
            sourceResourceId,
            targetResourceId,
            by: by ?? 0,
          })
        : undefined,
    [kind, layout, editing, input, eventId, sourceResourceId, targetResourceId, by],
  );

  // The row the event left and the one it is over change height, which can move another row
  // under the pointer. Rows above the target keep their height, so this settles.
  const targetId = drop?.move.targetResourceId;
  const lanes = drop && drop.row.within.laneCount + drop.row.overflow.laneCount;
  useLayoutEffect(() => locate.current?.(), [targetId, lanes]);

  const keyDown = (event: KeyboardEvent, id: string, resourceId: string) => {
    const held = active.current;
    if (event.target !== event.currentTarget || event.ctrlKey || event.metaKey || event.altKey)
      return;
    const confirm = event.key === "Enter" || event.key === " ";
    if (!held) {
      if (!confirm) return;
      event.preventDefault();
      return begin("keyboard", id, resourceId);
    }
    if (held.input !== "keyboard" || held.eventId !== id) return;
    if (confirm || event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      return finish(!confirm);
    }
    const rtl = board !== null && getComputedStyle(board).direction === "rtl";
    const sideways = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }[event.key];
    const rows = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (sideways === undefined && rows === undefined) return;
    event.preventDefault();
    const ids = latest.current.input.resources.map((resource) => resource.id);
    const next = {
      ...held,
      by: held.by + (sideways ?? 0),
      targetResourceId: ids[ids.indexOf(held.targetResourceId!) + (rows ?? 0)],
    };
    // Stays within the rows and the range.
    if (evaluate(next)) show(next);
  };

  return {
    gesture,
    drop,
    /** The last outcome, until another gesture begins. */
    outcome,
    keyDown,
    blur: () => {
      if (active.current?.input === "keyboard") finish(true);
    },
  };
}
