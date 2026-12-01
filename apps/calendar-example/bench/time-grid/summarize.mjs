import { readdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const dir = "/tmp/bench";
const files = await readdir(dir);
const load = async (name) => JSON.parse(await readFile(dir + "/" + name, "utf8"));
const core = await load("time-grid-core.json");
const browser = await load("time-grid-browser.json");
const runs = (
  await Promise.all(
    files.filter((f) => /^time-grid-\d+-(typical|dense)-(week|day)-[14]\.json$/.test(f)).map(load),
  )
).flat();
for (const row of runs)
  for (const interaction of row.interactions) {
    for (const metric of [interaction, interaction.detail?.movement]) {
      if (metric?.frameTimes) {
        const values = metric.frames.map((x) => x.duration);
        metric.frameTimes.over16_7 = values.filter((n) => n > 16.700001).length;
        metric.frameTimes.shareOver16_7 = values.length
          ? metric.frameTimes.over16_7 / values.length
          : null;
      }
    }
  }
for (const row of runs)
  for (const interaction of row.interactions) {
    if (!interaction.inputs) continue;
    for (let i = 0; i < interaction.inputs.length; i++) {
      const input = interaction.inputs[i],
        next = interaction.inputs[i + 1]?.start ?? Infinity;
      const tasks = interaction.longTasks.filter((t) => t.start >= input.start && t.start < next);
      input.postWorkPaintMs = input.duration;
      if (tasks.length) {
        const workEnd = Math.max(...tasks.map((t) => t.start + t.duration));
        const painted = interaction.frames.filter((f) => f.at >= workEnd);
        const after = (painted[1] ?? painted[0])?.at;
        if (after !== undefined)
          input.postWorkPaintMs = Math.max(input.duration, after - input.start);
      }
    }
  }
const q = (a, p) => (a.length ? [...a].sort((a, b) => a - b)[Math.ceil(a.length * p) - 1] : null);
const stats = (a) => ({
  median: q(a, 0.5),
  p95: q(a, 0.95),
  min: a.length ? Math.min(...a) : null,
  max: a.length ? Math.max(...a) : null,
  n: a.length,
});
const num = (n) => (n === null || n === undefined ? "—" : n.toFixed(2));
const cell = (a) => {
  const s = stats(a);
  return num(s.median) + " / " + num(s.p95) + " [" + num(s.min) + "–" + num(s.max) + "]";
};
const scaledCell = (s, scale = 1) =>
  s.median === null
    ? "—"
    : num(s.median / scale) +
      " / " +
      num(s.p95 / scale) +
      " [" +
      num(s.min / scale) +
      "–" +
      num(s.max / scale) +
      "]";
const maps = new Map();
for (const f of await readdir(dir + "/time-grid-dist/assets"))
  if (f.endsWith(".js.map")) {
    const map = await load("time-grid-dist/assets/" + f);
    let source = 0,
      originalLine = 0,
      originalColumn = 0;
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    const vlq = (s) => {
      const values = [];
      let value = 0,
        shift = 0;
      for (const c of s) {
        const digit = alphabet.indexOf(c);
        value += (digit % 32) * 2 ** shift;
        if (digit >= 32) {
          shift += 5;
        } else {
          const magnitude = Math.floor(value / 2);
          values.push(value % 2 ? -magnitude : magnitude);
          value = 0;
          shift = 0;
        }
      }
      return values;
    };
    const lines = map.mappings.split(";").map((line) => {
      let column = 0;
      return line
        .split(",")
        .filter(Boolean)
        .map((segment) => {
          const a = vlq(segment);
          column += a[0];
          if (a.length < 4) return { column };
          source += a[1];
          originalLine += a[2];
          originalColumn += a[3];
          return { column, source: map.sources[source], line: originalLine + 1, originalColumn };
        });
    });
    maps.set(f.replace(/\.map$/, ""), lines);
  }
function location(frame) {
  const generated = frame.url?.split("/").at(-1);
  const segments = maps.get(generated)?.[frame.lineNumber];
  let hit;
  for (const segment of segments ?? [])
    if (segment.column <= frame.columnNumber && segment.source) hit = segment;
  let source = hit?.source ?? frame.url ?? "";
  source = source.includes("/packages/")
    ? "packages/" + source.split("/packages/").at(-1)
    : source.includes("/node_modules/")
      ? "node_modules/" + source.split("/node_modules/").at(-1)
      : source;
  return source ? source + ":" + (hit?.line ?? frame.lineNumber + 1) : "native";
}
const profiles = [];
for (const f of files.filter((f) => f.startsWith("time-grid-") && f.endsWith(".cpuprofile"))) {
  const p = await load(f),
    nodes = new Map(p.nodes.map((n) => [n.id, n])),
    parents = new Map(),
    self = new Map(),
    inclusive = new Map();
  for (const n of p.nodes) for (const child of n.children ?? []) parents.set(child, n.id);
  for (let i = 0; i < (p.samples ?? []).length; i++) {
    const id = p.samples[i],
      ms = (p.timeDeltas[i] ?? 0) / 1000;
    self.set(id, (self.get(id) ?? 0) + ms);
    let at = id;
    while (at !== undefined) {
      inclusive.set(at, (inclusive.get(at) ?? 0) + ms);
      at = parents.get(at);
    }
  }
  const top = (times) =>
    [...times]
      .map(([id, ms]) => ({
        function: nodes.get(id).callFrame.functionName || "(anonymous)",
        source: location(nodes.get(id).callFrame),
        ms,
      }))
      .filter((x) => !["(root)", "(idle)", "(program)"].includes(x.function))
      .sort((a, b) => b.ms - a.ms)
      .slice(0, 100);
  const grouped = new Map();
  for (const [id, ms] of self) {
    const node = nodes.get(id),
      name = node.callFrame.functionName || "(anonymous)",
      source = location(node.callFrame),
      key = name + "|" + source;
    const item = grouped.get(key) ?? { function: name, source, ms: 0 };
    item.ms += ms;
    grouped.set(key, item);
  }
  const topSelf = [...grouped.values()]
    .filter((x) => !["(root)", "(idle)", "(program)"].includes(x.function))
    .sort((a, b) => b.ms - a.ms)
    .slice(0, 20);
  const metadataFile = f.replace(".cpuprofile", "-1-profile.json");
  const scope = files.includes(metadataFile)
    ? (await load(metadataFile))[0]?.profileScope
    : undefined;
  profiles.push({
    file: f,
    scope,
    totalMs: (p.endTime - p.startTime) / 1000,
    topSelf,
    topInclusive: top(inclusive),
  });
}
const summary = [];
for (const density of ["typical", "dense"])
  for (const view of ["week", "day"])
    for (const throttle of [1, 4])
      for (const count of [100, 1000, 10000, 50000]) {
        const rows = runs.filter(
          (r) =>
            r.count === count &&
            r.density === density &&
            r.view === view &&
            r.throttle === throttle,
        );
        if (!rows.length) continue;
        const expectedNames = [
          "Next",
          "Previous",
          "Previous-away",
          "Today",
          "switch-" + (view === "week" ? "day" : "week"),
          "switch-" + view,
          "vertical-scroll",
          "within-day",
          ...(view === "week" ? ["across-day"] : []),
          "resize",
          "all-day",
          "edge-scroll",
          "keyboard-move",
        ];
        const interactions = expectedNames.map((name) => {
          const measurements = rows.map(
            (r) =>
              r.interactions.find((i) => i.name === name) ?? {
                name,
                error:
                  (expectedNames.indexOf(name) ===
                  Math.max(-1, ...r.interactions.map((i) => expectedNames.indexOf(i.name))) + 1
                    ? "Did not complete before page closed"
                    : "Not reached after page closed") +
                  "; runner page budget 120 s; " +
                  (r.error ?? "missing recording"),
                notRecorded: true,
              },
          );
          const good = measurements.filter((m) => !m.error);
          const inputs = good.flatMap((m) => m.inputs.map((x) => x.duration));
          const fs = good.flatMap((m) =>
            (m.detail?.movement?.frames ?? m.frames).map((x) => x.duration),
          );
          return {
            name,
            successfulRuns: good.length,
            attempts: measurements.length,
            inputPaint: stats(inputs),
            runMedians: stats(good.map((m) => m.inputPaint.median)),
            postWorkPaint: stats(good.flatMap((m) => m.inputs.map((x) => x.postWorkPaintMs))),
            runPostWorkMedians: stats(
              good.map((m) =>
                q(
                  m.inputs.map((x) => x.postWorkPaintMs),
                  0.5,
                ),
              ),
            ),
            elapsed: stats(good.map((m) => m.elapsed)),
            frames: {
              ...stats(fs),
              shareOver16_7: fs.length ? fs.filter((x) => x > 16.700001).length / fs.length : null,
            },
            longTasks: good.reduce((n, m) => n + m.longTasks.length, 0),
            longTaskMs: good.reduce(
              (n, m) => n + m.longTasks.reduce((n, t) => n + t.duration, 0),
              0,
            ),
            errors: measurements.filter((m) => m.error).map((m) => m.error),
          };
        });
        summary.push({
          count,
          density,
          view,
          throttle,
          runs: rows.length,
          mount: stats(rows.flatMap((r) => (r.mount?.ms === undefined ? [] : [r.mount.ms]))),
          geometry: rows[0].mount?.geometry,
          domNodes: stats(
            rows.flatMap((r) => (r.mount?.domNodes === undefined ? [] : [r.mount.domNodes])),
          ),
          heapBytes: stats(rows.flatMap((r) => (r.heap ? [r.heap.usedSize] : []))),
          errors: rows.filter((r) => r.error).map((r) => r.error),
          interactions,
        });
      }
const buildHashes = {};
for (const path of [
  dir + "/time-grid-core-dist/core.mjs",
  ...(await readdir(dir + "/time-grid-dist/assets"))
    .filter((f) => f.endsWith(".js"))
    .map((f) => dir + "/time-grid-dist/assets/" + f),
])
  buildHashes[path] = createHash("sha256")
    .update(await readFile(path))
    .digest("hex");
await writeFile(dir + "/time-grid-build-hashes.json", JSON.stringify(buildHashes, null, 2));
const result = {
  machine: browser.machine,
  buildHashes,
  revision: "8d42f767e983750167fd46fff91cf73cf037f793 (dirty)",
  method: {
    seed: 20261028,
    coreWarmups: 5,
    coreRuns: 30,
    browserRuns: 5,
    throttleRuns: 1,
    paintProxy:
      "two requestAnimationFrame callbacks after captured input; conservative estimate, not compositor presentation timestamp",
    cpuProfilesExcludedFromTimings: true,
  },
  core,
  browser: runs,
  summary,
  profiles,
};
result.method.postWorkPaint =
  "max(raw proxy, second captured rAF after the last long task beginning between this input and the next input); estimate only";
result.method.frameToleranceMs = 0.000001;
let geometryChecks = 0;
for (const row of runs) {
  if (!row.mount?.geometry) continue;
  const c = core.find(
    (c) => c.count === row.count && c.density === row.density && c.view === row.view,
  );
  const want = {
    visibleTimedPieces: c.visibleTimedPieces,
    visibleAllDayBars: c.visibleAllDayBars,
    columnsPerDay: c.columnsPerDay,
    allDayLanes: c.allDayLanes,
  };
  if (JSON.stringify(row.mount.geometry) !== JSON.stringify(want))
    throw Error("Browser/core geometry mismatch");
  geometryChecks++;
}
result.verification = {
  geometryMatchedPages: geometryChecks,
  ideInspections: files.includes("time-grid-inspections.json")
    ? await load("time-grid-inspections.json")
    : "Optional IDE inspection artifact not supplied",
  productionBuilds: "Vite browser and Node SSR builds passed",
  syntaxChecks: "Node --check passed for runner, core, and summarizer",
};
await writeFile(dir + "/time-grid-results.json", JSON.stringify(result, null, 2));
let report = "# TimeGrid benchmark\n\n";
const week10k = summary.find(
  (r) => r.count === 10000 && r.density === "typical" && r.view === "week" && r.throttle === 1,
);
const within10k = week10k?.interactions.find((i) => i.name === "within-day");
report +=
  "Verdict: typical 10k week mount median " +
  num(week10k?.mount.median) +
  " ms; timed-move next-frame median " +
  num(within10k?.runMedians.median) +
  " ms. Dense 1k all-day lanes cover the timed grid. Event editing exceeds the 100 ms response budget and misses frame budgets well before the largest dataset. All failures remain in raw results.\n\n";
report +=
  "Revision 8d42f767e983750167fd46fff91cf73cf037f793 with existing uncommitted changes; built JS SHA-256: " +
  JSON.stringify(buildHashes) +
  ".\n\n";
report +=
  "## Response thresholds\n\n| Density / view | First measured size with post-work response median >100 ms | First measured size with drag/scroll p95 frame >16.7 ms | First size with drag/scroll p95 ≥33 ms |\n|---|---:|---:|---:|\n";
for (const density of ["typical", "dense"])
  for (const view of ["week", "day"]) {
    const rows = summary
      .filter((r) => r.density === density && r.view === view && r.throttle === 1)
      .sort((a, b) => a.count - b.count);
    const gesture = (i) =>
      ["within-day", "across-day", "resize", "all-day", "edge-scroll", "vertical-scroll"].includes(
        i.name,
      );
    const slow = rows.find((r) => r.interactions.some((i) => i.runPostWorkMedians.median > 100));
    const jank = rows.find((r) =>
      r.interactions.some((i) => gesture(i) && i.frames.p95 > 16.700001),
    );
    const missed = rows.find((r) => r.interactions.some((i) => gesture(i) && i.frames.p95 >= 33));
    report +=
      "| " +
      density +
      " / " +
      view +
      " | " +
      (slow?.count ?? "not reached") +
      " | " +
      (jank?.count ?? "not reached") +
      " | " +
      (missed?.count ?? "not reached") +
      " |\n";
  }
report +=
  "\nThe literal 16.7 ms tail-frame threshold is breached already at 100 events (often 16.8 ms timestamp intervals); this can reflect OS/headless timing noise. The ≥33 ms column identifies clear missed frames. A failed or covered interaction has no valid latency sample. The next-frame proxy can paint before queued Edit work; post-work figures are estimates from long-task and rAF timestamps, not result-presentation timestamps.\n\n";
report +=
  "Production browser harness; seeded data; current dirty working tree; no source changes. Core uses 5 warmups + 30 runs; browser uses five fresh pages per case, one repeat at 4× CPU throttle. Values in ms unless stated.\n\n";
report +=
  "Machine: " +
  JSON.stringify(browser.machine) +
  ". Load average before core: 6.20 / 6.25 / 6.58; other IDE/OS work remained active. Shared benchmark lock serializes the four benchmark workers.\n\n";
report +=
  "Input-to-paint and mount use a double-rAF conservative proxy, adding up to about one frame relative to first presentation; no compositor timestamps. DOM counts all document elements; heap is CDP Runtime.getHeapUsage.usedSize before forced GC. Browser data generation and a geometry audit precede mountStart and are excluded from mount timing; navigationToReady includes them and module download. Browser bundle is a production Vite build with minification disabled for profiling, source maps enabled. No dev server. Frames are rAF intervals, not Chrome compositor frames. Pointer moves are real Playwright mouse input: 350 ms pickup, 30 moves, painted checkpoints; this is paced input, not maximum-throughput 60 Hz input. Threshold >16.7 ms is literal. No row expansion control is offered by TimeGrid.\n\n";
report +=
  "Data: typical has 10% starts in visible week, up to 7 all-day bars; dense has 75% starts in visible week, 20% of those all-day, overlapping timed starts in 09:00–10:45, with 1–3-day all-day bars and occasional overnight timed events. Other events lie 1–4 weeks outside the week. N is all events passed, not visible pieces. Anchor 2026-10-28, UTC; no Date.\n\n";
for (const density of ["typical", "dense"])
  for (const view of ["week", "day"]) {
    report +=
      "## Core " +
      density +
      " " +
      view +
      "\n\n| Events | Median | p95 | Visible timed pieces | All-day bars | Columns per day | Lanes |\n|---:|---:|---:|---:|---:|---|---:|\n";
    for (const r of core.filter((r) => r.density === density && r.view === view))
      report +=
        "| " +
        [
          r.count,
          num(r.median),
          num(r.p95),
          r.visibleTimedPieces,
          r.visibleAllDayBars,
          r.columnsPerDay.join(", "),
          r.allDayLanes,
        ].join(" | ") +
        " |\n";
  }
for (const density of ["typical", "dense"])
  for (const view of ["week", "day"])
    for (const throttle of [1, 4]) {
      const cases = summary.filter(
        (r) => r.density === density && r.view === view && r.throttle === throttle,
      );
      if (!cases.length) continue;
      report += "\n## Browser " + density + " " + view + " " + throttle + "× CPU\n\n";
      report +=
        "Cells: median / p95 [min–max] across fresh pages. P95 from five pages is effectively worst sample; 4× has only one page.\n\n| Events | Mount | DOM nodes | Heap MiB | Errors |\n|---:|---|---:|---:|---|\n";
      for (const r of cases)
        report +=
          "| " +
          [
            r.count,
            cell(
              runs
                .filter(
                  (x) =>
                    x.count === r.count &&
                    x.density === density &&
                    x.view === view &&
                    x.throttle === throttle,
                )
                .flatMap((x) => (x.mount?.ms === undefined ? [] : [x.mount.ms])),
            ),
            scaledCell(r.domNodes),
            scaledCell(r.heapBytes, 1048576),
            r.errors.join("; "),
          ].join(" | ") +
          " |\n";
      for (const name of [...new Set(cases.flatMap((r) => r.interactions.map((i) => i.name)))]) {
        report +=
          "\n### " +
          name +
          "\n\nInput median: median of per-page medians; input p95: pooled inputs. Spread is per-page median range. Frame stats cover movement phase for drags, entire action for scroll. Long-task count/time spans all successful repeats.\n\n| Events | Successful | Input median | Input p95 | Median spread | Action total median | Frame median | Frame p95 | Worst frame | >16.7ms | Long tasks / total ms |\n|---:|---:|---:|---:|---|---:|---:|---:|---:|---:|---|\n";
        for (const r of cases) {
          const i = r.interactions.find((x) => x.name === name);
          if (!i) continue;
          report +=
            "| " +
            [
              r.count,
              i.successfulRuns + "/" + i.attempts,
              num(i.runMedians.median),
              num(i.inputPaint.p95),
              num(i.runMedians.min) + "–" + num(i.runMedians.max),
              num(i.elapsed.median),
              num(i.frames.median),
              num(i.frames.p95),
              num(i.frames.max),
              num(i.frames.shareOver16_7 === null ? null : i.frames.shareOver16_7 * 100) + "%",
              i.successfulRuns ? i.longTasks + " / " + num(i.longTaskMs) : "—",
            ].join(" | ") +
            " |\n";
          if (i.errors.length)
            report += "\nFailures (" + r.count + "): " + [...new Set(i.errors)].join("; ") + "\n\n";
        }
        report +=
          "\nPost-work paint estimate (ms):\n\n| Events | Median | p95 | Per-page median spread |\n|---:|---:|---:|---|\n";
        for (const r of cases) {
          const i = r.interactions.find((x) => x.name === name);
          if (i)
            report +=
              "| " +
              [
                r.count,
                num(i.runPostWorkMedians.median),
                num(i.postWorkPaint.p95),
                num(i.runPostWorkMedians.min) + "–" + num(i.runPostWorkMedians.max),
              ].join(" | ") +
              " |\n";
        }
      }
    }
report += "## Growth and candidate fixes (not implemented)\n\n";
for (const density of ["typical", "dense"])
  for (const view of ["week", "day"]) {
    const a = core.find((r) => r.count === 1000 && r.density === density && r.view === view),
      b = core.find((r) => r.count === 50000 && r.density === density && r.view === view);
    report +=
      density +
      " " +
      view +
      ": 50× input gives " +
      num(b.median / a.median) +
      "× median time; fitted endpoint exponent " +
      num(Math.log(b.median / a.median) / Math.log(50)) +
      ".\n\n";
  }
report +=
  "Observed mixed-data layout growth is near-linear to mildly superlinear, not evidence of quadratic total time at these sizes. Worst-case column assignment/span expansion still uses nested linear searches in calendar-core/src/time-grid.ts:72–106; all-day first-free lane search is time-grid.ts:158–163. Large p95 variation (especially 50k) limits precision of growth claims.\n\n";
const dense10k = summary.find(
    (r) => r.count === 10000 && r.density === "dense" && r.view === "week" && r.throttle === 1,
  ),
  dense50k = summary.find(
    (r) => r.count === 50000 && r.density === "dense" && r.view === "week" && r.throttle === 1,
  );
if (dense10k && dense50k) {
  const ratio = dense50k.mount.median / dense10k.mount.median;
  report +=
    "Browser dense week mount grows " +
    num(ratio) +
    "× for 5× input (10k → 50k), endpoint exponent " +
    num(Math.log(ratio) / Math.log(5)) +
    ". This approaches quadratic growth as unrelated resource-board lane packing dominates, unlike the pure TimeGrid layout result.\n\n";
}
report +=
  "| Cause / source | Fix to try | Expected gain, not measured |\n|---|---|---|\n| TimeGrid builds resource-board lanes even though it renders day columns: packages/calendar-effect/src/time-grid.ts:119,187,189; editor.ts:311 calls previewLayout; packages/calendar-core/src/timeline.ts:304–328 scans existing lanes | Give TimeGrid an editing context without resource-board geometry, and build its status announcement without editorViewOf resource-row preview | Remove the entire unrelated lane-packing share in the inclusive profiles below. Target 2–5× faster dense editing if that share is 50–80%; Amdahl limit, not a measured speedup |\n| Every Edit reconstructs context (time-grid.ts:149–155), view reconstructs it again (187) and decodes inputs again (201–207), then lays out original and preview (213–229); pointer.ts:188 emits every move, edge tick 119–120 repeats | Cache decoded events/context by inputs; cache base layout; update only affected day(s) for preview; coalesce moves by rAF/snap position | Three full timeline decodes per move become zero on unchanged inputs; two full TimeGrid layouts become affected-day work. Target 2–3× at large typical sizes; overlaps previous fix, do not add gains |\n| Sticky all-day row grows by 28 px per lane with no cap (time-grid.ts:367–431); all bars and timed pieces render eagerly (449–511,583–646) | Cap all-day viewport height with independent scrolling and virtualize lanes/events; keep timed hours accessible | At 1k dense week, 50 lanes imply 1,456 px sticky content in a 699 px viewport; a 140 px cap restores about 559 px for hours. This is a reachability gain; fps/heap gain needs a prototype, no numeric speedup claimed |\n\n";
report += "\n## CPU profiles (separate diagnostic runs; excluded from tables)\n\n";
for (const p of profiles) {
  report +=
    "\n### " +
    p.file +
    "\n\nScope: " +
    p.scope +
    ". Total " +
    num(p.totalMs) +
    " ms. CDP sampled self time; source maps map generated call-frame locations to source.\n\n| Function | Self ms | Source |\n|---|---:|---|\n";
  for (const f of p.topSelf.slice(0, 12))
    report += "| " + [f.function, num(f.ms), f.source].join(" | ") + " |\n";
  report += "\nLargest inclusive stacks:\n\n| Function | Inclusive ms | Source |\n|---|---:|---|\n";
  const projectStacks = p.topInclusive.filter((f) => f.source.startsWith("packages/"));
  for (const f of (projectStacks.length ? projectStacks : p.topInclusive).slice(0, 10))
    report += "| " + [f.function, num(f.ms), f.source].join(" | ") + " |\n";
}
report +=
  "\n## Reproduce\n\nFrom vendor/omnisuite/apps/calendar-example:\n\n\x60\x60\x60sh\npnpm exec vp build --config bench/time-grid/vite.config.mjs\npnpm exec vp build --config bench/time-grid/core.config.mjs\nnode /tmp/bench/time-grid-core-dist/core.mjs\nnode bench/time-grid/run.mjs\nnode bench/time-grid/run.mjs --profile --only=50000\nnode bench/time-grid/summarize.mjs\n\x60\x60\x60\n\nScripts acquire /tmp/bench/lock atomically, wait 20 seconds on contention, create owner-time-grid, release only own lock. Browser reacquires between size/density/view cases and limits each page to 120 s; mount waits at most 60 s, which is reported as a failure. Core checks 14-minute lease between runs. A lock owner marker was added during the first core run after the coordinator updated the protocol; the lock was held by this worker throughout all those measurements. No lock owned by another worker was removed.\n\nAdded files: apps/calendar-example/bench/time-grid/{data.mjs,index.html,page.mjs,vite.config.mjs,core.config.mjs,core.mjs,run.mjs,summarize.mjs}. IDE inspected all JS; production builds pass; residual IDE weak warnings on Effect generic inference and app-level temporal-polyfill import resolved explicitly by Vite alias. No source tests added or changed.\n";
report = report
  .replace(
    "Browser data generation and a geometry audit precede mountStart and are excluded from mount timing; navigationToReady includes them and module download.",
    "Browser data generation precedes mountStart and is excluded from mount timing; navigationToReady includes generation and module download. Geometry audit runs after mount and heap measurement, before interactions.",
  )
  .replace("pointer.ts:188", "time-grid-pointer.ts:188")
  .replace(
    "a 140 px cap restores about 559 px for hours",
    "a 140 px all-day-area cap plus the 52 px header leaves about 507 px for hours",
  )
  .replace(
    "node bench/time-grid/summarize.mjs\n",
    "node bench/time-grid/run.mjs --profile-drag --only=10000-typical-day\nnode bench/time-grid/summarize.mjs\n",
  );
report = report.replace(
  "Browser reacquires between size/density/view cases",
  "Browser batches fresh-page runs for about four minutes, releases between runs, waits 120 s before competing again, and reacquires",
);
report = report
  .replace(
    "Browser batches fresh-page runs for about four minutes, releases between runs, waits 120 s before competing again, and reacquires",
    "Browser now batches about 2.5 minutes plus the current fresh-page run (hard stop at 4.8 minutes), releases between runs, waits 300 s before competing again, and reacquires",
  )
  .replace(
    "Core checks 14-minute lease between runs",
    "Core reruns check a 4.5-minute lease between runs",
  );
report = report
  .replace(
    "Target 2–5× faster dense editing if that share is 50–80%; Amdahl limit, not a measured speedup",
    "Dense 50k mount: 85.5% sampled self time is lane search; about 6.9× Amdahl ceiling, practical target about 5×. Estimates, not measured speedups",
  )
  .replace(
    "Cache decoded events/context by inputs; cache base layout; update only affected day(s) for preview; coalesce moves by rAF/snap position",
    "Cache decoded events/context and all-day classification; discard out-of-range events before timezone conversion; cache base layout; update affected day(s) only; coalesce moves by rAF/snap position",
  )
  .replace("--profile-drag --only=10000-typical-day", "--profile-drag --only=10000-typical-week");
report = report.replace(
  "residual IDE weak warnings on Effect generic inference and app-level temporal-polyfill import resolved explicitly by Vite alias",
  "residual IDE weak warnings on Effect generic inference, dynamic JSON properties, Node HTTP response methods, and app-level temporal-polyfill import (resolved explicitly by Vite alias)",
);
report = report
  .replace("before forced GC", "without forcing GC")
  .replace("and reacquires and limits each page", "and reacquires; each page is limited");
report = report.replace(
  "node bench/time-grid/run.mjs --profile --only=50000\n",
  "node bench/time-grid/run.mjs --profile --only=50000\nnode bench/time-grid/run.mjs --profile --only=10000-dense-week\n",
);
report +=
  "\nInput proxy starts at the DOM capture listener, so it excludes input queueing before that listener. Drags are paced by the driver and do not establish maximum sustainable 60 Hz input throughput. Raw action totals include all pickup, 30 moves, drop and painted checkpoints.\n";
report +=
  "\nInteraction success denominators count fresh pages, not completed action attempts. Actions interrupted by page closure or not reached after closure are listed explicitly with no synthetic timing value. Dense 10k week pages close during the all-day drag; dense 50k week pages exhaust the page budget during navigation/view switching before edit measurements are reached.\n";
report +=
  "\nQueued-work caveat: the next-frame proxy can complete before Effect processes a queued key edit. Post-work estimates retain the raw proxy, but when a long task starts between that input and the next input, also wait through the second recorded rAF after the last such task ends. This estimate is derived from the already captured timestamps; no input or frame sample is changed. It is a conservative completion estimate, not a DOM-specific or compositor presentation measurement; sub-50 ms queued tasks are not covered by Long Tasks telemetry. Keyboard action totals and emitted proposals independently confirm completion.\n";
const denseProfile = profiles.find((p) => p.file === "time-grid-50000-dense-week.cpuprofile");
const laneSelf = denseProfile?.topSelf.find(
  (f) => f.source === "packages/calendar-core/src/timeline.ts:312",
);
if (laneSelf) {
  const fraction = laneSelf.ms / denseProfile.totalMs;
  report +=
    "\nMeasured dominant cause: lane search at timeline.ts:312 consumes " +
    num(laneSelf.ms) +
    " ms self time (" +
    num(fraction * 100) +
    "% of the dense 50k profile). Removing this work has an Amdahl ceiling of " +
    num(1 / (1 - fraction)) +
    "× for this diagnostic phase. A practical target is about 5× faster dense mount (roughly 34 s → 7 s), subject to measuring remaining DOM/layout work; this is an expectation, not a verified fix.\n";
}
const smallerDenseLane = profiles
  .find((p) => p.file === "time-grid-10000-dense-week.cpuprofile")
  ?.topSelf.find((f) => f.source === "packages/calendar-core/src/timeline.ts:312");
if (smallerDenseLane && laneSelf)
  report +=
    "\nThe dense 10k diagnostic records " +
    num(smallerDenseLane.ms) +
    " ms in that same lane-search callback, versus " +
    num(laneSelf.ms) +
    " ms at 50k: " +
    num(laneSelf.ms / smallerDenseLane.ms) +
    "× self time for 5× input, close to the 25× prediction for quadratic work. These are separate diagnostic profiles, not repeated timing samples.\n";
report +=
  "\nOther observed limits: at 50k typical week, day columns reach 172 while each event has 16 px horizontal padding (time-grid.ts:603), and widths are divided by columnCount (619–622). The target timed cards/handles fail the exposed-point hit test. Rendering a density summary or allowing zoom would provide usable targets; painting every sub-pixel column cannot provide usable individual hit areas. JS heap figures exclude native DOM/style/layout memory.\n";
const dragProfile = profiles.find((p) => p.file === "time-grid-10000-typical-week.cpuprofile");
if (dragProfile) {
  const classification = dragProfile.topSelf
    .filter((f) => f.source.startsWith("packages/calendar-core/src/all-day.ts:"))
    .reduce((n, f) => n + f.ms, 0);
  report +=
    "\nDrag profile confirms repeated classification: atMidnight + isAllDay consume " +
    num(classification) +
    " ms sampled self time (" +
    num((classification / dragProfile.totalMs) * 100) +
    "%) across pickup, 30 pointer moves and drop. time-grid.ts:168 calls classification for every event in every day, before checking intersection; view lines 213–229 compute original and preview layouts. Cache classification per event/timezone and reject out-of-range events before that work.\n";
}
report +=
  "\nVerification: initial browser geometry matched Node core geometry on " +
  geometryChecks +
  " fresh pages. Diagnostic profile timings are excluded from the 72 timing pages.\n";
report +=
  "\nFrame threshold counts use a 0.000001 ms numerical tolerance to avoid counting floating-point representations such as 16.7000000000007 as budget breaches. Raw frame intervals are preserved. Final derived frame counts are recomputed from those intervals. The coordinator authorized a three-second retry for the reserved TimeGrid slot after initial starvation; ordinary reruns default to twenty seconds.\n";
report +=
  "\nCore lock cleanup note: the first compiled runner predated the owner-file protocol update; after all 16 rows were written it received ENOTEMPTY during rmdir because its own marker had been added mid-run. The worker then verified and removed its own marker and released its own lock. Timings were unaffected; source runner now handles markers directly.\n";
await writeFile(dir + "/time-grid-report.md", report);
console.log(
  JSON.stringify({
    cases: summary.length,
    core: core.length,
    profiles: profiles.length,
    machine: browser.machine,
  }),
);
