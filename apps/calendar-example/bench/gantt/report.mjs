import { readFile, writeFile, readdir } from "node:fs/promises";
const out = "/tmp/bench";
const r = JSON.parse(await readFile(out + "/gantt-results.json", "utf8"));
r.core = JSON.parse(await readFile(out + "/gantt-core.json", "utf8"));
try {
  const prior = JSON.parse(await readFile(out + "/gantt-core-unreliable.json", "utf8"));
  r.coreRepeatComparison = r.core.map((c) => {
    const old = prior.find((p) => p.events === c.events && p.rows === c.rows);
    return {
      events: c.events,
      rows: c.rows,
      previousMedian: old?.decode.median,
      repeatedMedian: c.decode.median,
      changePercent: old ? (c.decode.median / old.decode.median - 1) * 100 : null,
    };
  });
} catch {}
const q = (a, p = 0.5) => {
  const s = a.filter(Number.isFinite).sort((a, b) => a - b);
  return s.length ? s[Math.max(0, Math.min(s.length - 1, Math.ceil(s.length * p) - 1))] : NaN;
};
const f = (n) => (Number.isFinite(n) ? n.toFixed(2) : "—");
const med = (a) => q(a);
const spread = (a) => f(q(a, 0)) + "–" + f(q(a, 1));
const lines = [
  "# Gantt benchmark",
  "Measured production GanttBoard / FrontDesk; snap PT15M, endless true, stackCollapsed true.",
  "Seed 78123; 20/200/2000 total tree rows, groups each with nine child resources. Events span 28 days around a seven-day visible range, overlapping stays of 2–72 hours. e0 is a stable editable target.",
  "Stock mountBoard and FrontDesk are reused. An immediate WindowQueries-compatible in-memory store retains all events and accepts proposals. No network delay; backend query cost is excluded. Editing permits overlaps to ensure accepted moves; the example’s optional hostel overlap rule is not benchmarked.",
  "Node: five warmups plus 30 measured decodeTimelineResult calls, consumed placement counts; separate 30-run stackedPlacements(g0). Core measures one seven-day window with minEventSpan=0. The browser uses Gantt card minimum width and endless auto-extension, often drawing a 21-day range even before manual scrolling. These different workloads must not be subtracted to estimate DOM cost.",
  "Browser: five fresh pages per event/row pair, headless Chromium 1280×900, production build unminified with source maps. Each page runs the same ordered sequence; navigation cache states differ.",
  "Input latency is captured browser input timestamp through double requestAnimationFrame, a painted-frame proxy, not compositor presentation time or direct confirmation that a particular mutation has been presented. Click/keydown/scroll events selected for their matching operations.",
  "Continuous rAF frames include the whole interaction. Pointer move holds 310ms before 30 trusted moves paced at 16ms; resize starts immediately. Scroll uses 30 trusted wheel inputs. Gesture elapsed and input response differ.",
  "Strict >16.7ms includes 60Hz timestamp quantization (16.8ms); >25ms is also reported. CDP heap is sampled after mount, without forced GC.",
  "Measurements use atomic /tmp/bench/lock plus owner-gantt marker. Profiles are separate runs excluded from timings. Shared workstation load is recorded; no source fixes were made.",
  "## Pure layout",
];
const dense = r.cases.find((c) => c.rows === 20 && c.events === 10000);
const sparse = r.cases.find((c) => c.rows === 2000 && c.events === 10000);
lines.splice(
  2,
  0,
  "Dense rows dominate: 10000 events / 20 rows mount median " +
    f(med(dense.runs.map((x) => x.mount.ms))) +
    "ms, collapse response " +
    f(med(dense.runs.map((x) => x.operations.find((o) => o.name === "collapse").input.median))) +
    "ms. At 2000 rows the same event count mounts in " +
    f(med(sparse.runs.map((x) => x.mount.ms))) +
    "ms. Main matrix: 45 fresh-page runs; detailed medians, p95s and spreads follow.",
  JSON.stringify(r.machine),
);
for (let i = lines.length - 1; i >= 0; i--) lines.splice(i + 1, 0, "");
for (const rows of [20, 200, 2000]) {
  lines.push(
    "### " + rows + " tree rows",
    "",
    "| Events | Decode median ms | Decode p95 ms | range ms | Visible placements | Stack median ms | Stack p95 ms | stack lanes |",
    "|---:|---:|---:|---|---:|---:|---:|---:|",
  );
  for (const c of r.core.filter((c) => c.rows === rows))
    lines.push(
      "| " +
        [
          c.events,
          f(c.decode.median),
          f(c.decode.p95),
          f(c.decode.min) + "–" + f(c.decode.max),
          c.placements,
          f(c.stack.median),
          f(c.stack.p95),
          c.lanes,
        ].join(" | ") +
        " |",
    );
}
lines.push("", "## Browser mount", "");
for (const rows of [20, 200, 2000]) {
  lines.push(
    "### " + rows + " tree rows",
    "",
    "| Events | Runs | median ms | p95 ms | range ms | DOM nodes median | Rendered events median | JS heap MiB median |",
    "|---:|---:|---:|---:|---|---:|---:|---:|",
  );
  for (const c of r.cases.filter((c) => c.rows === rows)) {
    const runs = c.runs.filter((x) => x.mount);
    lines.push(
      "| " +
        [
          c.events,
          runs.length,
          f(med(runs.map((x) => x.mount.ms))),
          f(
            q(
              runs.map((x) => x.mount.ms),
              0.95,
            ),
          ),
          spread(runs.map((x) => x.mount.ms)),
          med(runs.map((x) => x.mount.nodes)),
          med(runs.map((x) => x.mount.renderedEvents)),
          f(med(runs.map((x) => x.mount.cdpHeap)) / 1048576),
        ].join(" | ") +
        " |",
    );
  }
}
lines.push("", "## Interaction input to frame", "");
const opNames = [
  ...new Set(r.cases.flatMap((c) => c.runs.flatMap((x) => x.operations?.map((o) => o.name) || []))),
];
for (const rows of [20, 200, 2000])
  for (const name of opNames) {
    lines.push(
      "### " + name + ", " + rows + " tree rows",
      "",
      "| Events | median ms | p95 ms | run median spread ms | Long tasks median / max | Frame median / p95 / worst ms | Frames >16.7ms | Frames >25ms |",
      "|---:|---:|---:|---|---|---|---:|---:|",
    );
    for (const c of r.cases.filter((c) => c.rows === rows)) {
      const ops = c.runs.flatMap((x) => x.operations?.filter((o) => o.name === name) || []);
      const frames = ops.flatMap((o) => o.frames.map((f) => f.ms));
      lines.push(
        "| " +
          [
            c.events,
            f(med(ops.map((o) => o.input?.median))),
            f(
              q(
                ops.flatMap((o) =>
                  o.inputs
                    .filter((x) =>
                      name === "keyboardMove"
                        ? x.type === "keydown"
                        : ["collapse", "expand", "next", "previous", "today", "scaleWeek"].includes(
                              name,
                            )
                          ? x.type === "click"
                          : ["verticalScroll", "horizontalScrollExtend"].includes(name)
                            ? x.type === "scroll"
                            : x.type.startsWith("pointer"),
                    )
                    .map((x) => x.ms),
                ),
                0.95,
              ),
            ),
            spread(ops.map((o) => o.input?.median)),
            f(med(ops.map((o) => o.longTasks.length))) +
              " / " +
              f(
                q(
                  ops.map((o) => o.longTasks.length),
                  1,
                ),
              ),
            f(med(frames)) + " / " + f(q(frames, 0.95)) + " / " + f(q(frames, 1)),
            f((frames.filter((x) => x > 16.7).length / frames.length) * 100) + "%",
            f((frames.filter((x) => x > 25).length / frames.length) * 100) + "%",
          ].join(" | ") +
          " |",
      );
    }
  }
lines.push("", "## Validation and failures", "");
lines.push(
  "Initial core lock disappeared during its run; the coordinator required ownership markers and a repeat. Final core numbers use only the repeated owner-marked run; earlier raw numbers are retained separately. Comparison: " +
    JSON.stringify(r.coreRepeatComparison || []) +
    ". Browser matrix was split at a 14-minute watchdog boundary after all 45 samples were saved; the interrupted unrecorded throttle/profile work was rerun in another owner-marked segment.",
);
const failures = r.cases.flatMap((c) =>
  c.runs.flatMap((x, i) => [
    ...(x.error ? [{ events: c.events, rows: c.rows, run: i, error: x.error }] : []),
    ...(x.errors || []).map((error) => ({ events: c.events, rows: c.rows, run: i, error })),
    ...(x.operations
      ?.filter(
        (o) =>
          o.error ||
          (["pointerMove", "resize", "keyboardMove"].includes(o.name) && o.proposalDelta !== 1),
      )
      .map((o) => ({
        events: c.events,
        rows: c.rows,
        run: i,
        name: o.name,
        error: o.error,
        proposalDelta: o.proposalDelta,
      })) || []),
  ]),
);
lines.push("Failures: " + JSON.stringify(failures) + ".");
const ext = r.cases.flatMap((c) =>
  c.runs.flatMap(
    (x) =>
      x.operations
        ?.filter((o) => o.name === "horizontalScrollExtend")
        .map((o) => ({ events: c.events, rows: c.rows, before: o.before.width, after: o.width })) ||
      [],
  ),
);
lines.push(
  "",
  "Horizontal extension: " +
    ext.filter((x) => x.after > x.before).length +
    "/" +
    ext.length +
    " runs increased viewport scrollWidth. Collapsed group cards observed in separate validation: " +
    JSON.stringify(r.validation || []) +
    ".",
);
lines.push(
  "",
  "## CPU throttle 4×",
  "",
  "1000 events, 200 tree rows, one fresh page. Mount " + f(r.throttled?.mount) + "ms.",
  "",
  "| Interaction | median ms | p95 ms | Frame p95 / worst ms | long tasks |",
  "|---|---:|---:|---|---:|",
);
for (const o of r.throttled?.operations || [])
  lines.push(
    "| " +
      [
        o.name,
        f(o.input?.median),
        f(o.input?.p95),
        f(o.frame?.p95) + " / " + f(o.frame?.max),
        o.longTasks.length,
      ].join(" | ") +
      " |",
  );
const assets = await readdir(out + "/gantt-dist/assets");
const maps = new Map();
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function mapping(map) {
  let src = 0,
    line = 0,
    col = 0;
  return map.mappings.split(";").map((row) => {
    let generated = 0;
    return row
      .split(",")
      .filter(Boolean)
      .map((segment) => {
        let n = 0,
          shift = 0,
          values = [];
        for (const ch of segment) {
          const d = alphabet.indexOf(ch);
          n |= (d & 31) << shift;
          if (d & 32) shift += 5;
          else {
            values.push(n & 1 ? -(n >> 1) : n >> 1);
            n = 0;
            shift = 0;
          }
        }
        generated += values[0];
        if (values.length >= 4) {
          src += values[1];
          line += values[2];
          col += values[3];
          return { generated, src, line, col };
        }
        return { generated };
      });
  });
}
for (const file of assets.filter((f) => f.endsWith(".js.map"))) {
  const map = JSON.parse(await readFile(out + "/gantt-dist/assets/" + file, "utf8"));
  maps.set(file.slice(0, -4), { map, decoded: mapping(map) });
}
lines.push(
  "",
  "## CPU profiles",
  "",
  "Profiles cover separate targeted operations, selected by the largest input p95 for two distinct interaction types. Self time uses sampled CDP timeDeltas; idle and GC are retained.",
);
r.profileSummaries = [];
for (const c of r.profiles || []) {
  const profile = JSON.parse(await readFile(c.path, "utf8"));
  const times = new Map();
  profile.samples.forEach((id, i) =>
    times.set(id, (times.get(id) || 0) + (profile.timeDeltas[i] || 0)),
  );
  const top = [
    ...profile.nodes
      .map((n) => {
        const frame = n.callFrame;
        let source = frame.url ? frame.url + ":" + (frame.lineNumber + 1) : "(native/VM)";
        const m = maps.get(frame.url.split("/").at(-1));
        if (m) {
          const segments = m.decoded[frame.lineNumber] || [];
          const hit = segments
            .filter((s) => s.generated <= frame.columnNumber && s.src !== undefined)
            .at(-1);
          if (hit) source = m.map.sources[hit.src] + ":" + (hit.line + 1);
        }
        return {
          function: frame.functionName || "(anonymous)",
          selfMs: (times.get(n.id) || 0) / 1000,
          source,
        };
      })
      .reduce((m, t) => {
        const key = t.function + "|" + t.source;
        const old = m.get(key);
        if (old) old.selfMs += t.selfMs;
        else m.set(key, t);
        return m;
      }, new Map())
      .values(),
  ]
    .sort((a, b) => b.selfMs - a.selfMs)
    .slice(0, 20);
  r.profileSummaries.push({ ...c, top });
  lines.push(
    "",
    "### " + c.events + " events / " + c.rows + " rows; " + c.name,
    "",
    "Profile: " + c.path,
    "",
    "| Function | Self ms | Source |",
    "|---|---:|---|",
    ...top.map(
      (t) => "| " + t.function.replaceAll("|", "/") + " | " + f(t.selfMs) + " | " + t.source + " |",
    ),
  );
}
lines.push(
  "",
  "## Today after a real window jump",
  "",
  "The main ordered sweep's Today starts after Previous; this supplement starts by navigating to Next, then times Today on five fresh pages per configuration.",
  "",
  "| Events | Rows | median ms | p95 ms | range ms | Long tasks median / max | Frame p95 / worst ms |",
  "|---:|---:|---:|---:|---|---|---|",
);
for (const c of r.cases) {
  const vs = (r.validation || []).filter((v) => v.events === c.events && v.rows === c.rows);
  const latency = vs.flatMap((v) => v.today.latencies);
  const frames = vs.flatMap((v) => v.today.frames.map((f) => f.ms));
  lines.push(
    "| " +
      [
        c.events,
        c.rows,
        f(med(latency)),
        f(q(latency, 0.95)),
        spread(latency),
        f(med(vs.map((v) => v.today.longTasks.length))) +
          " / " +
          f(
            q(
              vs.map((v) => v.today.longTasks.length),
              1,
            ),
          ),
        f(q(frames, 0.95)) + " / " + f(q(frames, 1)),
      ].join(" | ") +
      " |",
  );
}

lines.push(
  "",
  "## Scaling and thresholds",
  "",
  "| Tree rows | First mount >100ms | First interaction median >100ms |",
  "|---:|---:|---:|",
);
for (const rows of [20, 200, 2000]) {
  const cases = r.cases.filter((c) => c.rows === rows).sort((a, b) => a.events - b.events);
  const mount = cases.find((c) => med(c.runs.filter((x) => x.mount).map((x) => x.mount.ms)) > 100);
  const response = cases.find((c) =>
    opNames.some(
      (name) =>
        med(
          c.runs.flatMap(
            (x) => x.operations?.filter((o) => o.name === name).map((o) => o.input?.median) || [],
          ),
        ) > 100,
    ),
  );
  lines.push(
    "| " +
      rows +
      " | " +
      (mount?.events || "not reached") +
      " | " +
      (response?.events || "not reached through 10000") +
      " |",
  );
  const small = r.core.find((c) => c.rows === rows && c.events === 10000),
    large = r.core.find((c) => c.rows === rows && c.events === 50000);
  lines.push("");
  lines.push(
    rows +
      " rows: 10000→50000 events (5×) changes decode median by " +
      f(large.decode.median / small.decode.median) +
      "× and collapsed-stack median by " +
      f(large.stack.median / small.stack.median) +
      "×.",
  );
}
lines.push(
  "",
  "Decode validates/parses every event, sorts per-resource placements and scans lane endings. It is broadly linear or n log n while lane counts stay bounded; dense overlaps introduce O(kL), worst-case quadratic lane assignment. Stacking also sorts and reassigns lanes. Source: calendar-core/src/timeline.ts:168, 304–316, 337–357, 473–503. Four sizes support a scaling description, not proof of an asymptotic law.",
  "",
  "Strict frames >16.7ms occur even at 100 events because a normal 60Hz interval can quantize to 16.8ms. The frame tables also give >25ms shares to distinguish this from missed frames. Dense 1000-event/20-row dragging already reaches ~33ms p95; 10000/20 reaches hundreds of milliseconds. Endless extension can cause isolated scroll stalls even when most wheel frames are fast.",
  "",
  "## Causes and proposed fixes",
  "",
  "1. Repeated locale formatting while rebuilding cards: apps/calendar-example/src/board.ts:18–35 and src/front-desk.ts:223–226, invoked by packages/calendar-effect/src/gantt.ts:435–440. Memoize event labels/details by event identity and zone, or reuse Intl formatters. Expected gain: remove repeated formatting for unchanged cards; the profile's formatter/GC share bounds the possible overall saving. No measured optimization claim.",
  "",
  "2. Virtualization operates on whole rows: packages/calendar-effect/src/viewport.ts:41–43, 78 and gantt.ts:499–513, 820–836. The initial 30 rows and eight-row overscan can contain thousands of offscreen event cards when each row has hundreds of lanes. Bound initial/overscan work by pixels and virtualize lanes/cards within tall rows; preserve focus and active gesture pins. Expected gain: card work proportional to viewport occupancy instead of all events in these tall rows; observed first-paint counts at 10000 events are 4035 cards/43966 DOM nodes for 20 rows versus 73 cards/1059 nodes for 2000 rows. That is roughly 55× fewer cards, an opportunity estimate, not a measured fix speedup.",
);
lines.push(
  "",
  "3. Quadratic neighbor lookup: packages/calendar-effect/src/gantt.ts:391–400 scans every placement in nextAfter, called by titlesBeside at 409 and card rendering at 512. Precompute the next placement per lane in one reverse pass. Expected gain: neighbor work drops from about 2k² checks to O(k), roughly k-fold fewer comparisons for a k-card row. Overall wall-time gain depends on its sampled CPU share; Intl/card construction may still dominate.",
);
lines.push(
  "",
  "Pure layout additionally uses a linear laneEnds.findIndex per placement (calendar-core/src/timeline.ts:312); a heap/index of available lane endings would address dense-overlap scaling. Cache hits already prevent decoding on every pointer message (calendar-effect/src/resource-timeline.ts:259–288); a per-message full-decode claim would be wrong.",
);
lines.push(
  "",
  "## Rerun and verification",
  "",
  "Run from vendor/omnisuite/apps/calendar-example:",
  "",
  "~~~sh",
  "pnpm exec vp build --config bench/gantt/vite.config.mjs",
  "node bench/gantt/run.mjs --build-core",
  "node bench/gantt/core-run.mjs",
  "node bench/gantt/run.mjs",
  "# If its lock budget ends, continue saved cases:",
  "node bench/gantt/run.mjs --resume",
  "node bench/gantt/validate.mjs",
  "node bench/gantt/report.mjs",
  "~~~",
  "",
  "Added only apps/calendar-example/bench/gantt/{data.mjs,index.html,page.mjs,vite.config.mjs,core.mjs,core-run.mjs,run.mjs,report.mjs,validate.mjs,README.md}. Browser 50000 was omitted because the dense 10000-event sweep already takes around 90s per fresh page. No source fixes, new dependencies, commits, or existing-file edits.",
);

await writeFile(out + "/gantt-report.md", lines.join("\n") + "\n");
await writeFile(out + "/gantt-results.json", JSON.stringify(r, null, 2));
console.log("Wrote report", failures.length, "failures");
