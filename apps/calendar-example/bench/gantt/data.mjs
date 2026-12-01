import { Temporal } from "temporal-polyfill";
export function dataset(count, rows) {
  let seed = 78123;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const resources = Array.from({ length: rows }, (_, i) =>
    i % 10 === 0
      ? { id: "g" + i, title: "Group " + i, kind: "group" }
      : { id: "r" + i, title: "Room " + i, parentId: "g" + (i - (i % 10)) },
  );
  const leaves = resources.filter((r) => r.kind !== "group");
  const origin = Temporal.Instant.from("2026-10-26T00:00Z");
  const events = Array.from({ length: count }, (_, i) => {
    const start =
      i === 0
        ? origin.add({ hours: 36 })
        : origin.add({ minutes: Math.floor(((random() * 28 - 10) * 1440) / 15) * 15 });
    const hours = i === 0 ? 18 : i % 7 === 0 ? 72 : 2 + Math.floor(random() * 70);
    return {
      id: "e" + i,
      title: "Guest " + i,
      resourceIds: [leaves[i === 0 ? 0 : Math.floor(random() * leaves.length)].id],
      start: start.toString(),
      end: start.add({ hours }).toString(),
      data: { kind: i % 11 === 0 ? "maintenance" : "stay" },
    };
  });
  return { resources, events };
}
export const inputOf = (count, rows) => ({
  ...dataset(count, rows),
  range: { start: "2026-10-26T00:00Z", end: "2026-11-02T00:00Z" },
  slotDuration: "P1D",
  timeZone: "UTC",
});
