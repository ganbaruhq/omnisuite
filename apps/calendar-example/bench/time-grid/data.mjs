import { Temporal } from "temporal-polyfill";
export const anchor = "2026-10-28";
export const now = "2026-10-28T09:30:00Z";
export const timeZone = "UTC";
export function generate(count, density = "typical") {
  let seed = 20261028;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const first = Temporal.PlainDate.from("2026-10-26");
  const visible = Math.round(count * (density === "dense" ? 0.75 : 0.1));
  const allDayCount =
    density === "dense"
      ? Math.max(2, Math.floor(visible * 0.2))
      : Math.min(7, Math.max(2, Math.floor(visible / 15)));
  return Array.from({ length: count }, (_, i) => {
    const inside = i < visible;
    const day = inside
      ? i === 0 || i === 1
        ? 2
        : Math.floor(random() * 7)
      : random() < 0.5
        ? -7 - Math.floor(random() * 21)
        : 7 + Math.floor(random() * 21);
    const allDay = inside && i >= 2 && i < allDayCount + 2;
    const date = first.add({ days: day });
    const minute =
      i < 2
        ? 600
        : density === "dense"
          ? 540 + Math.floor(random() * 8) * 15
          : 480 + Math.floor(random() * 32) * 15;
    const start = allDay
      ? date.toZonedDateTime(timeZone).toInstant()
      : date.toZonedDateTime(timeZone).add({ minutes: minute }).toInstant();
    const duration = allDay
      ? { days: 1 + Math.floor(random() * 3) }
      : { minutes: i < 2 ? 60 : i % 23 === 0 ? 1200 : 30 + Math.floor(random() * 8) * 15 };
    const end = start.toZonedDateTimeISO(timeZone).add(duration).toInstant();
    return {
      id: "event-" + i,
      title: "Event " + i,
      resourceIds: ["calendar"],
      start: start.toString(),
      end: end.toString(),
    };
  });
}
export function decoded(events) {
  return events.map((event) => ({
    ...event,
    start: Temporal.Instant.from(event.start),
    end: Temporal.Instant.from(event.end),
    data: undefined,
    startEditable: undefined,
    resourceEditable: undefined,
    durationEditable: undefined,
    constraint: undefined,
    overlap: undefined,
  }));
}
export function geometry(layout) {
  return {
    visibleTimedPieces: layout.days.reduce((n, day) => n + day.placements.length, 0),
    visibleAllDayBars: layout.allDay.length,
    columnsPerDay: layout.days.map((day) =>
      Math.max(0, ...day.placements.map((p) => p.columnCount)),
    ),
    allDayLanes: layout.allDayLaneCount,
  };
}
