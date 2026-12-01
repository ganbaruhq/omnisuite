import { agendaOf } from "../../../../packages/calendar-core/src/agenda.ts";
import { Temporal } from "temporal-polyfill";
import { generate, decoded, anchor, timeZone } from "./data.mjs";
import { writeFileSync } from "node:fs";
const results = [];
for (const count of [100, 1000, 10000, 50000]) {
  const events = decoded(generate(count));
  /** @type {import("../../../../packages/calendar-core/src/agenda.ts").AgendaView[]} */
  const views = ["year", "month", "week"];
  for (const view of views) {
    const options = { events, anchor: Temporal.PlainDate.from(anchor), timeZone, view };
    let output;
    for (let i = 0; i < 5; i++) output = agendaOf(options);
    const runs = [];
    for (let i = 0; i < 30; i++) {
      const t = performance.now();
      output = agendaOf(options);
      runs.push(performance.now() - t);
    }
    const sorted = [...runs].sort((a, b) => a - b);
    results.push({
      count,
      view,
      runs,
      median: sorted[15],
      p95: sorted[28],
      min: sorted[0],
      max: sorted.at(-1),
      days: output.days.length,
      entries: output.days.reduce((s, d) => s + d.entries.length, 0),
    });
    console.log(JSON.stringify(results.at(-1)));
  }
}
writeFileSync("/tmp/bench/agenda-core.json", JSON.stringify(results, null, 2));
