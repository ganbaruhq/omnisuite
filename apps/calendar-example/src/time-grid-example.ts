import { UiSchema } from "@effect/ui";
import { BrowserHost, Html } from "@effect/ui/html";
import type { CalendarEventInput, EventProposal } from "@omnisuite/calendar-core";
import { declared, isArray, isObject, TimeGrid } from "@omnisuite/calendar-effect";
import {
  sampleCalendarEvents,
  sampleCalendarNow,
  sampleCalendarTimeZone,
} from "@omnisuite/calendar-sample-data/sample-calendar";
import { Cause, Effect, Fiber, Layer, Schema } from "effect";

const Message = UiSchema.TaggedEnum({
  Proposed: { proposal: declared<EventProposal>(isObject) },
});
const tones = new Map(sampleCalendarEvents.map((event) => [event.id, event.data?.tone]));
const Example = Html.component({
  name: "TimeGridExample",
  props: Schema.Struct({}),
  model: Schema.Struct({ events: declared<readonly CalendarEventInput[]>(isArray) }),
  message: Message,
}).make({
  init: () => ({ events: sampleCalendarEvents }),
  update: {
    Proposed: ($, { proposal }) =>
      $.evolve({
        events: $.model.events.map((event) =>
          event.id === proposal.eventId ? proposal.after : event,
        ),
      }),
  },
  view: (h, model) =>
    TimeGrid(h, {
      props: {
        events: model.events,
        now: sampleCalendarNow,
        timeZone: sampleCalendarTimeZone,
        anchor: sampleCalendarNow,
        editing: { snap: "PT15M", startEditable: true, durationEditable: true },
        eventTone: (event) => tones.get(event.id) ?? "primary",
      },
      onEmit: {
        Proposed: ({ proposal }) => Message.Proposed({ proposal }),
        RuleFailed: () => undefined,
      },
    }),
});

/** Mounts the shared calendar sample with page-owned, editable events. */
export function mountTimeGridExample(element: HTMLElement): () => void {
  const board: Layer.Layer<never> = BrowserHost.mount(Example, {}, element);
  const fiber = Effect.runFork(Layer.launch(board));
  fiber.addObserver((exit) => {
    if (exit._tag === "Failure" && !Cause.hasInterruptsOnly(exit.cause))
      console.error(Cause.pretty(exit.cause));
  });
  return () => {
    Effect.runFork(Fiber.interrupt(fiber));
  };
}
