import { Temporal } from "temporal-polyfill";
export const anchor = "2026-06-15";
export const timeZone = "Asia/Ho_Chi_Minh";
export function generate(count) {
  let state = 42691;
  const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const base = Temporal.PlainDate.from("2026-01-01");
  return Array.from({ length: count }, (_, i) => {
    // 80% in the visible year; 20% across adjacent years. Dense office-hour overlaps.
    const day = i % 5 ? Math.floor(random() * 365) : Math.floor(random() * 1095) - 365;
    const date = base.add({ days: day });
    const allDay = i % 10 === 0;
    const multi = i % 13 === 0;
    const start = date.toZonedDateTime({
      timeZone,
      plainTime: allDay ? "00:00" : `${String(8 + Math.floor(random() * 9)).padStart(2, "0")}:00`,
    });
    const end = allDay
      ? start.add({ days: 1 + (i % 3) })
      : multi
        ? start.add({ days: 2, hours: 2 })
        : start.add({ hours: 1 + (i % 4) });
    return {
      id: `event-${i}`,
      resourceIds: ["calendar"],
      title: `Appointment ${i}`,
      start: start.toInstant().toString(),
      end: end.toInstant().toString(),
    };
  });
}
export function decoded(events) {
  return events.map((e) => ({
    ...e,
    start: Temporal.Instant.from(e.start),
    end: Temporal.Instant.from(e.end),
  }));
}
