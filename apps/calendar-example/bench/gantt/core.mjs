import { decodeTimelineResult, stackedPlacements } from "@omnisuite/calendar-core";
import { inputOf } from "./data.mjs";
import { performance } from "node:perf_hooks";
import { writeFileSync } from "node:fs";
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
for (const rows of [20, 200, 2000])
  for (const count of [100, 1000, 10000, 50000]) {
    const input = inputOf(count, rows);
    let layout;
    const decode = () => {
      const r = decodeTimelineResult(input);
      if (r._tag !== "Success") throw Error(JSON.stringify(r));
      layout = r.success;
      return layout.rows.reduce((n, r) => n + r.placements.length, 0);
    };
    for (let i = 0; i < 5; i++) decode();
    const times = [];
    let placements = 0;
    for (let i = 0; i < 30; i++) {
      const t = performance.now();
      placements = decode();
      times.push(performance.now() - t);
    }
    const stack = [];
    let lanes;
    for (let i = 0; i < 35; i++) {
      const t = performance.now();
      lanes = stackedPlacements(layout, "g0")?.laneCount;
      if (i >= 5) stack.push(performance.now() - t);
    }
    results.push({
      events: count,
      rows,
      placements,
      decode: stats(times),
      decodeRaw: times,
      stack: stats(stack),
      stackRaw: stack,
      lanes,
    });
    console.log(rows, count, stats(times).median);
    writeFileSync("/tmp/bench/gantt-core.json", JSON.stringify(results, null, 2));
  }
