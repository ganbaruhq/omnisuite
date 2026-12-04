# React UI SDK vs Effect UI in React

Protocol v2 compares OmniSuite's styled React components backed by UI SDK with equivalent styled Effect UI components mounted through a React effect host. Both use production builds, identical controlled data/theme/layout, and matching checkbox indicator lifecycles.

React form rows are memoized with stable rename/check callbacks and functional state updates. A single-field edit maps the same complete row array on both sides, but React skips unchanged row components instead of rerendering every UI SDK control. Bulk updates replace every row and still update all controls. Full-tree React rerendering is an untuned diagnostic baseline, not the final adoption comparison.

## Coverage

| Surface                          | Workload                                                  | Checks                                                               |
| -------------------------------- | --------------------------------------------------------- | -------------------------------------------------------------------- |
| Controlled form, 50 and 500 rows | Per-character typing, one checkbox, bulk update           | Every field/state, row count, separate model-commit outputs          |
| Overlays                         | Dialog open/close, popover open/close, select open/pick   | Visibility, three options, selected value, focus entry/return        |
| Keyboard                         | Enter/Escape dialog, Home/Enter select                    | State changes and focus restoration                                  |
| Lifecycle                        | Initial mount, repeated unmount/remount                   | Empty host/overlays after disposal; all controls after remount       |
| Startup                          | Fresh context, HTTP cache disabled                        | Application-ready and font-ready times, navigation/resources         |
| Memory                           | Forced-GC heap before/after verified mount/unmount cycles | Same page, empty baseline/final host, DOM/listener counters          |
| Bundles                          | Separate React/Effect HTML entries                        | Static/reachable JS, CSS, emitted assets; shared chunks counted once |

The 500-row surface is a large form, not a virtualized table. SSR/hydration have no matched Effect-in-React path and are unsupported. No API/network work is simulated.

## Run

Use the repository's configured Node/pnpm. From `apps/storybook`:

```sh
pnpm exec tsc --noEmit -p benchmarks/ui-stacks/tsconfig.json
pnpm exec vp build --config benchmarks/ui-stacks/vite.config.ts
pnpm exec vp preview --config benchmarks/ui-stacks/vite.config.ts
```

In another terminal, from the same directory:

```sh
BENCH_SMOKE=1 node benchmarks/ui-stacks/run.mjs
BENCH_OUTPUT=/tmp/omnisuite-ui-stacks-ubuntu-01.json node benchmarks/ui-stacks/run.mjs
```

Requires existing Storybook Playwright and Chromium; no extra dependencies. Browse `/react.html` or `/effect.html` with `?count=500&surface=form` or `?surface=overlays`.

| Variable                   | Default                                  | Meaning                                                                                    |
| -------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------ |
| `BENCH_URL`                | `http://127.0.0.1:4178`                  | Built preview origin                                                                       |
| `BENCH_OUTPUT`             | `/tmp/omnisuite-ui-stacks-expanded.json` | Artifact; smoke uses a separate default                                                    |
| `BENCH_SURFACES`           | `form,overlays`                          | Comma-separated surface filter; `overlays` runs overlay-only trials/profiles               |
| `BENCH_DISABLE_CSS_MOTION` | disabled                                 | Set `1` to inject universal CSS animation/transition overrides before entry execution      |
| `BENCH_ROWS`               | `50,500`                                 | Comma-separated form sizes                                                                 |
| `BENCH_RUNS`               | `7`                                      | Trials/stack/surface; measured runs require at least five                                  |
| `BENCH_ACTIONS`            | `10`                                     | Repetitions/kind/trial                                                                     |
| `BENCH_LIFECYCLES`         | `3`                                      | Verified remount cycles/trial                                                              |
| `BENCH_MEMORY_CYCLES`      | `10`                                     | Verified cycles between forced-GC samples                                                  |
| `BENCH_CPU_RATE`           | `1`                                      | CDP slowdown; `4` is simulation, not a mobile result                                       |
| `BENCH_PROFILES`           | enabled                                  | Set `0` to omit separate profiles                                                          |
| `BENCH_SMOKE`              | disabled                                 | Set `1`: one correctness trial, two actions/kind, reduced cycles; not performance evidence |
| `BENCH_PROFILE_SMOKE`      | disabled                                 | With smoke, validate profile paths using two repetitions                                   |

For an overlay control that isolates CSS motion configuration, use `BENCH_SURFACES=overlays BENCH_DISABLE_CSS_MOTION=1 BENCH_PROFILES=0`. This disables CSS animations/transitions only; it does not disable Web Animations API effects or JavaScript lifecycle delays. Keep these results separate from default runs. Metadata records `surfaces` and `cssMotionDisabled`.

One warmup per stack/surface is discarded; pair order alternates across seven trials. Every trial uses a fresh context. Keep the host quiet and record unavoidable background work. Metadata records CPU, OS, load, RAM, browser, Node and resolved package versions.

## Clocks and assertions

- **Mount DOM:** immediately before mount, after entry modules load, until all rows/overlay outputs exist. Full assertions follow outside this clock.
- **Typing DOM:** capture of the real input event from a per-character keypress until a separate output proves controlled-model commit. Excludes keydown/native insertion before input.
- **Other interaction DOM:** pointer-down capture until expected model/visibility change; includes pointer-up/click, excludes Playwright's earlier actionability checks.
- **Paint proxy:** same start through assertions and two animation frames; allows a rendering opportunity, not pixel presentation or full transition completion.
- **Unmount DOM:** disposal, awaited Effect interruption, and disappearance of controls/overlays. Lifecycle paint adds two frames.
- **Startup:** local-origin navigation through first verified mount/two frames. `fontsReadyMs` separately waits for `document.fonts.ready`. Includes parse/execution and cold local assets, not WAN latency.

Every input/checkbox is checked after single-row and bulk operations. Browser exceptions, console errors, failed requests/HTTP responses, overlaps, and measured-flow value/focus errors fail the run. Untimed keyboard observations have separate pass/fail outcomes and diagnostics; `keyboardFailures` preserves primary-workflow failures even if an explicitly labeled alternative succeeds. Partial artifacts preserve fatal failures and completed cases.

## Memory and bundles

Memory records a forced-GC **JavaScript heap** snapshot while the UI is mounted, plus DOM/listener counters. Cleanup observations compare an unmounted baseline with an unmounted final snapshot in the same page after repeated verified cycles; baseline already includes a complete lifecycle. Mounted heap includes loaded code and page/harness state. These observations exclude native/rendering/GPU/total-browser memory. A noisy positive cleanup delta alone does not prove a leak.

Manifest traversal starts from each dedicated entry. `initialJavascript` follows static imports; `reachableJavascript` also follows optional dynamic feature imports. CSS and emitted assets are separate; shared chunks count once per entry. Gzip is a per-file compression estimate, not this server's wire encoding. Font subsets load lazily: emitted footprint is not actual transfer. Actual startup resource transfer/encoded sizes are separate. Both entries include representative form and overlay components, not intrinsic library package sizes.

## Profiles and interpretation

Separate profiles cover bulk/typing at the largest row count and overlays. Samples map through production source maps; native animation-call parents are recorded. Browser DOM events run inside one evaluation, excluding Playwright actionability work. Verification remains in traces and must be classified as harness cost. Profile CPU totals/synthetic event timings are excluded from measured results.

The predeclared threshold is a 20% median gap exceeding between-trial variation. Compare per-trial medians/ranges by scenario; overlapping ranges/frame-bound proxies do not establish a winner. Report absolute differences and relevant user-facing paths, with version/workload limits.

## Artifacts

The comprehensive Ubuntu measurements are in [UBUNTU-01.md](./UBUNTU-01.md), with [normal-speed raw data](./ubuntu-01-results.json), the [4× CPU-throttled report](./UBUNTU-01-CPU4X.md) and [raw data](./ubuntu-01-cpu4x-results.json), and the [CSS-motion-disabled overlay control](./ubuntu-01-css-motion-off-results.json). [keyboard-stress.json](./keyboard-stress.json) records the separate local functional preflight, not Ubuntu timing evidence.

`schemaVersion: 2` stores `metadata`, `bundles`, `results`, `summaries`, `profiles`, and `failures`. Each result contains stack/row count/surface, startup, mount, interaction samples with kind/work count, lifecycle, retained-memory observations, and keyboard checks. Summaries aggregate trial medians/ranges; repeated interactions first reduce to each trial's median.

Historical Mac protocol-v1 results remain in [RESULTS.md](./RESULTS.md) and [results.json](./results.json). Their narrower harness cannot be directly combined with v2 measurements.
