import { Temporal } from "temporal-polyfill";
import { isAllDay } from "./all-day.js";
import type { CalendarEvent } from "./event.js";

export type AgendaView = "year" | "month" | "week";
export type AgendaEvent = Pick<CalendarEvent, "id" | "title" | "start" | "end">;

export interface AgendaEntry<TEvent extends AgendaEvent = AgendaEvent> {
  readonly event: TEvent;
  readonly allDay: boolean;
  readonly startsBefore: boolean;
  readonly endsAfter: boolean;
  readonly time: string;
}
export interface AgendaDay<TEvent extends AgendaEvent = AgendaEvent> {
  readonly date: Temporal.PlainDate;
  readonly dateLabel: string;
  readonly weekday: string;
  readonly monthLabel: string;
  readonly entries: readonly AgendaEntry<TEvent>[];
}
export interface AgendaOptions<TEvent extends AgendaEvent = AgendaEvent> {
  readonly events: readonly TEvent[];
  readonly anchor: Temporal.PlainDate;
  readonly timeZone: string;
  readonly view: AgendaView;
  /** ISO weekday: Monday = 1, Sunday = 7. */
  readonly weekStart?: number;
}

export function agendaPeriodOf({
  anchor,
  view,
  weekStart = 1,
}: Pick<AgendaOptions, "anchor" | "view" | "weekStart">) {
  if (!Number.isInteger(weekStart) || weekStart < 1 || weekStart > 7)
    throw new RangeError("weekStart must be an ISO weekday from 1 to 7.");
  const start =
    view === "year"
      ? anchor.with({ month: 1, day: 1 })
      : view === "month"
        ? anchor.with({ day: 1 })
        : anchor.subtract({ days: (anchor.dayOfWeek - weekStart + 7) % 7 });
  const end = start.add(
    view === "year" ? { years: 1 } : view === "month" ? { months: 1 } : { weeks: 1 },
  );
  const last = end.subtract({ days: 1 });
  const short = (date: Temporal.PlainDate, year: boolean) =>
    date.toLocaleString("en-GB", {
      day: "numeric",
      month: "short",
      ...(year ? { year: "numeric" } : {}),
    });
  const title =
    view === "year"
      ? String(start.year)
      : view === "month"
        ? start.toLocaleString("en-GB", { month: "long", year: "numeric" })
        : `${short(start, start.year !== last.year)} – ${short(last, true)}`;
  return { start, end, title };
}

export function stepAgendaAnchor(anchor: Temporal.PlainDate, view: AgendaView, direction: -1 | 1) {
  return anchor.add(
    view === "year"
      ? { years: direction }
      : view === "month"
        ? { months: direction }
        : { weeks: direction },
  );
}

/** Groups half-open event intervals by local calendar day, visiting only days an event occupies. */
export function agendaOf<TEvent extends AgendaEvent>(options: AgendaOptions<TEvent>) {
  const { timeZone, events } = options;
  const period = agendaPeriodOf(options);
  const byDay = new Map<string, { date: Temporal.PlainDate; entries: AgendaEntry<TEvent>[] }>();
  const rangeStart = period.start.toZonedDateTime(timeZone).toInstant();
  const rangeEnd = period.end.toZonedDateTime(timeZone).toInstant();
  const clock = (instant: Temporal.Instant) =>
    instant.toZonedDateTimeISO(timeZone).toPlainTime().toString({ smallestUnit: "minute" });
  for (const event of events) {
    if (
      Temporal.Instant.compare(event.end, event.start) <= 0 ||
      Temporal.Instant.compare(event.end, rangeStart) <= 0 ||
      Temporal.Instant.compare(event.start, rangeEnd) >= 0
    )
      continue;
    const first = event.start.toZonedDateTimeISO(timeZone).toPlainDate();
    let date = Temporal.PlainDate.compare(first, period.start) < 0 ? period.start : first;
    const allDay = isAllDay(event, timeZone);
    while (Temporal.PlainDate.compare(date, period.end) < 0) {
      const dayStart = date.toZonedDateTime(timeZone).toInstant();
      if (Temporal.Instant.compare(dayStart, event.end) >= 0) break;
      const dayEnd = date.add({ days: 1 }).toZonedDateTime(timeZone).toInstant();
      const startsBefore = Temporal.Instant.compare(event.start, dayStart) < 0;
      const endsAfter = Temporal.Instant.compare(event.end, dayEnd) > 0;
      const coversDay =
        Temporal.Instant.compare(event.start, dayStart) <= 0 &&
        Temporal.Instant.compare(event.end, dayEnd) >= 0;
      const time =
        allDay || coversDay
          ? "all-day"
          : startsBefore
            ? `until ${clock(event.end)}`
            : Temporal.Instant.compare(event.end, dayEnd) >= 0
              ? `from ${clock(event.start)}`
              : `${clock(event.start)} – ${clock(event.end)}`;
      const key = date.toString();
      const day = byDay.get(key) ?? { date, entries: [] };
      day.entries.push({ event, allDay, startsBefore, endsAfter, time });
      byDay.set(key, day);
      date = date.add({ days: 1 });
    }
  }
  const days: AgendaDay<TEvent>[] = [...byDay.values()]
    .sort((a, b) => Temporal.PlainDate.compare(a.date, b.date))
    .map(({ date, entries }) => ({
      date,
      dateLabel: date.toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric" }),
      weekday: date.toLocaleString("en-GB", { weekday: "long" }),
      monthLabel: date.toLocaleString("en-GB", { month: "long", year: "numeric" }),
      entries: entries.sort(
        (a, b) =>
          Number(b.allDay) - Number(a.allDay) ||
          Temporal.Instant.compare(a.event.start, b.event.start) ||
          a.event.title.localeCompare(b.event.title) ||
          a.event.id.localeCompare(b.event.id),
      ),
    }));
  return { ...period, days };
}
