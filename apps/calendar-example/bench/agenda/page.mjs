import { BrowserHost } from "@effect/ui/html";
import { Agenda } from "../../../../packages/calendar-effect/src/agenda.ts";
import { Cause, Effect, Layer } from "effect";
import { generate, anchor, timeZone } from "./data.mjs";
import "../../src/styles.css";
const params = new URLSearchParams(location.search);
const count = Number(params.get("count") || 1000);
const selectedView = params.get("view");
const view = selectedView === "month" || selectedView === "week" ? selectedView : "year";
const events = generate(count);
window.bench = { count, errors: [], longTasks: [], ready: false };
new PerformanceObserver((list) =>
  window.bench.longTasks.push(
    ...list.getEntries().map((e) => ({ start: e.startTime, duration: e.duration })),
  ),
).observe({ type: "longtask", buffered: true });
const root = document.getElementById("root");
const observer = new MutationObserver(() => {
  if (!root.querySelector("[data-event-id]")) return;
  observer.disconnect();
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      window.bench.mountMs = performance.now() - window.bench.mountStart;
      window.bench.ready = true;
    }),
  );
});
observer.observe(root, { subtree: true, childList: true });
window.bench.mountStart = performance.now();
/** @type {import("effect").Layer.Layer<never>} */
const board = BrowserHost.mount(
  Agenda,
  { events, now: "2026-06-15T05:00:00Z", anchor, timeZone, view, endless: false },
  root,
);
const fiber = Effect.runFork(Layer.launch(board));
fiber.addObserver((exit) => {
  if (exit._tag === "Failure" && !Cause.hasInterruptsOnly(exit.cause)) {
    window.bench.errors.push(Cause.pretty(exit.cause));
    console.error(Cause.pretty(exit.cause));
  }
});
