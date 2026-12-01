import { Temporal } from "temporal-polyfill";
import { isAllDay } from "./all-day.js";
import type { DayGridInput, DayGridLayout } from "./day-grid.js";
import {
  editCapabilityOf,
  evaluateEdit,
  type Editing,
  type EditEvaluation,
  type ResizeEdge,
  type EventProposal,
} from "./editing.js";
import { occurrenceIdOf, decodeTimelineResult, type Timeline } from "./timeline.js";

export function dayGridTimeline<T>(
  input: DayGridInput<T>,
  layout: DayGridLayout<T>,
): Timeline<unknown, T> {
  const decoded = decodeTimelineResult<unknown, T>({
    range: {
      start: layout.start.toZonedDateTime(input.timeZone).toString(),
      end: layout.end.toZonedDateTime(input.timeZone).toString(),
    },
    timeZone: input.timeZone,
    slotDuration: "P1D",
    resources: [...new Set(input.events.flatMap((event) => event.resourceIds))].map((id) => ({
      id,
      title: id,
    })),
    events: input.events,
  });
  if (decoded._tag === "Failure") throw decoded.failure;
  return decoded.success;
}

export type DayGridEditRequest = {
  readonly eventId: string;
  readonly days: number;
} & ({ readonly operation: "move" } | { readonly operation: "resize"; readonly edge: ResizeEdge });

/** Day gestures keep the clock time; sub-day snap grids must not round it away. */
export function evaluateDayGridEdit<T>(
  timeline: Timeline<unknown, T>,
  editing: Editing<T> | undefined,
  request: DayGridEditRequest,
): EditEvaluation<T> {
  if (!editing) return { status: "unavailable", reason: "read-only" };
  const event = timeline.events.find((event) => event.id === request.eventId);
  if (!event) return { status: "unavailable", reason: "unknown-event" };
  const capability = editCapabilityOf(event, editing);
  if (request.operation === "move" ? !capability.time : !capability.duration)
    return { status: "unavailable", reason: "read-only" };
  const days = Math.trunc(request.days);
  const shift = (instant: Temporal.Instant, by: number) =>
    instant.toZonedDateTimeISO(timeline.timeZone).add({ days: by }).toInstant();
  let { start, end } = event;
  if (request.operation === "move") {
    start = shift(start, days);
    // All-day spans keep their local midnights through a clock change.
    end = isAllDay(event, timeline.timeZone)
      ? shift(end, days)
      : Temporal.Instant.fromEpochNanoseconds(
          start.epochNanoseconds + event.end.epochNanoseconds - event.start.epochNanoseconds,
        );
  } else {
    const dragged = request.edge === "start" ? start : end;
    let edge = shift(dragged, days);
    if (request.edge === "start" && Temporal.Instant.compare(edge, end) >= 0) {
      const distance = dragged
        .toZonedDateTimeISO(timeline.timeZone)
        .toPlainDate()
        .until(end.toZonedDateTimeISO(timeline.timeZone).toPlainDate()).days;
      const nearest = shift(dragged, distance);
      edge = shift(
        dragged,
        Math.max(0, distance - (Temporal.Instant.compare(nearest, end) >= 0 ? 1 : 0)),
      );
    } else if (request.edge === "end" && Temporal.Instant.compare(edge, start) <= 0) {
      const distance = start
        .toZonedDateTimeISO(timeline.timeZone)
        .toPlainDate()
        .until(dragged.toZonedDateTimeISO(timeline.timeZone).toPlainDate()).days;
      const nearest = shift(dragged, -distance);
      edge = shift(
        dragged,
        -Math.max(0, distance - (Temporal.Instant.compare(nearest, start) <= 0 ? 1 : 0)),
      );
    }
    if (request.edge === "start") start = edge;
    else end = edge;
  }
  const resourceId = event.resourceIds[0]!;
  const value = (start: Temporal.Instant, end: Temporal.Instant) => ({
    id: event.id,
    resourceIds: event.resourceIds,
    title: event.title,
    start: start.toString(),
    end: end.toString(),
    ...(event.data !== undefined && { data: event.data }),
    ...(event.startEditable !== undefined && { startEditable: event.startEditable }),
    ...(event.resourceEditable !== undefined && { resourceEditable: event.resourceEditable }),
    ...(event.durationEditable !== undefined && { durationEditable: event.durationEditable }),
    ...(event.overlap !== undefined && { overlap: event.overlap }),
    ...(event.constraint !== undefined && {
      constraint: event.constraint.map((interval) => ({
        start: interval.start.toString(),
        end: interval.end.toString(),
        ...(interval.resourceIds !== undefined && { resourceIds: interval.resourceIds }),
      })),
    }),
  });
  const proposal: EventProposal<T> = {
    operation: request.operation,
    ...(request.operation === "resize" && { edge: request.edge }),
    eventId: event.id,
    occurrenceId: occurrenceIdOf(event.id, resourceId),
    sourceResourceId: resourceId,
    targetResourceId: resourceId,
    before: value(event.start, event.end),
    after: value(start, end),
  };
  return evaluateEdit(timeline, editing, event, { ...event, start, end }, proposal);
}

export interface DayGridCellBounds {
  readonly date: string;
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

/** Hit-test the cells, including another week row, rather than extending one row's axis. */
export const dayGridDateAt = (
  point: { readonly x: number; readonly y: number },
  cells: readonly DayGridCellBounds[],
): string | undefined =>
  cells.find(
    (cell) =>
      point.x >= cell.left && point.x < cell.right && point.y >= cell.top && point.y < cell.bottom,
  )?.date;

export const dayGridDaysBetween = (from: string, to: string): number =>
  Temporal.PlainDate.from(from).until(Temporal.PlainDate.from(to)).days;

export type DayGridKeyAction =
  | { readonly kind: "confirm" }
  | { readonly kind: "cancel" }
  | { readonly kind: "step"; readonly days: number; readonly edge?: ResizeEdge };

export function dayGridKeyAction(key: {
  readonly key: string;
  readonly alt: boolean;
  readonly shift: boolean;
  readonly ctrl: boolean;
  readonly meta: boolean;
  readonly editable: boolean;
  readonly composing: boolean;
}): DayGridKeyAction | undefined {
  if (key.editable || key.composing || key.ctrl || key.meta) return undefined;
  if (key.key === "Enter" || key.key === " ") return { kind: "confirm" };
  if (key.key === "Escape") return { kind: "cancel" };
  const days =
    key.key === "ArrowLeft"
      ? -1
      : key.key === "ArrowRight"
        ? 1
        : key.key === "ArrowUp"
          ? -7
          : key.key === "ArrowDown"
            ? 7
            : undefined;
  if (days === undefined) return undefined;
  const edge =
    Math.abs(days) === 1 ? (key.alt ? "start" : key.shift ? "end" : undefined) : undefined;
  return { kind: "step", days, ...(edge && { edge }) };
}
