import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
const root = "/tmp/bench";
const r = JSON.parse(await readFile(root + "/agenda-results.json", "utf8"));
r.verification = {
  productionBuild: "passed",
  nodeSyntax: "passed",
  ideBuild: "passed",
  ideInspections:
    "completed: runner/finalizer/reporter clean; frontend/core warnings for explicit source imports, temporal-polyfill resolved through Vite alias, Effect JS generic inference",
};
r.verification.rowMismatches = r.browser.flatMap((x) => {
  const core = r.core.find((c) => c.count === x.count && c.view === x.view);
  return core && core.entries !== x.mount.rows
    ? [
        {
          count: x.count,
          view: x.view,
          repetition: x.repetition,
          expected: core.entries,
          actual: x.mount.rows,
        },
      ]
    : [];
});
r.verification.browserErrors = r.browser.flatMap((x) => x.mount.errors);
for (const run of r.browser) {
  run.scroll.over16_7 =
    run.scroll.frames.filter((v) => Math.round(v * 1000) / 1000 > 16.7).length /
    run.scroll.frames.length;
  run.scroll.thresholdResolutionMs = 0.001;
}
const stats = (v) => {
  const s = v.filter(Number.isFinite).sort((a, b) => a - b);
  return {
    median: s[Math.floor(s.length / 2)],
    p95: s[Math.ceil(s.length * 0.95) - 1],
    min: s[0],
    max: s.at(-1),
  };
};
const f = (n) => (Number.isFinite(n) ? n.toFixed(2) : "—");
const stat = (v) => {
  const s = stats(v);
  return f(s.median) + " / " + f(s.p95) + " [" + f(s.min) + "–" + f(s.max) + "]";
};
const distributionNote =
  "Distribution detail: the 20% broad sample spans previous/current/next year, so about 86.7% of starts fall in 2026 overall; event-day row counts also include multi-day expansion.";
const lines = [
  "# Agenda benchmark",
  "",
  "Production agenda needs windowing at large year sizes; the measured thresholds and source evidence follow.",
  "",
  "## Method",
  "",
  "- Deterministic seed 42691; Temporal only. 80% of event starts within 2026, 20% across adjacent years; 10% all-day, every 13th event multi-day, overlapping office hours. Input size is total events, rendered rows count occupied event-days.",
  "- Pure agendaOf: decoded instants prepared outside timing; five warmups then 30 consumed outputs per size/view. Browser: five fresh pages per size/view, warm server/filesystem cache, fresh browser context; production Vite build, unminified for attribution; same example BrowserHost/Layer.launch and CSS, with explicit year/month/week anchor 2026-06-15.",
  "- Mount begins after deterministic data generation and ends after event DOM insertion plus two requestAnimationFrame callbacks. This is a paint-opportunity proxy, not compositor/presentation feedback. Interaction begins at captured click and ends after two rAF callbacks. Playwright input delivery delay excluded; rendering/update work included. Font readiness awaited before interactions.",
  "- Scrolling uses 40 real Playwright wheel inputs spaced at least 17 ms, then 100 ms settle; rAF deltas sampled throughout. Includes sticky day headings. Frame cadence depends on headless Chromium/display scheduling; >16.7 ms is the requested strict threshold.",
  "- Heap is CDP JSHeapUsedSize after mount, without forced GC; DOM all-nodes includes text and elements. Long tasks are PerformanceObserver tasks >50 ms. Profiles collected separately and excluded from timings.",
  "- Shared /tmp/bench/lock held for all final measurements; other sessions may still generate background load. No application source or dependency modified. Read-only agenda has no event drag, keyboard move, expansion or collapse; those interactions are not applicable.",
  "",
  "## Environment",
  "",
  JSON.stringify(r.environment, null, 2),
  "",
  "## Core layout",
  "",
  "All timings ms: median / p95 [min–max].",
  "",
  "| Events | Year | Month | Week |",
  "|---:|---:|---:|---:|",
];
for (const count of [100, 1000, 10000, 50000])
  lines.push(
    "|" +
      count +
      "|" +
      ["year", "month", "week"]
        .map((view) => stat(r.core.find((x) => x.count === count && x.view === view)?.runs || []))
        .join("|") +
      "|",
  );
lines.push(
  "",
  distributionNote,
  "",
  "Row-count and error cross-check: " + JSON.stringify(r.verification),
);
lines.push(
  "",
  "Core work includes O(n) range filtering, O(k) occupied-day expansion and O(sum k_day log k_day) per-day sorting. Empirical ratios below distinguish observed behavior from asymptotic bounds.",
  "",
);
for (const view of ["year", "month", "week"]) {
  const a = r.core.filter((x) => x.view === view);
  lines.push(
    "- " +
      view +
      ": " +
      a
        .map(
          (x, i) =>
            x.count +
            ": " +
            f(x.median) +
            " ms" +
            (i
              ? " (" +
                f(x.median / a[i - 1].median) +
                "× time / " +
                f(x.count / a[i - 1].count) +
                "× input)"
              : ""),
        )
        .join("; ") +
      ".",
  );
}
for (const throttle of [1, 4])
  for (const view of ["year", "month", "week"]) {
    const group = r.browser.filter((x) => x.throttle === throttle && x.view === view);
    lines.push(
      "",
      "## Browser " + view + ", CPU " + throttle + "×",
      "",
      "Five pages per count. Each cell median / p95 [min–max]; mount and heap are per-page samples.",
      "",
      "| Events | Mount ms | DOM all nodes | DOM elements | Rendered rows | Heap MiB | Mount long-task count / total ms |",
      "|---:|---:|---:|---:|---:|---:|---:|",
    );
    for (const count of [...new Set(group.map((x) => x.count))]) {
      const g = group.filter((x) => x.count === count);
      lines.push(
        "|" +
          count +
          "|" +
          stat(g.map((x) => x.mount.mountMs)) +
          "|" +
          stat(g.map((x) => x.mount.allNodes)) +
          "|" +
          stat(g.map((x) => x.mount.elements)) +
          "|" +
          stat(g.map((x) => x.mount.rows)) +
          "|" +
          stat(g.map((x) => x.mount.heap / 1048576)) +
          "|" +
          g
            .map((x) => {
              const tasks = x.mount.longTasks.filter(
                (t) =>
                  t.start + t.duration >= x.mount.mountStart &&
                  t.start <= x.mount.mountStart + x.mount.mountMs,
              );
              return tasks.length + "/" + f(tasks.reduce((s, t) => s + t.duration, 0));
            })
            .join(", ") +
          "|",
      );
    }
    lines.push(
      "",
      "### Click to paint opportunity",
      "",
      "Long tasks shown as total count / summed ms across samples; p95 uses nearest rank. Next measured twice/page, others once/page.",
      "",
      "| Events | Action | ms median / p95 [min–max] | Long tasks |",
      "|---:|---|---:|---:|",
    );
    for (const count of [...new Set(group.map((x) => x.count))]) {
      const g = group.filter((x) => x.count === count);
      for (const action of [...new Set(g.flatMap((x) => x.actions.map((a) => a.name)))]) {
        const a = g.flatMap((x) => x.actions.filter((a) => a.name === action));
        const tasks = a.flatMap((x) => x.longTasks);
        lines.push(
          "|" +
            count +
            "|" +
            action +
            "|" +
            stat(a.map((x) => x.ms)) +
            "|" +
            tasks.length +
            " / " +
            f(tasks.reduce((s, t) => s + t.duration, 0)) +
            "|",
        );
      }
    }
    lines.push(
      "",
      "### Wheel scrolling",
      "",
      "Frame columns pool rAF deltas; spread column compares page medians. Bottom must be reached in all five runs.",
      "",
      "| Events | Frame median ms | p95 ms | Worst ms | >16.7 ms | Per-page median range ms | Long tasks count / total ms | Bottom |",
      "|---:|---:|---:|---:|---:|---:|---:|---|",
    );
    for (const count of [...new Set(group.map((x) => x.count))]) {
      const g = group.filter((x) => x.count === count),
        frames = g.flatMap((x) => x.scroll.frames),
        s = stats(frames),
        tasks = g.flatMap((x) => x.scroll.longTasks);
      lines.push(
        "|" +
          count +
          "|" +
          f(s.median) +
          "|" +
          f(s.p95) +
          "|" +
          f(s.max) +
          "|" +
          f(
            (100 * frames.filter((x) => Math.round(x * 1000) / 1000 > 16.7).length) / frames.length,
          ) +
          "%|" +
          stat(g.map((x) => x.scroll.stats.median)) +
          "|" +
          tasks.length +
          " / " +
          f(tasks.reduce((a, t) => a + t.duration, 0)) +
          "|" +
          g.filter((x) => x.scroll.bottom).length +
          "/" +
          g.length +
          "|",
      );
    }
  }
const normal = r.browser.filter((x) => x.throttle === 1);
lines.push(
  "",
  "Small-list caveat: 100-event month/week lists fit inside the scroll area (0/5 runs overflow), so their frame samples are an idle wheel-input baseline, not actual list scrolling.",
  "",
  "Smoothness is not monotonic in n here: year already has p95 33.4 ms at 100 events, month at 1,000 and week at 1,000. Year at 1,000 has no >20 ms samples, while 50,000-year has only occasional 33.3 ms samples. Sticky-heading density and the scaled wheel trajectory differ by data size; this test does not establish a universal event-count cutoff for scroll jank.",
);
lines.push("", "## Thresholds", "");
for (const view of ["year", "month", "week"]) {
  const g = normal.filter((x) => x.view === view);
  const slow = [...new Set(g.map((x) => x.count))].find(
    (count) => stats(g.filter((x) => x.count === count).map((x) => x.mount.mountMs)).median > 100,
  );
  const responsive = [...new Set(g.map((x) => x.count))].find((count) => {
    const actions = g.filter((x) => x.count === count).flatMap((x) => x.actions);
    return [...new Set(actions.map((x) => x.name))].some(
      (name) => stats(actions.filter((x) => x.name === name).map((x) => x.ms)).median > 100,
    );
  });
  lines.push(
    "- " +
      view +
      ": mount median >100 ms at " +
      (slow ?? "no measured size") +
      " events; at least one action median >100 ms at " +
      (responsive ?? "no measured size") +
      " events.",
  );
}
lines.push(
  "- Smoothness: use p95 and worst above; strict >16.7 ms shares include 60 Hz timestamp quantization and small scheduling jitter. A p95 near 16.7 ms alone is not evidence of visible jank; repeated 33+ ms frames are stronger evidence.",
  "",
  "## CPU profiles (separate runs)",
  "",
);
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function decode(text) {
  let v = 0,
    shift = 0,
    out = [];
  for (const c of text) {
    const digit = alphabet.indexOf(c);
    v += (digit % 32) * 2 ** shift;
    if (digit >= 32) shift += 5;
    else {
      out.push(v % 2 ? -Math.floor(v / 2) : Math.floor(v / 2));
      v = 0;
      shift = 0;
    }
  }
  return out;
}
const maps = new Map();
async function mapped(frame) {
  if (!frame.url.startsWith("http") || !frame.url.endsWith(".js")) return "";
  const file = path.basename(frame.url);
  if (!maps.has(file)) {
    const map = JSON.parse(await readFile(root + "/agenda-dist/assets/" + file + ".map", "utf8"));
    let source = 0,
      line = 0,
      column = 0;
    const decoded = map.mappings.split(";").map((row) => {
      let generated = 0;
      return row
        .split(",")
        .filter(Boolean)
        .map((seg) => {
          const d = decode(seg);
          generated += d[0];
          if (d.length >= 4) {
            source += d[1];
            line += d[2];
            column += d[3];
            return { generated, source, line, column };
          }
          return { generated };
        });
    });
    maps.set(file, { map, decoded });
  }
  const { map, decoded } = maps.get(file);
  const seg = decoded[frame.line - 1]
    ?.filter((x) => x.generated <= frame.column && x.source !== undefined)
    .at(-1);
  if (!seg) return "";
  let source = map.sources[seg.source].split("/vendor/omnisuite/").at(-1);
  if (source.includes("node_modules/"))
    source = "node_modules/" + source.slice(source.lastIndexOf("node_modules/") + 13);
  return source + ":" + (seg.line + 1);
}
for (const entry of r.profiles) {
  const profile = JSON.parse(
    await readFile(root + "/agenda-" + entry.scenario + ".cpuprofile", "utf8"),
  );
  const times = new Map();
  for (let i = 0; i < (profile.samples || []).length; i++)
    times.set(
      profile.samples[i],
      (times.get(profile.samples[i]) || 0) + profile.timeDeltas[i] / 1000,
    );
  const groups = new Map();
  for (const node of profile.nodes) {
    const frame = node.callFrame;
    const key = JSON.stringify([
      frame.functionName,
      frame.url,
      frame.lineNumber,
      frame.columnNumber,
    ]);
    const group = groups.get(key) || {
      function: frame.functionName || "(anonymous)",
      url: frame.url,
      line: frame.lineNumber + 1,
      column: frame.columnNumber,
      selfMs: 0,
    };
    group.selfMs += times.get(node.id) || 0;
    groups.set(key, group);
  }
  entry.topCallNodes ??= entry.top;
  entry.selfTimeAggregation = "All call-tree nodes summed by function name and source location";
  entry.sampledSelfMs = [...groups.values()].reduce((sum, g) => sum + g.selfMs, 0);
  entry.top = [...groups.values()].sort((a, b) => b.selfMs - a.selfMs).slice(0, 40);
  lines.push(
    "### " + entry.scenario,
    "",
    "Self time aggregated across every call-tree occurrence of each function/source location.",
    "",
    "| Function | Self ms | Source |",
    "|---|---:|---|",
  );
  for (const frame of entry.top.slice(0, 18)) {
    frame.source = await mapped(frame);
    lines.push(
      "|" +
        frame.function +
        "|" +
        f(frame.selfMs) +
        "|" +
        (frame.source || frame.url || "(V8/runtime)") +
        "|",
    );
  }
}
lines.push(
  "",
  "## Causes and proposed fixes",
  "",
  "1. Every update decodes all inputs via decodeTimelineResult at packages/calendar-effect/src/agenda.ts:243–252, then calls agendaOf at :256–258. Cache decoded events by input identity and group/index by day; navigation should query the period instead of re-decode all n events. Expected gain: remove most repeated schema/Instant decoding on navigation; measure after change before claiming a numeric speedup.",
  "2. agendaOf repeats zoned-date/Instant conversions per event-day (packages/calendar-core/src/agenda.ts:89–108), then locale formats each occupied day (:120–122). Cache day boundaries/labels and event-local endpoints. Expected gain bounded by those functions' profile share; core filtering remains O(n), and sorting remains O(sum k_day log k_day).",
  "3. All day groups and rows materialized at packages/calendar-effect/src/agenda.ts:347–403; each event-day produces a li and three spans, plus text nodes. Window rows with overscan while retaining a sticky active-day header. Expected DOM/memory/render reduction proportional to rendered rows / visible+overscan rows (roughly tens of rows vs thousands); grouping and decode costs remain until fixed separately. Sticky blur at :370 can add raster work; test removing blur only after windowing.",
  "",
  "These are proposed fixes, not measured improvements. CPU self-time attribution excludes native browser layout/raster detail; large '(program)' or '(garbage collector)' shares should not be assigned to one JavaScript function.",
  "",
  "## Failures",
  "",
  r.failures.length
    ? JSON.stringify(r.failures, null, 2)
    : "No benchmark cases failed. See per-run bottom and error arrays in raw results for work validation.",
  "",
  "## Rerun",
  "",
  "From vendor/omnisuite/apps/calendar-example:",
  "",
  "~~~sh",
  "pnpm exec vp build --config bench/agenda/vite.config.mjs",
  "pnpm exec vp build --config bench/agenda/core.config.mjs",
  "pnpm exec vp preview --config bench/agenda/vite.config.mjs",
  "~~~",
  "",
  "In another terminal, same directory:",
  "",
  "~~~sh",
  "node bench/agenda/run.mjs",
  "node bench/agenda/report.mjs",
  "~~~",
  "",
  "Runner waits for the atomic shared lock, executes core then browser, writes /tmp/bench/agenda-results.json and separate .cpuprofile files, and releases the lock in finally. Keep other benchmark workers out of the lock while running.",
  "",
  "Added only apps/calendar-example/bench/agenda/{data.mjs,index.html,page.mjs,vite.config.mjs,core.mjs,core.config.mjs,run.mjs,report.mjs}. No existing project file changed.",
);
lines.push(
  "",
  "Frame threshold arithmetic: deltas rounded to 0.001 ms before testing >16.7 ms, so binary floating-point values such as 16.700000000000045 are counted as 16.7, not a missed budget. Full raw deltas remain in JSON. Mount long-task durations include whole tasks overlapping mount, which can also contain preceding data generation; input long-task attribution uses task start >= click start minus 1 ms.",
);
const rerunIndex = lines.indexOf("node bench/agenda/report.mjs");
const causes = lines.findIndex((x) => x.startsWith("1. Every update"));
lines[causes] =
  "1. Unbounded row DOM: packages/calendar-effect/src/agenda.ts:347–403 materializes every occupied day and row, producing 311,267 attached nodes at 50,000 inputs. Window rows with overscan and retain a sticky active-day heading. Expected DOM reduction: about 99% with a roughly 200-row window; this directly targets the 2,082.5 ms median mount and large native rendering cost. Core/input costs remain, so no wall-time speedup is claimed without a patched run.";
lines[causes + 1] =
  "2. Full timeline work on every model update: packages/calendar-effect/src/agenda.ts:243–252 calls decodeTimelineResult although only decoded events are used. packages/calendar-core/src/timeline.ts:462–486 also builds slots and computes per-event geometry. geometryOf/positionOf contribute 42.90/31.11 ms self in Today and 122.73/106.26 ms in infinite-on. Cache event decoding by input identity and avoid timeline geometry for agenda. Planning target: roughly 50–150 ms per navigation at 50,000 inputs; unmeasured until fixed.";
lines[causes + 2] =
  "3. Endless-mode observations trigger repeated full grouping and synchronous geometry reads: SawTop at packages/calendar-effect/src/agenda.ts:219 changes the model, whose view unconditionally calls agendaOf at :256–258; edge updates at :213–218 expand anchors too. agendaOf self is 803.60 ms for infinite-on versus 253.43 ms for Today; per-day sorting (:123) is 268.98 versus 84.04 ms. Cache layout per events/anchor/view independently of top/title state and memoize day boundaries/labels at packages/calendar-core/src/agenda.ts:89–108, :120–122. Batch the MutationObserver hold reads/writes at packages/calendar-effect/src/agenda.ts:118–139: hold itself has 79.09 ms self and native getBoundingClientRect has 118.42 ms. Planning target: 0.5–1.0 s less repeated CPU work in this large infinite-on case, plus 20–40% lower single-pass core cost from date caching; hypotheses, not measured gains.";
lines.splice(rerunIndex, 0, "node bench/agenda/finalize.mjs");
const fileListIndex = lines.findIndex((x) => x.startsWith("Added only "));
const rectSelf = r.profiles
  .find((p) => p.scenario === "year-50000-infinite-on")
  ?.top.find((frame) => frame.function === "getBoundingClientRect")?.selfMs;
if (Number.isFinite(rectSelf)) lines[causes + 2] = lines[causes + 2].replace("118.42", f(rectSelf));
lines[fileListIndex] =
  "Added only apps/calendar-example/bench/agenda/{data.mjs,index.html,page.mjs,vite.config.mjs,core.mjs,core.config.mjs,run.mjs,finalize.mjs,report.mjs}. No existing project file changed.";
lines.push(
  "",
  "## Expected gains and limits",
  "",
  "Planning estimates, not measured improvements: caching decoded inputs and removing unused timeline slot/geometry work targets roughly 50–150 ms per navigation at 50,000 inputs; date-boundary and label caching targets 20–40% of year core time. These estimates require before/after verification and do not add directly because work overlaps.",
  "",
  "Windowing to about 200 rows would reduce the 50,000-year DOM from 311,267 nodes to roughly 1,500–3,000 nodes (about 99% fewer), while decoded input and grouping costs remain. Native style/layout is also material: the initial mount profile attributes about 378 ms to isRtl, whose getComputedStyle call is at @effect/ui-kit/dist/internal/direction.js:6 (invoked by watchDirection at :74). Supplying explicit direction via the kit's direction context could avoid that CSS-direction read; any wall-time gain is bounded by this profile's measured share and needs validation.",
  "",
  r.coreNote || "Initial core timing run; final quiet repeat pending.",
  "",
  "Profiler scope: final Today and infinite-on profiles surround only the action after setup; extra mount/switch profiles are retained in raw data. The original mount profile includes module loading and deterministic data generation, so its total is not comparable to mountMs.",
  "",
  "No measurements were taken outside an agenda-owned lock and no foreign lock was removed. Lock fairness rules were followed between phases.",
);
lines.push(
  "",
  "Observed core scaling: from 10,000 to 50,000 inputs (5×), year median grows 4.69×, month 6.19×, week 5.54×. This is near-linear in the measured large-input range, with n log n per-day sorting visible as a secondary cost; there is no evidence of quadratic growth. The precise bound is O(n + k + sum(k_day log k_day)), where k counts occupied event-days. Small-input growth is softened by fixed day-label formatting and runtime warmup effects.",
  "",
  "Direction-read caution: getComputedStyle can flush style/layout that the next paint would need anyway. Avoiding the explicit read may reschedule that work rather than remove it; the 378 ms sample is not a guaranteed wall-time saving.",
  "",
  "Profiling setup is deliberately separate: Today uses Next → Today on a fresh year page; infinite-on uses a fresh year page → toggle. The 75-case timing run includes preceding navigation/view changes, so profile totals should not be compared directly with timing medians or interpreted as a speedup. They identify functions doing the same actions with the same input count and range.",
  "",
  "Development smoke checks preceded lock acquisition; all reported final timings were collected under an agenda-owned lock. The quiet repeat and action profiles used a separate short locked phase after other workers received their assigned slots. Rerun scripts enforce a five-minute cooldown after each release, plus 20-second retry intervals.",
);
await writeFile(root + "/agenda-report.md", lines.join("\n") + "\n");
await writeFile(root + "/agenda-results.json", JSON.stringify(r, null, 2));
console.log(root + "/agenda-report.md");
