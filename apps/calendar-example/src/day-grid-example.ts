import { UiSchema } from "@effect/ui";
import { BrowserHost, Html } from "@effect/ui/html";
import { DayGrid } from "@omnisuite/calendar-effect";
import type { CalendarEventInput, EventProposal } from "@omnisuite/calendar-core";
import {
  sampleCalendarEvents,
  sampleCalendarNow,
  sampleCalendarTimeZone,
} from "@omnisuite/calendar-sample-data/sample-calendar";
import { Cause, Effect, Fiber, Layer, Schema } from "effect";

const Events = Schema.declare((input): input is readonly CalendarEventInput[] =>
  Array.isArray(input),
);
const Message = UiSchema.TaggedEnum({
  Proposed: {
    proposal: Schema.declare(
      (input): input is EventProposal => typeof input === "object" && input !== null,
    ),
  },
});

const Example = Html.component({
  name: "DayGridExample",
  props: Schema.Struct({}),
  model: Schema.Struct({ events: Events }),
  message: Message,
}).make({
  init: () => ({ events: sampleCalendarEvents }),
  update: {
    Proposed: ($, { proposal }) =>
      $.set({
        events: $.model.events.map((event) =>
          event.id === proposal.eventId ? proposal.after : event,
        ),
      }),
  },
  view: (h, model) =>
    DayGrid(h, {
      props: {
        events: model.events,
        now: sampleCalendarNow,
        timeZone: sampleCalendarTimeZone,
        editing: { snap: "PT15M", startEditable: true, durationEditable: true },
        eventTone: (event) =>
          sampleCalendarEvents.find((sample) => sample.id === event.id)?.data?.tone ?? "primary",
      },
      onEmit: (event) =>
        event._tag === "Proposed" ? Message.Proposed({ proposal: event.proposal }) : undefined,
    }),
});

/** The page accepts each proposal and supplies the updated events to the calendar. */
export function mountDayGridExample(element: HTMLElement): () => void {
  const board = BrowserHost.mount(Example, {}, element);
  const fiber = Effect.runFork(Layer.launch(board));
  fiber.addObserver((exit) => {
    if (exit._tag === "Failure" && !Cause.hasInterruptsOnly(exit.cause))
      console.error(Cause.pretty(exit.cause));
  });
  return () => {
    Effect.runFork(Fiber.interrupt(fiber));
  };
}
