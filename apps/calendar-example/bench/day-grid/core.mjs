import { dayGrid } from "../../../../packages/calendar-core/src/day-grid.ts";
import { generate, input } from "./data.mjs";
import { writeFileSync, mkdirSync } from "node:fs";
const stats = (a) => {
  const s = [...a].sort((a, b) => a - b);
  return {
    median: s[Math.floor(s.length * 0.5)],
    p95: s[Math.ceil(s.length * 0.95) - 1],
    min: s[0],
    max: s.at(-1),
  };
};
const results = [];
for (const n of [100, 1000, 10000, 50000])
  for (const density of [0.2, 0.7])
    for (const view of ["month", "week", "list"]) {
      const events = generate(n, density),
        args = input(events, view);
      const check = dayGrid(args);
      const visibleEventCount = new Set(
        check.weeks.flatMap((w) => w.placements.map((p) => p.event.id)),
      ).size;
      const placementCount = check.weeks.reduce((s, w) => s + w.placements.length, 0);
      const hiddenDayOccurrences = check.weeks.reduce(
        (s, w) => s + w.days.reduce((a, d) => a + d.hiddenCount, 0),
        0,
      );
      for (let i = 0; i < 5; i++) dayGrid(args);
      const runs = [];
      for (let i = 0; i < 30; i++) {
        const t = performance.now();
        const layout = dayGrid(args);
        runs.push(performance.now() - t);
        if (i === 0)
          console.log(
            n,
            density,
            view,
            "placements",
            layout.weeks.reduce((a, w) => a + w.placements.length, 0),
          );
      }
      results.push({
        n,
        density,
        view,
        visibleEventCount,
        placementCount,
        hiddenDayOccurrences,
        runs,
        ...stats(runs),
      });
      console.log(JSON.stringify(results.at(-1)));
      mkdirSync("/tmp/bench", { recursive: true });
      writeFileSync("/tmp/bench/day-grid-core.json", JSON.stringify(results, null, 2));
    }
