import { UiSchema } from "@effect/ui";
import { BrowserHost, Html } from "@effect/ui/html";
import { TimeGrid, declared, isArray, isObject } from "@omnisuite/calendar-effect";
import { timeGridLayout } from "@omnisuite/calendar-core";
import { Cause, Effect, Layer, Schema } from "effect";
import { generate, decoded, geometry, anchor, now, timeZone } from "./data.mjs";
import "../../src/styles.css";
const query = new URLSearchParams(location.search);
const count = Number(query.get("count") ?? 100);
const density = query.get("density") === "dense" ? "dense" : "typical";
const view = query.get("view") === "day" ? "day" : "week";
const events = generate(count, density);
const Message = UiSchema.TaggedEnum({ Proposed: { proposal: declared(isObject) } });
globalThis.bench = {
  count,
  density,
  view,
  proposals: [],
  frames: [],
  longTasks: [],
  inputs: [],
  mutations: 0,
  ready: false,
};
const b = globalThis.bench;
new PerformanceObserver((list) =>
  b.longTasks.push(...list.getEntries().map((e) => ({ start: e.startTime, duration: e.duration }))),
).observe({ type: "longtask", buffered: true });
let lastFrame;
function frame(t) {
  if (lastFrame !== undefined) b.frames.push({ at: t, duration: t - lastFrame });
  lastFrame = t;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
for (const type of ["pointerdown", "pointermove", "pointerup", "keydown", "click", "wheel"])
  document.addEventListener(
    type,
    () => {
      const start = performance.now();
      requestAnimationFrame(() =>
        requestAnimationFrame(() =>
          b.inputs.push({ type, start, duration: performance.now() - start }),
        ),
      );
    },
    true,
  );
const Example = Html.component({
  name: "TimeGridBenchmark",
  props: Schema.Struct({}),
  model: Schema.Struct({ events: declared(isArray) }),
  message: Message,
}).make({
  init: () => ({ events }),
  update: {
    Proposed: ($, { proposal }) => {
      b.proposals.push(proposal);
      return $.evolve({
        events: $.model.events.map((event) =>
          event.id === proposal.eventId ? proposal.after : event,
        ),
      });
    },
  },
  view: (h, model) =>
    TimeGrid(h, {
      props: {
        events: model.events,
        now,
        anchor,
        timeZone,
        view,
        editing: { snap: "PT15M", startEditable: true, durationEditable: true },
      },
      onEmit: {
        Proposed: ({ proposal }) => Message.Proposed({ proposal }),
        RuleFailed: () => undefined,
      },
    }),
});
b.auditGeometry = () =>
  geometry(
    timeGridLayout({ events: decoded(events), anchor, timeZone, view, minEventMinutes: 40 }),
  );
b.mountStart = performance.now();
const root = document.getElementById("root");
const observer = new MutationObserver(() => {
  b.mutations++;
  if (!b.ready && root.querySelector("[data-time-grid-event]")) {
    b.ready = true;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        b.mountMs = performance.now() - b.mountStart;
        b.painted = true;
      }),
    );
  }
});
observer.observe(root, { childList: true, subtree: true, attributes: true });
const fiber = Effect.runFork(Layer.launch(BrowserHost.mount(Example, {}, root)));
fiber.addObserver((exit) => {
  if (exit._tag === "Failure") b.error = Cause.pretty(exit.cause);
});
