import { UiSchema } from "@effect/ui";
import { BrowserHost, Html } from "@effect/ui/html";
import { DayGrid } from "../../../../packages/calendar-effect/src/day-grid.ts";
import { Cause, Effect, Layer, Schema } from "effect";
import { generate, now } from "./data.mjs";
import "../../src/styles.css";
window.bench = { longTasks: [], frames: [], proposals: [], ready: false, inputs: [] };
new PerformanceObserver((l) =>
  window.bench.longTasks.push(
    ...l.getEntries().map((e) => ({ start: e.startTime, duration: e.duration })),
  ),
).observe({ type: "longtask", buffered: true });
for (const type of ["click", "keydown", "pointerdown", "pointermove", "pointerup", "wheel"])
  document.addEventListener(
    type,
    () => {
      const sample = { type, start: performance.now() };
      window.bench.inputs.push(sample);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => (sample.ms = performance.now() - sample.start)),
      );
    },
    { capture: true, passive: true },
  );
let last;
function frame(t) {
  if (last) window.bench.frames.push({ t, dt: t - last });
  last = t;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
const params = new URLSearchParams(location.search);
const count = Number(params.get("n") || 100);
const events = generate(count, Number(params.get("density") || 0.7));
const Message = UiSchema.TaggedEnum({ Proposed: { proposal: Schema.Unknown } });
const Example = Html.component({
  name: "BenchDayGrid",
  props: Schema.Struct({}),
  model: Schema.Struct({ events: Schema.Unknown }),
  message: Message,
}).make({
  init: () => ({ events }),
  update: {
    Proposed: ($, { proposal }) => {
      window.bench.proposals.push(proposal);
      return $.set({
        events: $.model.events.map((e) => (e.id === proposal.eventId ? proposal.after : e)),
      });
    },
  },
  view: (h, m) =>
    DayGrid(h, {
      props: {
        events: m.events,
        now,
        timeZone: "UTC",
        anchor: "2026-11-16",
        view: params.get("view") || "month",
        editing: { snap: "PT15M", startEditable: true, durationEditable: true },
      },
      onEmit: (e) =>
        e._tag === "Proposed" ? Message.Proposed({ proposal: e.proposal }) : undefined,
    }),
});
window.bench.mountStart = performance.now();
const fiber = Effect.runFork(
  Layer.launch(BrowserHost.mount(Example, {}, document.getElementById("root"))),
);
fiber.addObserver((exit) => {
  if (exit._tag === "Failure") console.error(Cause.pretty(exit.cause));
});
function ready() {
  if (document.querySelector("[data-day-grid-event], [data-day-grid-list]"))
    requestAnimationFrame(() => {
      window.bench.mountMs = performance.now() - window.bench.mountStart;
      window.bench.ready = true;
    });
  else requestAnimationFrame(ready);
}
requestAnimationFrame(ready);
