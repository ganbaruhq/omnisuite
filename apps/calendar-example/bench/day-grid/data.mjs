import { Temporal } from "temporal-polyfill";
export const now = "2026-11-16T08:00:00Z";
export function generate(count, density = 0.7) {
  let seed = 47391;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const base = Temporal.PlainDate.from("2026-11-01");
  return Array.from({ length: count }, (_, i) => {
    const visible = i === 0 || rand() < density;
    const day = i === 0 ? -6 : visible ? Math.floor(rand() * 30) : 45 + Math.floor(rand() * 180);
    const allDay = i % 4 === 0;
    const span = i === 0 ? 10 : i % 5 === 0 ? 2 + Math.floor(rand() * 13) : allDay ? 1 : 0;
    const start = base.add({ days: day }).toZonedDateTime({
      timeZone: "UTC",
      plainTime: allDay
        ? "00:00"
        : Temporal.PlainTime.from({ hour: 8 + Math.floor(rand() * 10), minute: 0 }),
    });
    const end = span ? start.add({ days: span }) : start.add({ hours: 1 + Math.floor(rand() * 4) });
    return {
      id: "e" + i,
      title: "Event " + i,
      resourceIds: ["r"],
      start: start.toInstant().toString(),
      end: end.toInstant().toString(),
    };
  });
}
export function input(events, view = "month") {
  return { events, anchor: "2026-11-16", timeZone: "UTC", now, view };
}
