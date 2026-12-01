# Gantt benchmark

Run from the submodule's `apps/calendar-example` directory:

```sh
pnpm exec vp build --config bench/gantt/vite.config.mjs
node bench/gantt/run.mjs --build-core
node bench/gantt/core-run.mjs
node bench/gantt/run.mjs
node bench/gantt/validate.mjs
node bench/gantt/report.mjs
```

Results: `/tmp/bench/gantt-report.md`, `/tmp/bench/gantt-results.json`, core raw results and CDP CPU profiles alongside them. Browser and core runners acquire the shared atomic lock, mark `owner-gantt`, and release their own lock in `finally`. Do not run a second Gantt runner simultaneously. Each runner respects a five-minute cooldown after a Gantt lock release; acquisition retries every twenty seconds.

The browser matrix covers 100, 1000 and 10000 events crossed with 20, 200 and 2000 tree rows, five fresh pages per configuration. Node also covers 50000 events, five warmups and 30 recorded iterations. Browser 50000 is optional and omitted to keep lock occupancy within fifteen minutes. The driver aborts starting another page after thirteen minutes. A smoke run is `node bench/gantt/run.mjs --smoke`; it is for development and does not acquire the measurement lock.

Data uses a seeded PRNG and Temporal. The production page reuses the example's real FrontDesk and mountBoard, with PT15M editing, endless scrolling and collapsed stacks. Its immediate in-memory query adapter isolates layout and browser behavior from backend delay.

Inspect raw `proposalDelta`, `errors`, collapsed event counts and scroll widths before accepting timings. Double-rAF response and rAF frame intervals are proxies, not compositor presentation timestamps. Profiles run separately from timing samples. See report for limitations.

If the browser driver reaches its lock budget, run `node bench/gantt/run.mjs --resume` to continue completed samples in another lock window.

The validation pass uses five fresh pages per configuration to confirm collapsed stacks and measure Today after navigating to the next week first.

Added files: data.mjs, index.html, page.mjs, vite.config.mjs, core.mjs, core-run.mjs, run.mjs, report.mjs, validate.mjs, README.md.
