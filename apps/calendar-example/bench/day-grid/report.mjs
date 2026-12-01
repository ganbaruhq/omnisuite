import { readFile, writeFile, readdir } from "node:fs/promises";
import { SourceMap } from "node:module";
const dir = "/tmp/bench";
const core = JSON.parse(await readFile(dir + "/day-grid-core.json", "utf8"));
const browser = JSON.parse(await readFile(dir + "/day-grid-browser.json", "utf8"));
let mounts = [];
try {
  mounts = JSON.parse(await readFile(dir + "/day-grid-mounts.json", "utf8"));
} catch {}
for (const c of browser.cases)
  for (const o of c.interactions)
    if (
      o.status !== "over-budget" &&
      (o.name.startsWith("drag") || o.name === "resize" || o.name === "keyboard-move") &&
      (o.proposals !== 1 || (o.name !== "keyboard-move" && !o.started))
    )
      c.errors.push(
        "Validation: " + o.name + " started=" + o.started + " proposals=" + o.proposals,
      );
const stats = (a) => {
  const s = a.filter(Number.isFinite).sort((a, b) => a - b);
  return s.length
    ? {
        median:
          s.length % 2
            ? s[Math.floor(s.length * 0.5)]
            : (s[Math.floor(s.length * 0.5) - 1] + s[Math.floor(s.length * 0.5)]) / 2,
        p95: s[Math.ceil(s.length * 0.95) - 1],
        min: s[0],
        max: s.at(-1),
      }
    : null;
};
for (const c of core) Object.assign(c, stats(c.runs));
for (const c of browser.cases)
  for (const o of c.interactions) {
    o.inputToPaint = stats((o.inputs || []).map((x) => x.ms));
    const prior = o.frameStats;
    o.frameStats = {
      ...prior,
      ...stats(o.frames),
      over16_7: o.frames.filter((x) => x > 16.700001).length / o.frames.length,
    };
  }
const fmt = (x) => (Number.isFinite(x) ? x.toFixed(2) : "—");
const maps = new Map();
for (const name of await readdir(dir + "/day-grid-dist/assets"))
  if (name.endsWith(".js.map")) {
    const raw = JSON.parse(await readFile(dir + "/day-grid-dist/assets/" + name, "utf8"));
    maps.set(name.slice(0, -4), new SourceMap(raw));
  }
for (const profile of browser.profiles)
  if (profile.path) {
    const p = JSON.parse(await readFile(profile.path, "utf8"));
    const weights = new Map();
    for (let i = 0; i < (p.samples || []).length; i++)
      weights.set(p.samples[i], (weights.get(p.samples[i]) || 0) + (p.timeDeltas[i] || 0));
    const grouped = new Map();
    for (const node of p.nodes) {
      const call = node.callFrame;
      const map = maps.get(call.url.split("/").at(-1));
      const source = map?.findEntry(call.lineNumber, call.columnNumber);
      const item = {
        function: source?.name || call.functionName || "(anonymous)",
        selfMs: (weights.get(node.id) || 0) / 1000,
        source: source?.originalSource || call.url,
        line: (source?.originalLine ?? call.lineNumber) + 1,
      };
      const prefix = "/vendor/omnisuite/";
      const cut = item.source.indexOf(prefix);
      if (cut >= 0) item.source = item.source.slice(cut + prefix.length);
      const labels = {
        "packages/calendar-core/src/timeline.ts:312": "placeInLanes: laneEnds.findIndex",
        "packages/calendar-core/src/day-grid.ts:83": "dayGrid: event projection",
        "packages/calendar-core/src/day-grid.ts:80": "dayGrid: daysBetween",
        "packages/calendar-core/src/day-grid.ts:101": "dayGrid: sort comparator",
        "packages/calendar-core/src/day-grid.ts:111": "dayGrid: occupied lane search",
        "packages/calendar-core/src/day-grid.ts:149": "dayGrid: day-event projection",
        "packages/calendar-core/src/schema.ts:47": "Datetime schema filter",
      };
      item.function = labels[item.source + ":" + item.line] || item.function;
      const key = item.function + "|" + item.source + "|" + item.line;
      const prior = grouped.get(key);
      if (prior) prior.selfMs += item.selfMs;
      else grouped.set(key, item);
    }
    profile.totalSampleMs = [...weights.values()].reduce((a, b) => a + b, 0) / 1000;
    profile.mappedTop = [...grouped.values()].sort((a, b) => b.selfMs - a.selfMs).slice(0, 20);
  }
const results = { ...browser, core, mounts };
await writeFile(dir + "/day-grid-results.json", JSON.stringify(results, null, 2));
const denseSource = browser.cases.some(
  (c) =>
    c.n === 10000 &&
    c.density === 0.7 &&
    c.interactions.some((o) => o.name === "drag-day" && o.inputs?.length),
)
  ? browser.cases
  : browser.failureCases || [];
const denseStats = stats(
  denseSource
    .filter((c) => c.n === 10000 && c.density === 0.7 && c.throttle === 1)
    .flatMap((c) =>
      c.interactions
        .filter((o) => o.name.startsWith("drag") || o.name === "resize")
        .flatMap((o) => (o.inputs || []).filter((x) => x.type === "pointermove").map((x) => x.ms)),
    ),
);
let out = "# DayGrid benchmark\n\n";
out +=
  "At 10,000 inputs / 70% visible starts, one over-budget attempt measured pointer move input→paint at " +
  fmt(denseStats?.median) +
  "ms median / " +
  fmt(denseStats?.p95) +
  "ms p95. Full 30-move gestures took 73–76 seconds; further pointer timing repetitions were omitted under the 60-second budget. Core dense month at 50,000 inputs took " +
  fmt(core.find((c) => c.n === 50000 && c.density === 0.7 && c.view === "month")?.median) +
  "ms median.\n\n";

out +=
  "Production build; no existing project files changed. Seed 47391; UTC; anchor 2026-11-16. Event count is total input count. Visible-start densities 20% and 70%, others start 45–224 days after November 1; mixed overlapping timed, all-day, 2–14-day bars. One reserved earliest bar spans October/November and week rows. +N more is a non-interactive span, so expansion/collapse is unavailable. List editing is unavailable by component contract.\n\n";
out +=
  "Machine: " +
  JSON.stringify(browser.machine) +
  ". Headless Chromium, no throttle except separately labelled 4x CDP case. Fresh page each repetition; 5 repetitions per size/density (plus 4x run at 1,000), except dense 10k pointer gestures: one full over-budget attempt, further pointer repetitions omitted. Batches span shared-lock cooldowns and an overnight user pause; same host, production build and Chromium binary. Layout: 5 warmups, 30 measured calls, no DOM. Measurements use the shared lock and owner-file protocol to exclude other benchmark runs; background app activity is uncontrolled. Earlier smoke tests discarded; interrupted smoke runs released only this worker's lock.\n\n";
out +=
  "Mount: view mount start after deterministic data generation, through two rAF callbacks after event DOM exists (paint opportunity approximation, not compositor presentation timestamp). Input latency: DOM capture timestamp to second rAF; includes one paint opportunity and has a ~16–33ms floor. End-to-end automation durations retained separately in raw ms; include protocol/actionability/gesture pacing. Heap: CDP usedSize after explicit garbage collection, target V8 heap including the harness/data/framework, excluding native/DOM memory; not retained component size. DOM counts include entire page. Continuous rAF frame intervals include deliberately paced inputs; strict >16.7ms threshold is sensitive to display jitter. CPU profiles collected separately from timing runs with 10 pointer moves on the same per-move path; timing gestures use 30 moves. Normal-rate pages explicitly set CDP rate=1 in the final resumed batch.\n\n";
for (const density of [0.2, 0.7])
  for (const view of ["month", "week", "list"]) {
    out +=
      "## Core " +
      view +
      ", visible-start " +
      density * 100 +
      "%\n\n| Events | Visible unique events | Placements | Hidden day occurrences | Median ms | p95 ms | Min–max ms |\n|---:|---:|---:|---:|---:|---:|---:|\n";
    for (const r of core.filter((r) => r.density === density && r.view === view))
      out +=
        "| " +
        r.n +
        " | " +
        r.visibleEventCount +
        " | " +
        r.placementCount +
        " | " +
        r.hiddenDayOccurrences +
        " | " +
        fmt(r.median) +
        " | " +
        fmt(r.p95) +
        " | " +
        fmt(r.min) +
        "–" +
        fmt(r.max) +
        " |\n";
    out += "\n";
  }
out += "## Scaling evidence\n\n";
for (const density of [0.2, 0.7]) {
  const rows = core
    .filter((x) => x.view === "month" && x.density === density)
    .sort((a, b) => a.n - b.n);
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1],
      b = rows[i];
    out +=
      "Visible-start " +
      density * 100 +
      "%: " +
      a.n +
      "→" +
      b.n +
      " events (" +
      fmt(b.n / a.n) +
      "x), median " +
      fmt(a.median) +
      "→" +
      fmt(b.median) +
      "ms (" +
      fmt(b.median / a.median) +
      "x), effective exponent " +
      fmt(Math.log(b.median / a.median) / Math.log(b.n / a.n)) +
      ".\n";
  }
  out += "\n";
}
out +=
  "The observed curve is broadly linear with a growing superlinear component; dense month 10,000→50,000 is about 8x time for 5x events (effective exponent ~1.3). This is not evidence of a pure quadratic fit over the tested range; the lane search has a quadratic worst-case mechanism.\n\n";
const mountRows = [...browser.cases, ...mounts];
for (const density of [0.2, 0.7])
  for (const view of ["month", "week", "list"]) {
    out +=
      "## Browser mount " +
      view +
      ", visible-start " +
      density * 100 +
      "%\n\n| Events | Median ms | p95 ms | Min–max ms | DOM nodes median | Heap MiB median |\n|---:|---:|---:|---:|---:|---:|\n";
    for (const n of [100, 1000, 10000]) {
      const rows = mountRows.filter(
        (r) => r.n === n && r.density === density && r.view === view && r.throttle === 1,
      );
      const s = stats(rows.map((r) => r.mountMs));
      out +=
        "| " +
        n +
        " | " +
        fmt(s?.median) +
        " | " +
        fmt(s?.p95) +
        " | " +
        fmt(s?.min) +
        "–" +
        fmt(s?.max) +
        " | " +
        fmt(stats(rows.map((r) => r.nodes))?.median) +
        " | " +
        fmt(stats(rows.map((r) => r.heap / 1048576))?.median) +
        " |\n";
    }
    out += "\n";
  }
for (const density of [0.2, 0.7]) {
  const cases = browser.cases.filter((c) => c.density === density && c.throttle === 1);
  const names = [...new Set(cases.flatMap((c) => c.interactions.map((i) => i.name)))];
  for (const name of names) {
    out +=
      "## " +
      name +
      ", visible-start " +
      density * 100 +
      "%\n\n| Events | Input→paint median ms | p95 ms | Per-page median range ms | Long tasks >50ms (all pages) | Gesture total median ms |\n|---:|---:|---:|---:|---:|---:|\n";
    for (const n of [100, 1000, 10000]) {
      const ops = cases
        .filter((c) => c.n === n)
        .flatMap((c) => c.interactions.filter((i) => i.name === name));
      const samples = ops.flatMap((i) =>
        (i.inputs || [])
          .filter(
            (x) =>
              x.type ===
              (name.includes("scroll")
                ? "wheel"
                : name.startsWith("drag") || name === "resize"
                  ? "pointermove"
                  : name === "keyboard-move"
                    ? "keydown"
                    : "click"),
          )
          .map((x) => x.ms),
      );
      const s = stats(samples);
      const per = stats(ops.map((i) => stats((i.inputs || []).map((x) => x.ms))?.median));
      out +=
        "| " +
        n +
        " | " +
        fmt(s?.median) +
        " | " +
        fmt(s?.p95) +
        " | " +
        fmt(per?.min) +
        "–" +
        fmt(per?.max) +
        " | " +
        (ops.every((o) => o.status === "over-budget")
          ? "—"
          : ops.reduce((a, o) => a + o.longTasks.length, 0)) +
        " | " +
        fmt(stats(ops.map((o) => o.ms))?.median) +
        " |\n";
    }
    out += "\n";
    if (name.startsWith("drag") || name === "resize" || name.includes("scroll")) {
      out +=
        "| Events | Frame median ms | p95 ms | Worst ms | Frames >16.7ms | Accepted proposals / attempts |\n|---:|---:|---:|---:|---:|---:|\n";
      for (const n of [100, 1000, 10000]) {
        const ops = cases
          .filter((c) => c.n === n)
          .flatMap((c) => c.interactions.filter((i) => i.name === name));
        const frames = ops.flatMap((o) => o.frames);
        const s = stats(frames);
        out +=
          "| " +
          n +
          " | " +
          fmt(s?.median) +
          " | " +
          fmt(s?.p95) +
          " | " +
          fmt(s?.max) +
          " | " +
          fmt((frames.filter((x) => x > 16.700001).length / frames.length) * 100) +
          "% | " +
          (ops.every((o) => o.status === "over-budget")
            ? "omitted (budget)"
            : ops.reduce((a, o) => a + o.proposals, 0) +
              " / " +
              ops.filter((o) => o.status !== "over-budget").length) +
          " |\n";
      }
      out += "\n";
    }
  }
}
out += "## 4x CPU, 1,000 events, 70% visible-start\n\n";
for (const c of browser.cases.filter((c) => c.throttle === 4)) {
  out +=
    "Mount " +
    fmt(c.mountMs) +
    "ms, heap " +
    fmt(c.heap / 1048576) +
    " MiB.\n\n| Interaction | Median input ms | p95 input ms | Long tasks | Frame p95 ms |\n|---|---:|---:|---:|---:|\n";
  for (const op of c.interactions)
    out +=
      "| " +
      op.name +
      " | " +
      fmt(op.inputToPaint?.median) +
      " | " +
      fmt(op.inputToPaint?.p95) +
      " | " +
      op.longTasks.length +
      " | " +
      fmt(op.frameStats?.p95) +
      " |\n";
}
out +=
  "\n## Dense 10k over-budget pointer attempt (one fresh page)\n\n| Gesture | Total ms | Move median ms | Move p95 ms | Frame median ms | Frame p95 ms | Worst frame ms | Frames >16.7ms | Long tasks >50ms | Proposals |\n|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|\n";
for (const c of browser.failureCases || [])
  for (const o of c.interactions.filter((o) => o.name.startsWith("drag") || o.name === "resize")) {
    const s = stats((o.inputs || []).filter((x) => x.type === "pointermove").map((x) => x.ms));
    const f = stats(o.frames || []);
    out +=
      "| " +
      o.name +
      " | " +
      fmt(o.ms) +
      " | " +
      fmt(s?.median) +
      " | " +
      fmt(s?.p95) +
      " | " +
      fmt(f?.median) +
      " | " +
      fmt(f?.p95) +
      " | " +
      fmt(f?.max) +
      " | " +
      fmt((100 * o.frames.filter((x) => x > 16.700001).length) / o.frames.length) +
      "% | " +
      o.longTasks.length +
      " | " +
      o.proposals +
      " |\n";
  }
out +=
  "\nDense 10k rows marked — in the regular pointer tables were omitted after this budget failure; proposal entries marked omitted mean no repeat gesture was attempted.\n";
out += "\n## CPU profiles\n\n";
for (const p of browser.profiles) {
  out +=
    "Case " +
    p.n +
    ", density " +
    p.density +
    "; " +
    (p.path || p.error) +
    ".\n\n| Function | Self ms | Sampled time | Source |\n|---|---:|---:|---|\n";
  for (const f of (p.mappedTop || []).slice(0, 15))
    out +=
      "| " +
      f.function +
      " | " +
      fmt(f.selfMs) +
      " | " +
      fmt((100 * f.selfMs) / p.totalSampleMs) +
      "% | " +
      (f.source ? f.source + ":" + f.line : "native / browser runtime") +
      " |\n";
  out += "\n";
}
out +=
  "## Response and smoothness thresholds\n\nThe first tested size with sustained >100ms responses is 10,000 inputs: sparse month mount is about 191ms and sparse pointer moves about 435ms median; dense pointer moves are about 2,200ms. At 1,000 inputs / 70% visible starts, move median is about 49ms but frame p95 reaches 33.4ms (first material loss of smoothness). At 100 inputs, frame p95 stays about 16.7ms; strict >16.7ms counts include timestamp quantization around the display boundary, so tiny 16.8ms intervals are not evidence of a large stall. Under 4x CPU, even 1,000 dense inputs exceed 100ms: mount 213ms and gesture move medians about 227–249ms.\n\n";
out += "## Findings and proposed fixes (not implemented)\n\n";
out +=
  "1. **Generic timeline lane packing dominates the dense drag.** packages/calendar-core/src/timeline.ts:312 searches every occupied lane using Temporal.Instant.compare (:314); this is quadratic in heavy overlap. It consumes 24,858ms / 37,672ms sampled self time (66.0%) in the dense profile, versus 1,208ms / 6,493ms (18.6%) in sparse. day-grid-editing.ts:18 builds a full resource timeline, which calls placeInLanes at timeline.ts:499. There is also an extra generic preview: packages/calendar-effect/src/day-grid.ts:303 calls editorViewOf; editor.ts:311 calls previewLayout, and packages/calendar-core/src/editing.ts:582 packs the row again. DayGrid only reads editor.message at day-grid.ts:676 and draws its own preview. Split status-text generation from generic timeline preview geometry; provide editing with normalized events/resources without unnecessary board row packing. If generic lanes remain necessary, use heap-based interval partitioning. Estimated dense pointer gain: 2–3x if this hotspot is largely removed; eliminating 66% of sampled time has a ~2.94x Amdahl ceiling for this hotspot alone. No fix measured.\n";
out +=
  "2. **Every pointer fact repeats full decoding and layouts.** packages/calendar-effect/src/day-grid.ts:189 rebuilds context; contextOf at :122 calls dayGrid then dayGridTimeline. Render repeats context at :302, base layout at :314 and preview layout at :307: four complete day-grid layouts, six timeline decodes, plus the generic preview above, on a normal preview move. day-grid-pointer.ts:132 emits even when the effective day is unchanged; day-grid.ts:209 still sets the model. Cache base layout and normalized editing context by events identity/anchor/view/zone, share update/view context, derive a one-event preview and deduplicate identical day deltas. Expected 3–5x CPU reduction from call multiplicity; same-day pointer bursts can avoid nearly all repeated work. This overlaps fix 1, so gains must not be multiplied.\n";
out +=
  "3. **Offscreen inputs are repeatedly parsed and converted.** packages/calendar-core/src/day-grid.ts:69 and day-grid-editing.ts:18 decode every input; day-grid.ts:83 converts endpoints before range exclusion. Datetime schema filter (schema.ts:47), intervalIssues (:108), and instantOf (:15) total about 1,262ms / 6,493ms (19.4%) sparse sampled self time; day-grid event projection adds 603ms (9.3%). Normalize and validate once at the input boundary, preserving validation of offscreen events, then index visible intervals for per-view projection. Expected ~5x less per-event projection work at 20% visibility and roughly 1.2–1.5x standalone sparse response gain from the sampled cost share; caching also overlaps fix 2. No fix measured.\n\n";
out +=
  "The standalone Node dayGrid microbenchmark passes an empty resource list internally, so it does not pay the generic resource-row packing above. Its own occupied-lane search at day-grid.ts:111 also has a quadratic worst case, but was only about 2.2% of dense browser sampled self time. Optimizing only that loop would miss the dominant user-visible cost.\n\n";
out +=
  "## Failures and limits\n\nVerification: both production builds and node --check passed. Final IDE inspections passed for the main driver, report, and resume wrapper; remaining weak warnings are JavaScript inference of Effect UI APIs, deliberate source imports, and the Vite Temporal alias. No existing files were changed.\n\nDense 10k pointer budget failure: the original 30-move drag-day, cross-row drag and resize took 72,671ms, 75,556ms and 74,315ms respectively, each producing one accepted proposal. They exceed the requested 60-second budget; five fresh pages still measure navigation, view switches, keyboard move and scrolling, while further dense-pointer repetitions are omitted. Their raw samples are retained in failureCases, separately from successful page timing repetitions. The batch watchdog interrupted the following keyboard reload; that partial page is excluded.\n\nBrowser 50,000 not attempted in final suite: optional size omitted to keep shared lock windows bounded; core 50,000 is measured. Scroll tests use real wheel input; content may fit the viewport at small sizes, and month normally fits. These input cases can be no-ops; scroll offset was not asserted. Mount uses a paint opportunity approximation; actual compositor presentation requires tracing. CPU 4x is one run as requested. p95 from five fresh-page repeats is a descriptive maximum-like statistic; raw per-input timings also supplied.\n\n";
for (const c of browser.cases.filter((c) => c.errors.length))
  out +=
    "- " +
    JSON.stringify({ n: c.n, density: c.density, repeat: c.repeat, errors: c.errors }) +
    "\n";
for (const m of mounts.filter((m) => m.error)) out += "- " + JSON.stringify(m) + "\n";
out +=
  "\n## Rerun\n\nFrom vendor/omnisuite/apps/calendar-example:\n\n\u0060\u0060\u0060sh\ncd /Users/quang/learning/omnisuite/omnisuite/vendor/omnisuite/apps/calendar-example\npnpm exec vp build --config bench/day-grid/vite.config.mjs\npnpm exec vp build --config bench/day-grid/vite.config.mjs --mode core\nnode bench/day-grid/run.mjs --with-mounts\nnode bench/day-grid/report.mjs\n\u0060\u0060\u0060\n\nFor interrupted runs: node bench/day-grid/run.mjs --browser-only --resume --with-mounts (mounts.mjs is a shortcut). Final driver honors the coordinator\'s five-minute cooldown after every release and retries a busy lock every 20 seconds; completed fresh pages are preserved, interrupted samples are excluded and saved separately. Scripts acquire /tmp/bench/lock atomically and create owner-day-grid; never remove another owner's lock. Outputs: /tmp/bench/day-grid-results.json, day-grid-report.md, raw core/browser/mount files, production bundles and .cpuprofile files. Added files only: data.mjs, index.html, page.mjs, vite.config.mjs, core.mjs, run.mjs, mounts.mjs, report.mjs under apps/calendar-example/bench/day-grid/.\n";
await writeFile(dir + "/day-grid-report.md", out);
console.log("Wrote", dir + "/day-grid-report.md");
