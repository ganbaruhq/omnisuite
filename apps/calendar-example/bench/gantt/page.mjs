import { mountBoard } from "../../src/mount.ts";
import "../../src/styles.css";
import { dataset } from "./data.mjs";
const params = new URLSearchParams(location.search);
const input = dataset(Number(params.get("events") || 100), Number(params.get("rows") || 20));
const listeners = new Set();
let snapshot = { events: input.events, coverage: {} };
const queries = {
  getSnapshot: () => snapshot,
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  observe(window) {
    snapshot = {
      ...snapshot,
      coverage: { ...snapshot.coverage, [window.key]: { status: "loaded" } },
    };
    queueMicrotask(() => listeners.forEach((fn) => fn()));
    return () => {};
  },
  update(event) {
    snapshot = { ...snapshot, events: snapshot.events.map((e) => (e.id === event.id ? event : e)) };
    listeners.forEach((fn) => fn());
  },
};
window.bench = { proposals: [], input, queries, frames: [], longTasks: [], ready: false };
new PerformanceObserver((list) =>
  window.bench.longTasks.push(
    ...list.getEntries().map((e) => ({ start: e.startTime, duration: e.duration })),
  ),
).observe({ type: "longtask", buffered: true });
let last;
function frame(t) {
  if (last !== undefined) window.bench.frames.push({ t, ms: t - last });
  last = t;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
document.getElementById("root").className = "mx-auto max-w-6xl p-4";
window.bench.mountStart = performance.now();
mountBoard(
  document.getElementById("root"),
  {
    input,
    queries,
    anchor: "2026-10-26T12:00Z",
    now: "2026-10-28T09:30Z",
    editing: { snap: "PT15M", startEditable: true, resourceEditable: true, durationEditable: true },
    endless: true,
    stackCollapsed: true,
  },
  (p) => window.bench.proposals.push(p),
);
function check() {
  if (document.querySelector("[data-timeline-event]"))
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        window.bench.mountMs = performance.now() - window.bench.mountStart;
        window.bench.ready = true;
      }),
    );
  else requestAnimationFrame(check);
}
check();
