# UI stack benchmark — 2026-12-04

> Historical Mac protocol-v1 microbenchmark. See [UBUNTU-01.md](./UBUNTU-01.md) for the comprehensive, tuned Ubuntu comparison. Reproduce this older harness by checking out commit `cb92a74`; these absolute times cannot be combined with protocol v2.

Effect UI updated the controlled form's DOM faster in this workload. Mount results are inconclusive, and the paint proxy shows no measurable advantage.

| Metric                              |         React + UI SDK | Effect UI inside React |
| ----------------------------------- | ---------------------: | ---------------------: |
| Mount → verified DOM                |  12.90 ms (6.30–27.40) |   6.40 ms (3.90–11.50) |
| Mount → two-frame paint proxy       | 30.50 ms (27.60–37.50) | 26.90 ms (23.10–31.00) |
| Bulk update → verified DOM          |   7.85 ms (6.50–10.10) |    2.15 ms (1.50–2.45) |
| Bulk update → two-frame paint proxy | 30.50 ms (29.70–31.60) | 31.40 ms (30.70–31.85) |

Values are the median and range across seven alternating runs per side. Action values summarize each run's median of ten real pointer interactions. One warmup per side was discarded. Each bulk update changes all 50 names and 50 checkbox states.

The DOM-update difference is 5.70 ms, or about 73% less elapsed time for Effect in this specific bulk-edit operation. Its per-run ranges do not overlap. The mount ranges overlap substantially. The two-frame paint proxy is governed by animation-frame scheduling and overlaps between sides; the DOM difference did not shorten this proxy. These numbers do not establish that one stack makes the app generally faster.

## Configuration and evidence

- Apple M4, 10 CPU cores; Chromium 156.0.8078.4, headless, 1280×900, reduced motion.
- Node v25.5.0; production Vite+ 1.7.0 build, minified, source maps enabled.
- React and React DOM 19.3.1 on both sides.
- UI SDK React/core 0.1.0-beta.24.
- Effect 4.1.6; `@effect/ui` and `@effect/ui-kit` preview commit `dec1ca9f98b9ab7687cd962bf70e488607239fa3`.
- Both use OmniSuite's styled Button, Input and Checkbox, the shared recipes/theme, and the same controlled state and layout. Effect includes mounting through the React effect host.
- Checkbox indicators remain mounted and hide when unchecked on both sides. An initial diagnostic exposed different defaults; the React wrapper was tuned before the final run. UI SDK still performs presence work when checked state changes.
- All 100 control values/states and row counts were checked at mount and after every action. Zero browser exceptions, console errors, failed page responses, assertion failures or timeouts.
- Builds/tests were paused during measurement. User applications remained running. Load was 6.42/8.25/8.06 before the measured run, 9.87/8.97/8.35 after profiling. Earlier process inspection showed IntelliJ, Orca and Edge activity. Pair order alternated to reduce drift; this was not an idle-machine test.

## Limiter

Separate CPU profiles used 50 additional bulk updates per side, excluded from the timing table. Browser DOM events were dispatched inside one page evaluation, so Playwright's actionability checks were outside the sampled region. Profiles were mapped to production source files.

The native side spends main-thread CPU in UI SDK's presence processing and React adapter/commit work. The final profile attributes about 28% of non-idle samples to native `getAnimations`, 19% to `@ui-sdk/react/dist/use-primitive.js`, and 15% to `react-dom-client.production.js`. Recorded native-call parents resolve to `@ui-sdk/core/dist/foundation/motion/presence.js` (`animateIn`/`whenFinished`), confirming that this is component work rather than Playwright's animation checks.

Effect's profile attributes about 24% to `View.js`, 13% to the Effect UI kernel, and 25% to garbage collection. GC varied substantially between diagnostic profiles, so aggregate profile CPU totals are not a benchmark result. Both paths still perform view reconciliation and DOM writes; neither can become arbitrarily faster by removing only one helper. The shared two-frame wait limits the paint proxy.

The conclusion applies to this 50-row input/checkbox update, with these versions. It excludes downloads/module parsing, SSR/hydration, large tables, single-field typing, overlays, tool calls, and memory use. A broader adoption decision needs representative app flows.

## Reproduce

See [README.md](./README.md). [results.json](./results.json) contains all 140 measured action samples, mount samples, source-mapped profile summaries and native animation-call parents.

Verification: standalone benchmark TypeScript check and `node --check run.mjs` passed; production build passed; both-side smoke passed. Initial IDE inspections reported no warnings/errors for the five code files; the final `main.ts` inspection passed, but the final `run.mjs` inspection timed out twice with no findings, so that inspection remains incomplete. Build emits existing `use client` directive warnings when bundling for the browser.
