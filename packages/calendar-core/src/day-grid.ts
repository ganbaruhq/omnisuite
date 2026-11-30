import { Temporal } from "temporal-polyfill";
import { isAllDay } from "./all-day.js";
import type { CalendarEvent, CalendarEventInput } from "./event.js";
import { decodeTimelineResult } from "./timeline.js";

export type DayGridView = "month" | "week" | "list";

export interface DayGridInput<TData = unknown> {
  readonly events: readonly CalendarEventInput<TData>[];
  readonly anchor: string | Temporal.PlainDate;
  readonly timeZone: string;
  readonly view: DayGridView;
  /** ISO weekday: Monday = 1, Sunday = 7. */
  readonly weekStart?: number;
  readonly now?: string;
  readonly monthLaneLimit?: number;
}

export interface DayGridPlacement<TData = unknown> {
  readonly event: CalendarEvent<TData>;
  readonly offset: number;
  readonly span: number;
  readonly lane: number;
  readonly allDay: boolean;
  readonly bar: boolean;
  readonly time: string;
  readonly startsBefore: boolean;
  readonly endsAfter: boolean;
}

export interface DayGridDay<TData = unknown> {
  readonly date: Temporal.PlainDate;
  readonly outsideMonth: boolean;
  readonly today: boolean;
  readonly events: readonly DayGridPlacement<TData>[];
  readonly hiddenCount: number;
}

export interface DayGridWeek<TData = unknown> {
  readonly days: readonly DayGridDay<TData>[];
  readonly placements: readonly DayGridPlacement<TData>[];
  readonly laneCount: number;
}

export interface DayGridLayout<TData = unknown> {
  readonly view: DayGridView;
  readonly title: string;
  readonly start: Temporal.PlainDate;
  readonly end: Temporal.PlainDate;
  readonly weeks: readonly DayGridWeek<TData>[];
  readonly laneLimit: number;
}

/** Whole calendar days, with exclusive event ends and stable lanes across week boundaries. */
export function dayGrid<TData>(input: DayGridInput<TData>): DayGridLayout<TData> {
  const anchor = Temporal.PlainDate.from(input.anchor);
  const weekStart = input.weekStart ?? 1;
  if (!Number.isInteger(weekStart) || weekStart < 1 || weekStart > 7)
    throw new RangeError("weekStart must be an ISO weekday from 1 to 7.");
  const laneLimit = input.view === "month" ? (input.monthLaneLimit ?? 3) : Infinity;
  if (input.view === "month" && (!Number.isInteger(laneLimit) || laneLimit < 1))
    throw new RangeError("monthLaneLimit must be a positive integer.");
  const weekOf = (date: Temporal.PlainDate) =>
    date.subtract({ days: (date.dayOfWeek - weekStart + 7) % 7 });
  const start = weekOf(input.view === "month" ? anchor.with({ day: 1 }) : anchor);
  const last =
    input.view === "month" ? anchor.with({ day: anchor.daysInMonth }) : start.add({ days: 6 });
  const end = weekOf(last).add({ days: 7 });
  const decoded = decodeTimelineResult<unknown, TData>({
    range: {
      start: start.toZonedDateTime(input.timeZone).toString(),
      end: end.toZonedDateTime(input.timeZone).toString(),
    },
    timeZone: input.timeZone,
    slotDuration: "P1D",
    resources: [],
    events: input.events,
  });
  if (decoded._tag === "Failure") throw decoded.failure;
  const daysBetween = (date: Temporal.PlainDate) => start.until(date).days;
  const total = daysBetween(end);
  const candidates = decoded.success.events
    .flatMap((event) => {
      const first = event.start.toZonedDateTimeISO(input.timeZone);
      const final = event.end.subtract({ nanoseconds: 1 }).toZonedDateTimeISO(input.timeZone);
      const offset = daysBetween(first.toPlainDate());
      const until = daysBetween(final.toPlainDate()) + 1;
      if (until <= 0 || offset >= total) return [];
      const allDay = isAllDay(event, input.timeZone);
      return [
        {
          event,
          first,
          offset,
          until,
          allDay,
          bar: allDay || until - offset > 1,
        },
      ];
    })
    .sort(
      (a, b) =>
        Number(b.bar) - Number(a.bar) ||
        Temporal.Instant.compare(a.event.start, b.event.start) ||
        a.event.id.localeCompare(b.event.id),
    );
  const occupied: number[][] = [];
  const placed = candidates.map((item) => {
    const offset = Math.max(0, item.offset);
    const until = Math.min(total, item.until);
    let lane = occupied.findIndex((days) => days.every((day) => day < offset || day >= until));
    if (lane < 0) {
      lane = occupied.length;
      occupied.push([]);
    }
    const days = occupied[lane];
    if (days) for (let day = offset; day < until; day++) days.push(day);
    return { ...item, lane };
  });
  const today = input.now
    ? Temporal.Instant.from(input.now).toZonedDateTimeISO(input.timeZone).toPlainDate()
    : undefined;
  const weeks: DayGridWeek<TData>[] = [];
  for (let row = 0; row < total; row += 7) {
    const placements: DayGridPlacement<TData>[] = placed.flatMap((item) => {
      const from = Math.max(row, item.offset);
      const to = Math.min(row + 7, item.until);
      if (from >= to) return [];
      return [
        {
          event: item.event,
          offset: from - row,
          span: to - from,
          lane: item.lane,
          allDay: item.allDay,
          bar: item.bar,
          time: item.allDay
            ? "all-day"
            : item.first.toPlainTime().toString({ smallestUnit: "minute" }),
          startsBefore: item.offset < row,
          endsAfter: item.until > row + 7,
        },
      ];
    });
    const days = Array.from({ length: 7 }, (_, index): DayGridDay<TData> => {
      const date = start.add({ days: row + index });
      const events = placements
        .filter((item) => item.offset <= index && item.offset + item.span > index)
        .map((item) => ({
          ...item,
          time:
            !item.allDay &&
            Temporal.PlainDate.compare(
              item.event.start.toZonedDateTimeISO(input.timeZone).toPlainDate(),
              date,
            ) < 0
              ? "00:00"
              : item.time,
        }));
      return {
        date,
        events,
        outsideMonth: input.view === "month" && date.month !== anchor.month,
        today: today?.equals(date) ?? false,
        hiddenCount: events.filter((item) => item.lane >= laneLimit).length,
      };
    });
    weeks.push({
      days,
      placements,
      laneCount: Math.max(0, ...placements.map((item) => item.lane + 1)),
    });
  }
  const text = (date: Temporal.PlainDate) =>
    date.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  return {
    view: input.view,
    start,
    end,
    weeks,
    laneLimit,
    title:
      input.view === "month"
        ? anchor.toLocaleString("en-GB", { month: "long", year: "numeric" })
        : `${text(start)} – ${text(end.subtract({ days: 1 }))}`,
  };
}
