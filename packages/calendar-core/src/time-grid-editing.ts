import { Temporal } from "temporal-polyfill";
import { isAllDay } from "./all-day.js";
import { constraintInputOf } from "./constraint.js";
import {
  editCapabilityOf,
  evaluateEdit,
  evaluateMove,
  evaluateResize,
  resizableEdgesOf,
  type Editing,
  type EditEvaluation,
  type ResizeEdge,
} from "./editing.js";
import type { CalendarEvent } from "./event.js";
import { occurrenceIdOf, type Timeline } from "./timeline.js";

export type TimeGridEdit =
  | { readonly operation: "move"; readonly days: number; readonly minutes: number }
  | {
      readonly operation: "resize";
      readonly edge: ResizeEdge;
      readonly days: number;
      readonly minutes: number;
    };

/** Wall-clock coordinates stay under the pointer even on a short or long DST day. */
export function timeGridPointerShift(input: {
  readonly startDay: number;
  readonly day: number;
  readonly startMinute: number;
  readonly minute: number;
  readonly allDay: boolean;
}): { readonly days: number; readonly minutes: number } {
  return {
    days: input.allDay
      ? Math.round(input.day - input.startDay)
      : Math.trunc(input.day) - Math.trunc(input.startDay),
    minutes: input.allDay
      ? 0
      : Math.max(0, Math.min(1440, input.minute)) - Math.max(0, Math.min(1440, input.startMinute)),
  };
}

export function timeGridKeyShift(
  key: string,
  allDay: boolean,
  editing: Editing,
  at: Temporal.ZonedDateTime,
): { readonly days: number; readonly minutes: number } | undefined {
  const direction = key === "ArrowUp" || key === "ArrowLeft" ? -1 : 1;
  if (
    key === "ArrowLeft" ||
    key === "ArrowRight" ||
    (allDay && (key === "ArrowUp" || key === "ArrowDown"))
  )
    return { days: direction, minutes: 0 };
  if (key !== "ArrowUp" && key !== "ArrowDown") return undefined;
  const duration = Temporal.Duration.from({ [editing.snap.unit]: editing.snap.count });
  if (duration.years || duration.months || duration.weeks || duration.days)
    return {
      days: at
        .toPlainDate()
        .until(at.add(direction < 0 ? duration.negated() : duration).toPlainDate(), {
          largestUnit: "days",
        }).days,
      minutes: 0,
    };
  return { days: 0, minutes: direction * duration.total("minutes") };
}

/** Uses the board's snapping, positive-interval clamp and rule evaluation. */
export function evaluateTimeGridEdit<T>(
  timeline: Timeline<unknown, T>,
  editing: Editing<T> | undefined,
  event: CalendarEvent<T>,
  edit: TimeGridEdit,
  piece: { readonly startsBefore: boolean; readonly endsAfter: boolean },
): EditEvaluation<T> {
  const capability = editCapabilityOf(event, editing && { ...editing, resourceEditable: false });
  if (
    !editing ||
    (edit.operation === "move"
      ? !capability.time
      : !resizableEdgesOf(piece, capability.duration)[edit.edge])
  )
    return { status: "unavailable", reason: "read-only" };
  const zone = timeline.timeZone;
  const allDay = isAllDay(event, zone);
  const resourceId = event.resourceIds[0];
  if (resourceId === undefined) return { status: "unavailable", reason: "unknown-source" };
  const edge = edit.operation === "resize" && edit.edge === "end" ? event.end : event.start;
  const zoned = edge.toZonedDateTimeISO(zone);
  const shifted = allDay
    ? zoned
        .toPlainDate()
        .add({ days: Math.trunc(edit.days) })
        .toZonedDateTime(zone)
        .toInstant()
    : zoned
        .toPlainDateTime()
        // Added apart: one duration cannot hold a day back and minutes forward.
        .add({ days: Math.trunc(edit.days) })
        .add({ milliseconds: Math.round(edit.minutes * 60_000) })
        .toZonedDateTime(zone)
        .toInstant();
  if (!allDay) {
    const shift = { slots: (shifted.epochMilliseconds - edge.epochMilliseconds) / 60_000 };
    const clock = { ...timeline, slotDuration: Temporal.Duration.from("PT1M") };
    const evaluation =
      edit.operation === "move"
        ? evaluateMove(
            clock,
            { ...editing, resourceEditable: false },
            {
              eventId: event.id,
              sourceResourceId: resourceId,
              targetResourceId: resourceId,
              shift,
            },
          )
        : evaluateResize(clock, editing, { eventId: event.id, resourceId, edge: edit.edge, shift });
    // All-day is inferred from the endpoints; keep a timed event in the hours.
    if (
      evaluation.status !== "unavailable" &&
      isAllDay(
        {
          start: Temporal.Instant.from(evaluation.proposal.after.start),
          end: Temporal.Instant.from(evaluation.proposal.after.end),
        },
        zone,
      )
    )
      return { status: "rejected", proposal: evaluation.proposal, rule: "allow" };
    return evaluation;
  }
  let start = event.start;
  let end = event.end;
  if (edit.operation === "move") {
    start = shifted;
    end = event.end
      .toZonedDateTimeISO(zone)
      .toPlainDate()
      .add({ days: Math.trunc(edit.days) })
      .toZonedDateTime(zone)
      .toInstant();
  } else if (edit.edge === "start") {
    start =
      Temporal.Instant.compare(shifted, end) < 0
        ? shifted
        : end
            .toZonedDateTimeISO(zone)
            .toPlainDate()
            .subtract({ days: 1 })
            .toZonedDateTime(zone)
            .toInstant();
  } else {
    end =
      Temporal.Instant.compare(shifted, start) > 0
        ? shifted
        : start
            .toZonedDateTimeISO(zone)
            .toPlainDate()
            .add({ days: 1 })
            .toZonedDateTime(zone)
            .toInstant();
  }
  const value = (item: CalendarEvent<T>) => ({
    ...item,
    start: item.start.toString(),
    end: item.end.toString(),
    constraint: item.constraint === undefined ? undefined : constraintInputOf(item.constraint),
  });
  const edited = { ...event, start, end };
  return evaluateEdit(timeline, editing, event, edited, {
    operation: edit.operation,
    ...(edit.operation === "resize" && { edge: edit.edge }),
    eventId: event.id,
    occurrenceId: occurrenceIdOf(event.id, resourceId),
    sourceResourceId: resourceId,
    targetResourceId: resourceId,
    before: value(event),
    after: value(edited),
  });
}
