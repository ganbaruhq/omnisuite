# UI SDK vs Effect UI in React — Ubuntu benchmark

Measured results for the committed production harness on `izone-ubuntu-01`. Values below are median (minimum–maximum); lower latency is better. Update statistics summarize each trial’s median, rather than pooling all individual interactions.

UI SDK’s memoized React path commits single-field edits sooner and has a smaller initial JavaScript bundle. Effect mounts and bulk-updates the large form sooner and uses less mounted JS heap. There is no single overall winner. Styled overlay close times include configured CSS lifecycle behavior; the motion-disabled control below isolates that effect.

All three final Ubuntu datasets completed: **98 cases, 4,200 timed interactions, zero fatal workload/runtime failures and zero settled keyboard failures**. Preliminary diagnostic runs are excluded.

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
| CPU throttle             | 1×                                                             |
| React tuning             | Memoized rows, stable callbacks                                |
| Load before / after      | 0.32/0.25/0.28 → 0.7/0.51/0.37                                 |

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

One discarded warmup per stack and case; seven measured trials alternate stack order. React uses memoized rows and stable callbacks so editing one field does not rerender unchanged controls; bulk updates still change every row. Each form has 50 or 500 input/checkbox pairs. Each trial performs ten real key presses, ten checkbox clicks and ten bulk-update clicks; overlays perform ten open/close or selection cycles. Model outputs and every control state are checked. Lifecycle/GC work is verified; keyboard/focus outcomes are recorded separately with diagnostics. Profiles are separate from the timed trials.

## Interaction latency

All latency values are milliseconds. DOM time starts at the captured input event for typing, or pointer-down for clicks, and ends at the observed model/DOM commit. The two-frame proxy includes correctness checks and two animation frames; it is not pixel-presentation latency.

Styled overlay close clocks end at closed state plus no layout-visible popup; they include exit lifecycle delays. Compare the CSS-motion control before attributing those gaps to renderer cost. The two-frame values also include full verification overhead and must not be interpreted as measured pixel presentation or FPS.

### 50-row controlled form

| Interaction             | UI SDK DOM ms       | Effect DOM ms    | DOM verdict              | UI SDK two-frame ms | Effect two-frame ms |
| ----------------------- | ------------------- | ---------------- | ------------------------ | ------------------- | ------------------- |
| Single-character typing | 2.10 (2.00–2.35)    | 3.60 (3.30–4.10) | UI SDK: 41.67% less time | 22.10 (20.90–22.65) | 22.80 (21.80–23.45) |
| Single checkbox toggle  | 3.05 (2.90–3.15)    | 4.15 (4.05–4.30) | UI SDK: 26.51% less time | 25.80 (24.95–26.15) | 25.90 (25.25–26.30) |
| Update all controls     | 16.50 (15.25–17.45) | 5.30 (5.05–5.75) | Effect: 67.88% less time | 25.50 (24.75–26.20) | 25.70 (25.20–26.85) |

### 500-row controlled form

| Interaction             | UI SDK DOM ms       | Effect DOM ms       | DOM verdict              | UI SDK two-frame ms | Effect two-frame ms |
| ----------------------- | ------------------- | ------------------- | ------------------------ | ------------------- | ------------------- |
| Single-character typing | 0.90 (0.80–1.00)    | 6.75 (5.75–7.50)    | UI SDK: 86.67% less time | 21.55 (21.20–22.15) | 24.40 (23.80–25.25) |
| Single checkbox toggle  | 1.80 (1.75–2.00)    | 11.55 (10.45–11.85) | UI SDK: 84.42% less time | 20.40 (19.40–22.15) | 22.15 (21.55–22.35) |
| Update all controls     | 54.20 (51.80–58.75) | 11.40 (10.70–14.65) | Effect: 78.97% less time | 69.80 (66.25–73.10) | 35.20 (33.15–37.30) |

### Dialog, popover and select surface

| Interaction        | UI SDK DOM ms          | Effect DOM ms          | DOM verdict                  | UI SDK two-frame ms    | Effect two-frame ms    |
| ------------------ | ---------------------- | ---------------------- | ---------------------------- | ---------------------- | ---------------------- |
| Dialog open        | 12.00 (11.85–12.35)    | 9.40 (9.10–9.50)       | Effect: 21.67% less time     | 26.15 (25.80–27.35)    | 24.30 (23.85–25.50)    |
| Dialog close       | 97.70 (97.10–98.45)    | 11.85 (11.40–12.05)    | Effect: 87.87% less time     | 124.30 (124.05–124.95) | 39.90 (39.50–40.25)    |
| Popover open       | 12.50 (12.15–12.60)    | 9.85 (9.55–10.40)      | Effect: 21.20% less time     | 24.45 (24.05–25.00)    | 24.55 (24.25–24.70)    |
| Popover close      | 122.70 (114.40–130.90) | 111.50 (110.70–127.70) | Inconclusive: ranges overlap | 150.95 (142.40–159.05) | 142.50 (141.30–157.65) |
| Select open        | 13.65 (13.20–14.25)    | 9.80 (9.50–9.80)       | Effect: 28.21% less time     | 24.95 (24.60–25.95)    | 25.60 (25.25–25.95)    |
| Select option pick | 110.20 (109.45–126.05) | 111.90 (110.25–125.70) | Inconclusive: ranges overlap | 124.75 (123.70–140.50) | 140.85 (139.65–154.40) |

## Empirical action-tail latency

Nearest-rank p95 over 70 individual actions per stack/scenario, descriptive only; seven trials are insufficient for a precise tail estimate. Decision verdicts above use per-trial medians and ranges.

| Surface  | Action                  | UI SDK DOM p95 ms | Effect DOM p95 ms | UI SDK two-frame p95 ms | Effect two-frame p95 ms |
| -------- | ----------------------- | ----------------- | ----------------- | ----------------------- | ----------------------- |
| 50       | Single-character typing | 2.70              | 5.30              | 29.10                   | 28.40                   |
| 50       | Single checkbox toggle  | 7.40              | 7.50              | 27.50                   | 28.20                   |
| 50       | Update all controls     | 19.80             | 6.70              | 28.10                   | 27.90                   |
| 500      | Single-character typing | 3.60              | 10.70             | 25.50                   | 27.20                   |
| 500      | Single checkbox toggle  | 4.70              | 15.50             | 23.80                   | 23.50                   |
| 500      | Update all controls     | 74.40             | 17.80             | 84.90                   | 43.40                   |
| Overlays | Dialog open             | 14.00             | 11.40             | 31.50                   | 30.50                   |
| Overlays | Dialog close            | 100.10            | 14.80             | 126.10                  | 41.40                   |
| Overlays | Popover open            | 15.80             | 15.00             | 26.60                   | 26.00                   |
| Overlays | Popover close           | 132.20            | 128.50            | 160.20                  | 158.90                  |
| Overlays | Select open             | 16.20             | 14.30             | 27.10                   | 27.20                   |
| Overlays | Select option pick      | 128.00            | 128.30            | 142.30                  | 157.80                  |

## Startup and lifecycle

### 50 rows

| Metric (ms)                       | UI SDK               | Effect               | Verdict                                 |
| --------------------------------- | -------------------- | -------------------- | --------------------------------------- |
| Cold-cache navigation → app ready | 79.30 (77.20–100.80) | 89.90 (83.80–118.40) | Inconclusive: ranges overlap            |
| Navigation → fonts ready          | 80.10 (78.00–101.00) | 90.10 (84.10–119.70) | Inconclusive: ranges overlap            |
| Initial mount → DOM               | 28.30 (26.40–29.40)  | 19.10 (15.70–20.50)  | Effect: 32.51% less time                |
| Initial mount → two-frame proxy   | 39.60 (37.30–60.00)  | 29.20 (25.70–32.30)  | Effect: 26.26% less time                |
| Warm remount → DOM                | 17.10 (15.80–18.10)  | 9.20 (8.80–11.50)    | Effect: 46.20% less time                |
| Warm remount → two-frame proxy    | 30.30 (29.70–30.60)  | 30.40 (30.40–31.00)  | See ranges; rendering-opportunity proxy |
| Unmount → DOM removed             | 2.10 (2.00–2.40)     | 1.90 (1.60–2.30)     | Inconclusive: ranges overlap            |
| Unmount → two-frame proxy         | 32.00 (31.90–32.40)  | 31.10 (30.80–31.40)  | See ranges; rendering-opportunity proxy |

### 500 rows

| Metric (ms)                       | UI SDK                 | Effect                 | Verdict                                 |
| --------------------------------- | ---------------------- | ---------------------- | --------------------------------------- |
| Cold-cache navigation → app ready | 173.30 (169.00–229.30) | 133.10 (122.30–139.90) | Effect: 23.20% less time                |
| Navigation → fonts ready          | 175.10 (170.70–231.50) | 134.80 (124.00–141.50) | Effect: 23.02% less time                |
| Initial mount → DOM               | 86.30 (80.70–112.30)   | 35.60 (31.70–38.30)    | Effect: 58.75% less time                |
| Initial mount → two-frame proxy   | 135.50 (130.20–177.00) | 71.60 (67.90–74.10)    | Effect: 47.16% less time                |
| Warm remount → DOM                | 46.90 (37.30–49.60)    | 17.00 (15.10–19.50)    | Effect: 63.75% less time                |
| Warm remount → two-frame proxy    | 79.70 (75.30–85.50)    | 37.90 (36.20–41.10)    | See ranges; rendering-opportunity proxy |
| Unmount → DOM removed             | 13.60 (12.60–15.40)    | 2.70 (2.60–3.00)       | Effect: 80.15% less time                |
| Unmount → two-frame proxy         | 27.20 (16.90–31.80)    | 27.80 (20.20–29.30)    | See ranges; rendering-opportunity proxy |

### Overlay surface

| Metric (ms)                       | UI SDK              | Effect              | Verdict                                 |
| --------------------------------- | ------------------- | ------------------- | --------------------------------------- |
| Cold-cache navigation → app ready | 71.90 (65.00–94.50) | 89.40 (82.90–97.20) | Inconclusive: ranges overlap            |
| Navigation → fonts ready          | 72.10 (65.40–94.90) | 89.70 (83.20–97.40) | Inconclusive: ranges overlap            |
| Initial mount → DOM               | 22.10 (19.30–24.80) | 18.10 (16.90–21.10) | Inconclusive: ranges overlap            |
| Initial mount → two-frame proxy   | 28.60 (25.10–31.30) | 28.60 (24.90–36.30) | Inconclusive: ranges overlap            |
| Warm remount → DOM                | 6.10 (5.60–6.30)    | 4.60 (3.00–4.70)    | Effect: 24.59% less time                |
| Warm remount → two-frame proxy    | 30.60 (30.20–31.00) | 30.60 (30.30–31.80) | See ranges; rendering-opportunity proxy |
| Unmount → DOM removed             | 1.20 (1.20–1.30)    | 1.60 (0.80–1.70)    | Inconclusive: ranges overlap            |
| Unmount → two-frame proxy         | 30.30 (30.00–30.80) | 30.30 (30.10–32.40) | See ranges; rendering-opportunity proxy |

Startup uses a local origin, fresh browser contexts and disabled browser cache. The server/OS cache may already be warm. It includes script loading, parsing and mounting, but does not simulate WAN latency. App-ready is recorded after mount verification and two animation frames; fonts-ready additionally waits for `document.fonts.ready`.

## Retained memory and cleanup

Measured after forced GC in the same unmounted page, before and after repeated mount/unmount cycles. This measures retained JS heap and DOM counters, not peak or total browser/native memory. Positive or negative deltas alone do not prove a leak.

| Surface  | Stack  | Cycles/trial | Mounted KiB                  | Before KiB                | After KiB                 | Retained delta KiB     | DOM-node delta   | Listener delta   |
| -------- | ------ | ------------ | ---------------------------- | ------------------------- | ------------------------- | ---------------------- | ---------------- | ---------------- |
| 50       | UI SDK | 10           | 6350.97 (6347.27–6387.69)    | 4872.59 (4872.07–4892.11) | 5159.93 (5146.48–5167.67) | 284.79 (274.08–293.61) | 0.00 (0.00–0.00) | 0.00 (0.00–0.00) |
| 50       | Effect | 10           | 5105.16 (5104.50–5107.73)    | 4789.07 (4788.41–4791.65) | 5124.21 (5123.38–5124.65) | 335.04 (332.86–335.57) | 0.00 (0.00–0.00) | 0.00 (0.00–0.00) |
| 500      | UI SDK | 10           | 20068.18 (20062.50–20203.75) | 6899.26 (6895.69–7037.59) | 7048.95 (7017.47–7743.62) | 139.39 (121.79–845.63) | 0.00 (0.00–0.00) | 0.00 (0.00–0.00) |
| 500      | Effect | 10           | 7025.92 (7020.84–7027.32)    | 4964.70 (4962.81–4966.79) | 5327.55 (5327.43–5327.73) | 362.86 (360.63–364.75) | 0.00 (0.00–0.00) | 0.00 (0.00–0.00) |
| Overlays | UI SDK | 10           | 6164.01 (6155.16–6180.03)    | 5989.43 (5984.18–6002.32) | 6201.06 (6185.79–6212.25) | 215.97 (198.20–216.71) | 0.00 (0.00–0.00) | 0.00 (0.00–0.00) |
| Overlays | Effect | 10           | 6167.08 (6167.00–6167.25)    | 6042.14 (6042.06–6042.31) | 6321.91 (6321.82–6322.07) | 279.76 (279.76–279.77) | 0.00 (0.00–0.00) | 0.00 (0.00–0.00) |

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

## CPU-throttled sensitivity test

CDP 4× CPU throttling simulates slower renderer execution; it is not a mobile-device benchmark and does not multiply every wall-clock latency by four. Native browser work, animation timers, event dispatch and frame scheduling also contribute. Same versions and workloads, seven alternating trials per side. Full startup, lifecycle, heap and p95 tables: [UBUNTU-01-CPU4X.md](./UBUNTU-01-CPU4X.md).

| Surface  | Action        | UI SDK DOM ms          | Effect DOM ms          |
| -------- | ------------- | ---------------------- | ---------------------- |
| 50       | Typing        | 2.60 (2.30–2.75)       | 4.35 (4.15–4.70)       |
| 50       | Checkbox      | 3.45 (3.25–3.60)       | 3.75 (3.65–3.90)       |
| 50       | Bulk update   | 25.00 (24.50–26.95)    | 4.80 (4.50–5.10)       |
| 500      | Typing        | 3.35 (2.95–3.50)       | 23.15 (22.90–26.15)    |
| 500      | Checkbox      | 3.95 (3.85–4.10)       | 23.45 (22.60–23.95)    |
| 500      | Bulk update   | 208.20 (204.30–219.80) | 33.95 (32.30–35.35)    |
| Overlays | Dialog open   | 13.85 (13.50–14.65)    | 9.70 (9.50–10.10)      |
| Overlays | Dialog close  | 100.45 (99.95–100.95)  | 16.75 (16.40–17.00)    |
| Overlays | Popover open  | 14.50 (14.15–14.60)    | 11.10 (10.75–11.45)    |
| Overlays | Popover close | 118.65 (116.90–125.35) | 128.40 (113.05–128.80) |
| Overlays | Select open   | 16.90 (16.25–18.00)    | 10.15 (9.95–10.40)     |
| Overlays | Select pick   | 114.20 (113.50–128.35) | 114.65 (114.05–130.35) |

## CSS-motion-disabled overlay control

Same production entry assets; CSS animations/transitions are overridden before entry execution. Web Animations API effects and JavaScript delays are not disabled. Seven alternating trials per side. This is a separate configuration, not mixed into the default summaries. [Full raw control](./ubuntu-01-css-motion-off-results.json).

| Action        | Default UI SDK ms      | Default Effect ms      | CSS-off UI SDK ms   | CSS-off Effect ms   |
| ------------- | ---------------------- | ---------------------- | ------------------- | ------------------- |
| Dialog open   | 12.00 (11.85–12.35)    | 9.40 (9.10–9.50)       | 12.30 (11.95–13.25) | 8.00 (7.80–8.20)    |
| Dialog close  | 97.70 (97.10–98.45)    | 11.85 (11.40–12.05)    | 12.45 (11.45–12.85) | 12.80 (11.85–13.45) |
| Popover open  | 12.50 (12.15–12.60)    | 9.85 (9.55–10.40)      | 11.65 (11.05–12.05) | 7.40 (7.20–7.60)    |
| Popover close | 122.70 (114.40–130.90) | 111.50 (110.70–127.70) | 10.60 (10.20–10.80) | 12.10 (11.70–13.05) |
| Select open   | 13.65 (13.20–14.25)    | 9.80 (9.50–9.80)       | 12.15 (11.10–12.65) | 7.45 (7.20–7.80)    |
| Select pick   | 110.20 (109.45–126.05) | 111.90 (110.25–125.70) | 10.30 (9.95–10.80)  | 12.45 (12.00–13.25) |

UI SDK dialog close falls from 97.70 ms to 12.45 ms when CSS motion is disabled; Effect is 11.85 ms versus 12.80 ms. The CSS-off dialog-close ranges overlap. The large default gap therefore does not establish an equivalent renderer-speed gap. Popover close and select pick also lose most of their approximately 100 ms CSS-lifecycle delay.

| Dataset           | Source revision                          | Cases | Interactions | Fatal failures | Keyboard failures |
| ----------------- | ---------------------------------------- | ----- | ------------ | -------------- | ----------------- |
| Normal            | 6921152e51d0d77a5ceed90a130500482e015faa | 42    | 1680         | 0              | 0                 |
| 4× CPU simulation | 6921152e51d0d77a5ceed90a130500482e015faa | 42    | 1680         | 0              | 0                 |
| CSS-off overlays  | db57d2e10b2fd6778405746714964c610d11e6d0 | 14    | 840          | 0              | 0                 |

## Separate CPU profiles

The 500-row bulk profile attributes 33.5% of UI SDK non-idle samples to native `getAnimations`, 17.8% to its React adapter and 16.6% to React DOM; native callers map to SDK presence processing. Effect spends 38.6% in `View.js`, 12.6% in DOM operations and 11.7% in its kernel. For typing, memoized React avoids updating unchanged controls, while Effect’s `View.js` accounts for 59.0% of its profile. These profiles explain main-thread work in these specific paths; overlay exit delays also depend on CSS policy.

Source-mapped non-idle samples include the harness observer/verification work. Percentages describe each profile’s own CPU samples; do not compare them as elapsed times or add them to the latency results. Synthetic DOM events avoid Playwright actionability checks inside the sampled region.

### react:bulk

| Source                                           | Self CPU ms | Non-idle samples % |
| ------------------------------------------------ | ----------- | ------------------ |
| getAnimations                                    | 596.80      | 33.50              |
| @ui-sdk/react/dist/use-primitive.js              | 316.63      | 17.77              |
| react-dom/cjs/react-dom-client.production.js     | 295.06      | 16.56              |
| (garbage collector)                              | 139.92      | 7.85               |
| @ui-sdk/core/dist/foundation/kernel/part.js      | 50.31       | 2.82               |
| @ui-sdk/core/dist/foundation/kernel/store.js     | 40.13       | 2.25               |
| removeAttribute                                  | 28.75       | 1.61               |
| @ui-sdk/core/dist/foundation/kernel/primitive.js | 26.88       | 1.51               |

Native animation-call parents:

- `../../../../../../node_modules/.pnpm/@ui-sdk+core@0.1.0-beta.24/node_modules/@ui-sdk/core/dist/foundation/motion/presence.js:5`
- `../../../../../../node_modules/.pnpm/@ui-sdk+core@0.1.0-beta.24/node_modules/@ui-sdk/core/dist/foundation/motion/presence.js:85`

### effect:bulk

| Source                                                 | Self CPU ms | Non-idle samples % |
| ------------------------------------------------------ | ----------- | ------------------ |
| @effect/ui/dist/View.js                                | 158.98      | 38.58              |
| @effect/ui/dist/html/internal/dom.js                   | 51.79       | 12.57              |
| @effect/ui/dist/internal/kernel.js                     | 48.29       | 11.72              |
| (garbage collector)                                    | 31.44       | 7.63               |
| removeAttribute                                        | 17.48       | 4.24               |
| setAttribute                                           | 15.39       | 3.73               |
| ../../../../../../packages/ui/src/effect/lib/styled.ts | 14.02       | 3.40               |
| ../../main.ts                                          | 11.84       | 2.87               |

### react:typing

| Source                                       | Self CPU ms | Non-idle samples % |
| -------------------------------------------- | ----------- | ------------------ |
| react-dom/cjs/react-dom-client.production.js | 43.52       | 30.19              |
| (garbage collector)                          | 19.22       | 13.33              |
| ../../main.ts                                | 15.17       | 10.52              |
| querySelector                                | 13.86       | 9.61               |
| @ui-sdk/react/dist/use-primitive.js          | 9.36        | 6.50               |
| querySelectorAll                             | 7.27        | 5.04               |
| ../../react.tsx                              | 2.70        | 1.87               |
| react/cjs/react-jsx-runtime.production.js    | 2.69        | 1.86               |

### effect:typing

| Source                                                 | Self CPU ms | Non-idle samples % |
| ------------------------------------------------------ | ----------- | ------------------ |
| @effect/ui/dist/View.js                                | 293.39      | 59.05              |
| @effect/ui/dist/internal/kernel.js                     | 51.95       | 10.46              |
| ../../../../../../packages/ui/src/effect/lib/styled.ts | 24.17       | 4.87               |
| (garbage collector)                                    | 18.46       | 3.71               |
| @effect/ui/dist/html/internal/dom.js                   | 17.07       | 3.43               |
| ../../effect.tsx                                       | 10.70       | 2.15               |
| @effect/ui/dist/html/Html.js                           | 10.43       | 2.10               |
| @effect/ui/dist/internal/child.js                      | 9.00        | 1.81               |

### react:overlays

| Source                                            | Self CPU ms | Non-idle samples % |
| ------------------------------------------------- | ----------- | ------------------ |
| focus                                             | 570.70      | 19.00              |
| getClientRects                                    | 363.01      | 12.09              |
| react-dom/cjs/react-dom-client.production.js      | 344.11      | 11.46              |
| getAnimations                                     | 314.23      | 10.46              |
| @ui-sdk/core/dist/foundation/platform/position.js | 167.65      | 5.58               |
| showPopover                                       | 164.05      | 5.46               |
| @ui-sdk/react/dist/use-primitive.js               | 161.28      | 5.37               |
| @ui-sdk/core/dist/foundation/kernel/part.js       | 100.08      | 3.33               |

Native animation-call parents:

- `../../../../../../node_modules/.pnpm/@ui-sdk+core@0.1.0-beta.24/node_modules/@ui-sdk/core/dist/foundation/motion/presence.js:85`
- `../../../../../../node_modules/.pnpm/@ui-sdk+core@0.1.0-beta.24/node_modules/@ui-sdk/core/dist/foundation/motion/presence.js:5`

### effect:overlays

| Source                                       | Self CPU ms | Non-idle samples % |
| -------------------------------------------- | ----------- | ------------------ |
| focus                                        | 668.43      | 26.21              |
| @effect/ui/dist/View.js                      | 237.55      | 9.31               |
| getClientRects                               | 233.39      | 9.15               |
| showPopover                                  | 202.42      | 7.94               |
| @effect/ui/dist/html/internal/dom.js         | 124.54      | 4.88               |
| @effect/ui-kit/dist/Positioning.js           | 124.17      | 4.87               |
| react-dom/cjs/react-dom-client.production.js | 91.17       | 3.57               |
| @effect/ui/dist/internal/kernel.js           | 86.45       | 3.39               |

Native animation-call parents:

- `../../../../../../node_modules/.pnpm/@effect+ui-kit@https+++pkg.pr.new+Effect-TS+ui+@effect+ui-kit@dec1ca9f98b9ab7687cd962bf_bc69fa47e45972a4132b21729d6caad8/node_modules/@effect/ui-kit/dist/internal/transition.js:11`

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

See [README.md](./README.md) for setup and commands. Full raw trials and source-mapped profile summaries: [ubuntu-01-results.json](./ubuntu-01-results.json). The earlier Mac-only microbenchmark remains in [RESULTS.md](./RESULTS.md); its absolute times are not directly comparable with this host or expanded harness.
