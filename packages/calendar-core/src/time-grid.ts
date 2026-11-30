import { Temporal } from "temporal-polyfill";
import { isAllDay } from "./all-day.js";
import type { CalendarEvent } from "./event.js";
import { firstFreeLanes } from "./lanes.js";

export type TimeGridView = "week" | "day";

export interface TimeGridOptions<TData = unknown> {
  readonly events: readonly CalendarEvent<TData>[];
  readonly anchor: Temporal.PlainDate | string;
  readonly timeZone: string;
  readonly view: TimeGridView;
  /** ISO weekday, Monday = 1, Sunday = 7. */
  readonly weekStart?: number;
  /** Minimum drawn duration in wall-clock minutes. Defaults to 30. */
  readonly minEventMinutes?: number;
}

export interface TimeGridPlacement<TData = unknown> {
  readonly event: CalendarEvent<TData>;
  readonly dayIndex: number;
  readonly start: Temporal.Instant;
  readonly end: Temporal.Instant;
  readonly offset: number;
  readonly span: number;
  readonly column: number;
  readonly columnCount: number;
  readonly columnSpan: number;
  readonly startsBefore: boolean;
  readonly endsAfter: boolean;
  readonly timeLabel: string;
}

export interface TimeGridAllDay<TData = unknown> {
  readonly event: CalendarEvent<TData>;
  readonly offset: number;
  readonly span: number;
  readonly lane: number;
  readonly startsBefore: boolean;
  readonly endsAfter: boolean;
}

export interface TimeGridDay<TData = unknown> {
  readonly date: Temporal.PlainDate;
  readonly start: Temporal.Instant;
  readonly end: Temporal.Instant;
  readonly label: string;
  readonly placements: readonly TimeGridPlacement<TData>[];
}

export interface TimeGridLayout<TData = unknown> {
  readonly view: TimeGridView;
  readonly title: string;
  readonly days: readonly TimeGridDay<TData>[];
  readonly allDay: readonly TimeGridAllDay<TData>[];
  readonly allDayLaneCount: number;
}

const compare = Temporal.Instant.compare;
const minutesOf = (time: Temporal.ZonedDateTime) =>
  time.hour * 60 + time.minute + time.second / 60 + time.millisecond / 60_000;

export function timeGridMinuteOf(instant: Temporal.Instant, timeZone: string): number {
  return minutesOf(instant.toZonedDateTimeISO(timeZone));
}

const timeText = (instant: Temporal.Instant, timeZone: string) =>
  instant.toZonedDateTimeISO(timeZone).toPlainTime().toString({ smallestUnit: "minute" });

const intersects = (a: { offset: number; span: number }, b: { offset: number; span: number }) =>
  a.offset < b.offset + b.span && b.offset < a.offset + a.span;

function columnsOf<TData>(pieces: TimeGridPlacement<TData>[]): TimeGridPlacement<TData>[] {
  pieces.sort(
    (a, b) => a.offset - b.offset || b.span - a.span || a.event.id.localeCompare(b.event.id),
  );
  const placed: TimeGridPlacement<TData>[] = [];
  let cluster: TimeGridPlacement<TData>[] = [];
  let clusterEnd = -1;
  const flush = () => {
    const columns: TimeGridPlacement<TData>[][] = [];
    for (const piece of cluster) {
      let column = columns.findIndex((items) => items.every((item) => !intersects(item, piece)));
      if (column < 0) column = columns.length;
      const items = columns[column] ?? [];
      items.push(piece);
      columns[column] = items;
    }
    columns.forEach((items, column) => {
      for (const piece of items) {
        let columnSpan = 1;
        for (let right = column + 1; right < columns.length; right++) {
          if (columns[right]?.some((other) => intersects(piece, other))) break;
          columnSpan++;
        }
        placed.push({ ...piece, column, columnSpan, columnCount: columns.length });
      }
    });
    cluster = [];
  };
  for (const piece of pieces) {
    if (piece.offset >= clusterEnd && cluster.length) flush();
    cluster.push(piece);
    clusterEnd = Math.max(cluster.length === 1 ? -1 : clusterEnd, piece.offset + piece.span);
  }
  flush();
  return placed.sort((a, b) => a.offset - b.offset || a.column - b.column);
}

/**
 * Read-only calendar geometry. Days use local midnights and half-open intervals.
 * The vertical axis is the 24-hour wall clock. On a repeated DST hour, repeated
 * clock times share space; an interval ending earlier on the clock uses its elapsed
 * duration so its drawing remains positive. Original instants remain on every piece.
 */
export function timeGridLayout<TData>(options: TimeGridOptions<TData>): TimeGridLayout<TData> {
  const anchor = Temporal.PlainDate.from(options.anchor);
  const weekStart = options.weekStart ?? 1;
  if (!Number.isInteger(weekStart) || weekStart < 1 || weekStart > 7)
    throw new RangeError("weekStart must be an ISO weekday from 1 to 7.");
  const minimum = options.minEventMinutes ?? 30;
  if (!Number.isFinite(minimum) || minimum <= 0 || minimum > 1440)
    throw new RangeError("minEventMinutes must be greater than 0 and at most 1440.");
  const first =
    options.view === "day"
      ? anchor
      : anchor.subtract({ days: (anchor.dayOfWeek - weekStart + 7) % 7 });
  const dates = Array.from({ length: options.view === "week" ? 7 : 1 }, (_, i) =>
    first.add({ days: i }),
  );
  const days = dates.map((date): TimeGridDay<TData> => ({
    date,
    start: date.toZonedDateTime(options.timeZone).toInstant(),
    end: date.add({ days: 1 }).toZonedDateTime(options.timeZone).toInstant(),
    label: date.toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short" }),
    placements: [],
  }));
  const allDay: TimeGridAllDay<TData>[] = [];
  for (const event of options.events) {
    if (!isAllDay(event, options.timeZone)) continue;
    const covered = days.flatMap((day, index) =>
      compare(event.start, day.end) < 0 && compare(event.end, day.start) > 0 ? [index] : [],
    );
    const offset = covered[0];
    const last = covered.at(-1);
    if (offset === undefined || last === undefined) continue;
    allDay.push({
      event,
      offset,
      span: last - offset + 1,
      lane: 0,
      startsBefore: compare(event.start, days[offset]!.start) < 0,
      endsAfter: compare(event.end, days[last]!.end) > 0,
    });
  }
  allDay.sort(
    (a, b) => a.offset - b.offset || b.span - a.span || a.event.id.localeCompare(b.event.id),
  );
  const lanes = firstFreeLanes<TimeGridAllDay<TData>>([
    {
      order: (a, b) => a.offset + a.span - (b.offset + b.span),
      over: (held, next) => held.offset + held.span <= next.offset,
    },
  ]);
  const bars = allDay.map((bar) => ({ ...bar, lane: lanes.take(bar) }));
  const laidOut = days.map((day, dayIndex) => ({
    ...day,
    placements: columnsOf(
      options.events.flatMap((event): TimeGridPlacement<TData>[] => {
        if (
          isAllDay(event, options.timeZone) ||
          compare(event.start, day.end) >= 0 ||
          compare(event.end, day.start) <= 0
        )
          return [];
        const start = compare(event.start, day.start) < 0 ? day.start : event.start;
        const end = compare(event.end, day.end) > 0 ? day.end : event.end;
        const offset = timeGridMinuteOf(start, options.timeZone);
        const finish = end.equals(day.end) ? 1440 : timeGridMinuteOf(end, options.timeZone);
        const elapsed = start.until(end).total("minutes");
        const duration = finish > offset ? finish - offset : elapsed;
        const span = Math.max(minimum, duration);
        return [
          {
            event,
            dayIndex,
            start,
            end,
            offset,
            span,
            column: 0,
            columnCount: 1,
            columnSpan: 1,
            startsBefore: compare(event.start, day.start) < 0,
            endsAfter: compare(event.end, day.end) > 0,
            timeLabel: `${timeText(start, options.timeZone)} – ${end.equals(day.end) ? "24:00" : timeText(end, options.timeZone)}`,
          },
        ];
      }),
    ),
  }));
  const text = (date: Temporal.PlainDate) =>
    date.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  return {
    view: options.view,
    title: dates.length === 1 ? text(first) : `${text(first)} – ${text(dates.at(-1)!)}`,
    days: laidOut,
    allDay: bars,
    allDayLaneCount: Math.max(1, lanes.count()),
  };
}
