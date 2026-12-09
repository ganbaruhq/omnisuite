# UI SDK vs Effect UI in React — Ubuntu benchmark (4× simulated CPU throttling)

Measured results for the committed production harness on `izone-ubuntu-01`. Values below are median (minimum–maximum); lower latency is better. Update statistics summarize each trial’s median, rather than pooling all individual interactions.

## Environment and method

| Setting                  | Value                                                          |
| ------------------------ | -------------------------------------------------------------- |
| Host                     | izone-ubuntu-01                                                |
| OS                       | linux 7.0.0-44-generic                                         |
| CPU                      | 12th Gen Intel(R) Core(TM) i5-12400; 12 logical CPUs           |
| RAM                      | 30.59 GiB                                                      |
| Linux CPU policy         | intel_pstate / powersave; turbo enabled; unchanged             |
| Browser                  | Chromium 156.0.8078.4, headless                                |
| Node                     | v26.14.0                                                       |
| Harness revision         | 6921152e51d0d77a5ceed90a130500482e015faa                       |
| Effect UI preview commit | dec1ca9f98b9ab7687cd962bf70e488607239fa3                       |
| Form sizes               | 50, 500 rows                                                   |
| Trials / actions         | 7 alternating trials per stack/case; 10 actions per kind/trial |
| Lifecycle / memory       | 3 measured remounts; 10 GC cycles per trial                    |
| Browser setup            | 1280×900; reduced motion requested; cold browser cache         |
| CPU throttle             | 4×                                                             |
| React tuning             | Memoized rows, stable callbacks                                |
| Load before / after      | 0.49/0.48/0.36 → 0.92/0.81/0.57                                |

| Package        | Version       |
| -------------- | ------------- |
| react          | 19.3.1        |
| react-dom      | 19.3.1        |
| effect         | 4.1.6         |
| @effect/ui     | 0.0.0         |
| @effect/ui-kit | 0.0.0         |
| @ui-sdk/react  | 0.1.0-beta.24 |
| @ui-sdk/core   | 0.1.0-beta.24 |
| vite-plus      | 1.7.0         |
| playwright     | 1.64.1        |

One discarded warmup per stack and case; seven measured trials alternate stack order. React uses memoized rows and stable callbacks so editing one field does not rerender unchanged controls; bulk updates still change every row. Each form has 50 or 500 input/checkbox pairs. Each trial performs ten real key presses, ten checkbox clicks and ten bulk-update clicks; overlays perform ten open/close or selection cycles. Model outputs and every control state are checked. Lifecycle/GC work is verified; keyboard/focus outcomes are recorded separately with diagnostics. CPU profiles were collected separately in the unthrottled run; see UBUNTU-01.md.

## Interaction latency

All latency values are milliseconds. DOM time starts at the captured input event for typing, or pointer-down for clicks, and ends at the observed model/DOM commit. The two-frame proxy includes correctness checks and two animation frames; it is not pixel-presentation latency.

### 50-row controlled form

| Interaction             | UI SDK DOM ms       | Effect DOM ms    | DOM verdict                      | UI SDK two-frame ms | Effect two-frame ms |
| ----------------------- | ------------------- | ---------------- | -------------------------------- | ------------------- | ------------------- |
| Single-character typing | 2.60 (2.30–2.75)    | 4.35 (4.15–4.70) | UI SDK: 40.23% less time         | 25.25 (24.80–25.45) | 25.50 (24.85–26.35) |
| Single checkbox toggle  | 3.45 (3.25–3.60)    | 3.75 (3.65–3.90) | Gap below 20% decision threshold | 28.65 (28.40–28.80) | 28.90 (28.40–29.40) |
| Update all controls     | 25.00 (24.50–26.95) | 4.80 (4.50–5.10) | Effect: 80.80% less time         | 36.20 (35.05–38.15) | 29.10 (28.35–29.35) |

### 500-row controlled form

| Interaction             | UI SDK DOM ms          | Effect DOM ms       | DOM verdict              | UI SDK two-frame ms    | Effect two-frame ms    |
| ----------------------- | ---------------------- | ------------------- | ------------------------ | ---------------------- | ---------------------- |
| Single-character typing | 3.35 (2.95–3.50)       | 23.15 (22.90–26.15) | UI SDK: 85.53% less time | 18.40 (15.70–25.70)    | 32.40 (31.65–35.05)    |
| Single checkbox toggle  | 3.95 (3.85–4.10)       | 23.45 (22.60–23.95) | UI SDK: 83.16% less time | 21.80 (20.90–22.30)    | 31.75 (31.30–32.50)    |
| Update all controls     | 208.20 (204.30–219.80) | 33.95 (32.30–35.35) | Effect: 83.69% less time | 281.40 (266.70–291.90) | 126.25 (125.50–129.80) |

### Dialog, popover and select surface

| Interaction        | UI SDK DOM ms          | Effect DOM ms          | DOM verdict                  | UI SDK two-frame ms    | Effect two-frame ms    |
| ------------------ | ---------------------- | ---------------------- | ---------------------------- | ---------------------- | ---------------------- |
| Dialog open        | 13.85 (13.50–14.65)    | 9.70 (9.50–10.10)      | Effect: 29.96% less time     | 30.60 (30.05–30.85)    | 27.70 (27.20–27.75)    |
| Dialog close       | 100.45 (99.95–100.95)  | 16.75 (16.40–17.00)    | Effect: 83.33% less time     | 127.05 (126.80–127.25) | 43.25 (43.10–43.80)    |
| Popover open       | 14.50 (14.15–14.60)    | 11.10 (10.75–11.45)    | Effect: 23.45% less time     | 28.50 (27.65–28.90)    | 27.60 (27.30–27.85)    |
| Popover close      | 118.65 (116.90–125.35) | 128.40 (113.05–128.80) | Inconclusive: ranges overlap | 145.50 (144.95–153.25) | 158.55 (143.60–159.15) |
| Select open        | 16.90 (16.25–18.00)    | 10.15 (9.95–10.40)     | Effect: 39.94% less time     | 28.90 (28.45–29.30)    | 28.80 (28.60–29.15)    |
| Select option pick | 114.20 (113.50–128.35) | 114.65 (114.05–130.35) | Inconclusive: ranges overlap | 128.45 (127.45–142.75) | 144.10 (143.60–159.85) |

## Empirical action-tail latency

Nearest-rank p95 over 70 individual actions per stack/scenario, descriptive only; seven trials are insufficient for a precise tail estimate. Decision verdicts above use per-trial medians and ranges.

| Surface  | Action                  | UI SDK DOM p95 ms | Effect DOM p95 ms | UI SDK two-frame p95 ms | Effect two-frame p95 ms |
| -------- | ----------------------- | ----------------- | ----------------- | ----------------------- | ----------------------- |
| 50       | Single-character typing | 10.50             | 10.80             | 26.40                   | 27.20                   |
| 50       | Single checkbox toggle  | 9.20              | 8.70              | 29.80                   | 30.20                   |
| 50       | Update all controls     | 33.60             | 6.00              | 45.60                   | 29.90                   |
| 500      | Single-character typing | 14.60             | 39.60             | 29.00                   | 49.90                   |
| 500      | Single checkbox toggle  | 13.70             | 31.80             | 28.10                   | 42.60                   |
| 500      | Update all controls     | 256.80            | 37.70             | 348.10                  | 144.50                  |
| Overlays | Dialog open             | 40.80             | 37.80             | 51.70                   | 42.30                   |
| Overlays | Dialog close            | 102.80            | 26.60             | 128.00                  | 44.60                   |
| Overlays | Popover open            | 24.50             | 25.30             | 30.80                   | 30.40                   |
| Overlays | Popover close           | 134.10            | 130.10            | 162.10                  | 160.60                  |
| Overlays | Select open             | 30.40             | 21.90             | 42.20                   | 30.30                   |
| Overlays | Select option pick      | 131.10            | 131.50            | 145.00                  | 160.90                  |

## Startup and lifecycle

### 50 rows

| Metric (ms)                       | UI SDK                 | Effect                 | Verdict                                 |
| --------------------------------- | ---------------------- | ---------------------- | --------------------------------------- |
| Cold-cache navigation → app ready | 267.10 (259.30–272.40) | 278.90 (271.50–303.90) | Inconclusive: ranges overlap            |
| Navigation → fonts ready          | 270.30 (262.70–276.30) | 282.80 (275.40–307.20) | Inconclusive: ranges overlap            |
| Initial mount → DOM               | 92.80 (90.50–97.30)    | 69.80 (66.60–88.40)    | Effect: 24.78% less time                |
| Initial mount → two-frame proxy   | 136.60 (133.10–140.40) | 106.30 (102.80–123.50) | Effect: 22.18% less time                |
| Warm remount → DOM                | 23.90 (22.00–26.00)    | 8.40 (8.20–8.60)       | Effect: 64.85% less time                |
| Warm remount → two-frame proxy    | 42.70 (40.40–46.90)    | 32.30 (31.80–32.80)    | See ranges; rendering-opportunity proxy |
| Unmount → DOM removed             | 6.10 (5.80–7.70)       | 3.00 (2.80–3.20)       | Effect: 50.82% less time                |
| Unmount → two-frame proxy         | 20.50 (18.70–22.10)    | 31.80 (31.00–32.20)    | See ranges; rendering-opportunity proxy |

### 500 rows

| Metric (ms)                       | UI SDK                 | Effect                 | Verdict                                 |
| --------------------------------- | ---------------------- | ---------------------- | --------------------------------------- |
| Cold-cache navigation → app ready | 641.90 (634.60–658.80) | 442.10 (438.00–457.10) | Effect: 31.13% less time                |
| Navigation → fonts ready          | 651.50 (644.90–668.70) | 448.90 (444.80–463.80) | Effect: 31.10% less time                |
| Initial mount → DOM               | 294.80 (286.10–297.40) | 128.60 (124.40–131.00) | Effect: 56.38% less time                |
| Initial mount → two-frame proxy   | 509.80 (505.60–520.30) | 271.90 (265.90–275.70) | Effect: 46.67% less time                |
| Warm remount → DOM                | 155.20 (150.30–158.10) | 46.40 (45.60–49.30)    | Effect: 70.10% less time                |
| Warm remount → two-frame proxy    | 280.50 (275.60–286.10) | 140.10 (136.60–143.40) | See ranges; rendering-opportunity proxy |
| Unmount → DOM removed             | 54.80 (52.40–63.10)    | 16.10 (10.80–17.30)    | Effect: 70.62% less time                |
| Unmount → two-frame proxy         | 68.20 (64.10–71.50)    | 22.10 (20.00–29.90)    | See ranges; rendering-opportunity proxy |

### Overlay surface

| Metric (ms)                       | UI SDK                 | Effect                 | Verdict                                 |
| --------------------------------- | ---------------------- | ---------------------- | --------------------------------------- |
| Cold-cache navigation → app ready | 237.20 (230.00–238.20) | 266.00 (262.90–288.50) | Gap below 20% decision threshold        |
| Navigation → fonts ready          | 239.00 (231.50–239.60) | 267.70 (264.20–290.10) | Gap below 20% decision threshold        |
| Initial mount → DOM               | 78.10 (77.00–84.10)    | 65.20 (64.50–71.50)    | Gap below 20% decision threshold        |
| Initial mount → two-frame proxy   | 101.40 (99.80–108.70)  | 88.20 (86.70–108.70)   | Inconclusive: ranges overlap            |
| Warm remount → DOM                | 6.30 (5.60–6.30)       | 4.40 (4.00–5.00)       | Effect: 30.16% less time                |
| Warm remount → two-frame proxy    | 32.20 (32.00–32.40)    | 32.30 (31.90–33.10)    | See ranges; rendering-opportunity proxy |
| Unmount → DOM removed             | 1.50 (1.20–1.80)       | 1.60 (1.10–2.00)       | Inconclusive: ranges overlap            |
| Unmount → two-frame proxy         | 31.90 (31.60–32.00)    | 32.00 (31.60–32.50)    | See ranges; rendering-opportunity proxy |

Startup uses a local origin, fresh browser contexts and disabled browser cache. The server/OS cache may already be warm. It includes script loading, parsing and mounting, but does not simulate WAN latency. App-ready is recorded after mount verification and two animation frames; fonts-ready additionally waits for `document.fonts.ready`.

## Retained memory and cleanup

Measured after forced GC in the same unmounted page, before and after repeated mount/unmount cycles. This measures retained JS heap and DOM counters, not peak or total browser/native memory. Positive or negative deltas alone do not prove a leak.

| Surface  | Stack  | Cycles/trial | Mounted KiB                  | Before KiB                | After KiB                 | Retained delta KiB     | DOM-node delta   | Listener delta   |
| -------- | ------ | ------------ | ---------------------------- | ------------------------- | ------------------------- | ---------------------- | ---------------- | ---------------- |
| 50       | UI SDK | 10           | 6352.30 (6320.62–6355.09)    | 4872.38 (4840.78–4875.25) | 5152.71 (5124.41–5157.58) | 282.33 (278.66–287.88) | 0.00 (0.00–0.00) | 0.00 (0.00–0.00) |
| 50       | Effect | 10           | 5108.83 (5106.15–5110.30)    | 4792.77 (4790.03–4794.21) | 5125.97 (5123.30–5126.89) | 333.19 (332.21–334.12) | 0.00 (0.00–0.00) | 0.00 (0.00–0.00) |
| 500      | UI SDK | 10           | 20023.18 (20017.96–20045.49) | 6856.67 (6853.89–6909.53) | 6985.85 (6982.87–7036.52) | 127.18 (111.51–135.39) | 0.00 (0.00–0.00) | 0.00 (0.00–0.00) |
| 500      | Effect | 10           | 7028.66 (7008.80–7038.21)    | 4968.36 (4953.95–4972.46) | 5299.12 (5288.54–5329.82) | 331.07 (316.09–361.45) | 0.00 (0.00–0.00) | 0.00 (0.00–0.00) |
| Overlays | UI SDK | 10           | 6163.03 (6159.49–6181.91)    | 5987.68 (5984.52–6009.77) | 6203.11 (6200.50–6210.50) | 215.97 (198.30–215.98) | 0.00 (0.00–0.00) | 0.00 (0.00–0.00) |
| Overlays | Effect | 10           | 6168.48 (6168.24–6170.24)    | 6043.55 (6043.30–6045.30) | 6323.31 (6323.07–6325.07) | 279.76 (279.76–279.77) | 0.00 (0.00–0.00) | 0.00 (0.00–0.00) |

## Production bundle footprint

Reachable assets are counted once per entry, including shared chunks. These entries include the form and overlay components used by this harness; values are not intrinsic package sizes. Gzip values are calculated offline, not measured transfer sizes. Font assets may be emitted without being downloaded by the browser.

### React + UI SDK

| Asset group         | Raw KiB | Gzip KiB |
| ------------------- | ------- | -------- |
| initialJavascript   | 462.75  | 153.33   |
| reachableJavascript | 500.14  | 166.80   |
| css                 | 280.69  | 34.81    |
| emittedAssets       | 213.39  | 213.54   |

### Effect UI inside React

| Asset group         | Raw KiB | Gzip KiB |
| ------------------- | ------- | -------- |
| initialJavascript   | 562.75  | 185.64   |
| reachableJavascript | 562.75  | 185.64   |
| css                 | 280.69  | 34.81    |
| emittedAssets       | 213.39  | 213.54   |

## Separate CPU profiles

Source-mapped non-idle samples include the harness observer/verification work. Percentages describe each profile’s own CPU samples; do not compare them as elapsed times or add them to the latency results. Synthetic DOM events avoid Playwright actionability checks inside the sampled region.

## Keyboard correctness observations

Keyboard observations are untimed and reported separately from successful pointer/input latency measurements. A failed keyboard observation is retained rather than discarded or described as parity.

| Trial | Stack  | Observation                  |
| ----- | ------ | ---------------------------- |
| 1     | react  | Settled keyboard flow passed |
| 1     | effect | Settled keyboard flow passed |
| 2     | effect | Settled keyboard flow passed |
| 2     | react  | Settled keyboard flow passed |
| 3     | react  | Settled keyboard flow passed |
| 3     | effect | Settled keyboard flow passed |
| 4     | effect | Settled keyboard flow passed |
| 4     | react  | Settled keyboard flow passed |
| 5     | react  | Settled keyboard flow passed |
| 5     | effect | Settled keyboard flow passed |
| 6     | effect | Settled keyboard flow passed |
| 6     | react  | Settled keyboard flow passed |
| 7     | react  | Settled keyboard flow passed |
| 7     | effect | Settled keyboard flow passed |

## Verification and scope

| Check                                 | Result                                                                |
| ------------------------------------- | --------------------------------------------------------------------- |
| Completed measured cases              | 42                                                                    |
| Measured interaction samples          | 1680                                                                  |
| Fatal workload/runtime failures       | 0                                                                     |
| Keyboard primary-workflow failures    | 0                                                                     |
| Correct control values and row counts | Verified after every interaction                                      |
| Keyboard behavior                     | See separate correctness observations; not included in latency clocks |
| Repeated lifecycle and GC checks      | Verified each trial                                                   |

- Paint is a two-rAF proxy, not pixel presentation
- Startup is local-origin cold browser cache, not WAN latency
- DOM timestamps exclude value assertions; paint proxy includes them
- Bundle assets are emitted footprint, not necessarily transferred font subsets
- Both entries include representative form and overlay components, not intrinsic library package size
- Memory is forced-GC retained JS heap, not total/native memory; delta alone does not prove a leak
- CPU throttle is a browser simulation, not a mobile device measurement
- SSR and hydration unsupported for matched Effect-in-React path
- No real-network/API, SSR/hydration, virtualized table, drag-and-drop, screen-reader audit, peak-memory or actual frame-presentation benchmark was performed.
- Default Linux CPU governor/turbo settings were retained; user applications were not terminated. Alternating trials reduce drift but do not eliminate machine noise.

## Harness validation

A preliminary full-tree React diagnostic was excluded: the final React form memoizes unchanged rows with stable callbacks. A preliminary unpaced keyboard sequence could send Enter before Home’s highlight committed. Final keyboard checks wait two frames after opening and observe the highlight before Enter; local stress passed 35/35 per stack. Keyboard correctness observations remain separate, nonfatal records with diagnostics and an explicitly labeled alternative Tab workflow on failure. Preliminary timings were not mixed into this report.

Verification: benchmark TypeScript, Node syntax, production build, six-case browser smoke, targeted lint/format, and final IDE inspections passed. The parent workspace check also passed. Existing browser-build `use client` directive warnings remain.

## Reproduce

See [README.md](./README.md) for setup and commands. Full raw trials and source-mapped profile summaries: [ubuntu-01-cpu4x-results.json](./ubuntu-01-cpu4x-results.json). The earlier Mac-only microbenchmark remains in [RESULTS.md](./RESULTS.md); its absolute times are not directly comparable with this host or expanded harness.
