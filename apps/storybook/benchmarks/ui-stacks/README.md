# React UI SDK vs Effect UI in React

This harness compares the repository's styled React components backed by UI SDK with the equivalent styled Effect UI components mounted inside a React `useEffect` host.

## Claim and decision rule

The intended claim is limited to a 50-row controlled collection form: whether one stack mounts or updates all 50 input and checkbox pairs faster. Before running, the threshold for a meaningful difference is a 20% median gap that exceeds between-run variation. Overlapping ranges or frame-bound paint results do not establish a winner. This is evidence for this workload, not a general ranking of the libraries.

Both sides use the same data, labels, layout classes, shared theme, and controlled input/checkbox values. Every update changes 50 names and 50 checkbox states. React updates state; Effect updates its schema model and view. Effect includes the React host mount cost. Neither side uses development mode or Storybook.

Checkbox indicators remain mounted and hide while unchecked on both sides. The shared indicator recipe has no transition. An initial diagnostic found UI SDK defaults were unmounting indicators and scanning their animations, unlike Effect UI. That configuration was corrected before the final comparison; its numbers are not the final result.

## Run

From `apps/storybook` in the shared packages repository:

```sh
pnpm exec tsc --noEmit -p benchmarks/ui-stacks/tsconfig.json
pnpm exec vp build --config benchmarks/ui-stacks/vite.config.ts
pnpm exec vp preview --config benchmarks/ui-stacks/vite.config.ts
```

In another terminal, from the same directory:

```sh
BENCH_SMOKE=1 node benchmarks/ui-stacks/run.mjs
node benchmarks/ui-stacks/run.mjs
```

The runner needs the existing Storybook `playwright` dependency and installed Chromium. No additional packages are needed. The default output is `/tmp/omnisuite-ui-stacks.json`; change `BENCH_OUTPUT` to keep another run. `BENCH_URL`, `BENCH_ROWS`, `BENCH_RUNS`, and `BENCH_ACTIONS` are configurable.

`BENCH_PROFILE_ONLY=1` reruns profiles while preserving the existing measured results at `BENCH_OUTPUT`. Profiles dispatch browser DOM events without Playwright actionability checks inside the sampled region.

## Measurement

- One discarded warmup per side, then seven paired runs with pair order alternated.
- Mount DOM time starts immediately before `createRoot`/render after the stack module has loaded. It ends when a MutationObserver sees all 50 rows. Every input value and checkbox state is then checked.
- Mount paint time includes those checks and two animation frames, allowing a rendering opportunity. It is a paint proxy, not a measured pixel presentation timestamp.
- Action DOM time starts at a real Playwright pointer-down on Update all and ends when its revision output changes. Every row is checked before the next action.
- Action paint time uses the same two-frame proxy. Ten actions per run; the report compares per-run medians.
- Profiles are collected in separate, unreported runs of 50 actions per side. Chrome CPU samples are mapped through the production source maps and grouped by source file.
- Browser exceptions, console errors, failed page responses, wrong row counts, wrong field values, wrong checkbox states, and timeouts fail the run.
- Downloads, module parsing, cold navigation, SSR, hydration, tooltips, dialogs, and network/API work are outside the measured region. Shared CSS and fonts are identical; bundle sizes are not a comparison result.

Run on an idle machine where possible. Record machine load and concurrent work. The runner captures load and core count at the end, but coordination before starting remains necessary.
