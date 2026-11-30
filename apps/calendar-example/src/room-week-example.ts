import { UiSchema } from "@effect/ui";
import { BrowserHost, Html } from "@effect/ui/html";
import { rangeTextOf } from "@omnisuite/calendar-effect";
import { GanttNavigation, GanttToolbar } from "@omnisuite/calendar-effect/gantt";
import {
  ResourceWeekBoard,
  steppedWeek,
  weekRangeOf,
} from "@omnisuite/calendar-effect/resource-week";
import { sampleTimeline } from "@omnisuite/calendar-sample-data/sample-timeline";
import { Cause, Effect, Fiber, Layer, Schema } from "effect";
import { timeOf } from "./board";

// The hostel's rooms a week at a time: a row for each room and a column for each day, with the
// stays drawn over the days they touch. The week fills the width; the arrows move it.

const now = "2026-10-28T09:30Z";
const timeZone = "UTC";

const Message = UiSchema.TaggedEnum({
  ClickedPrevious: {},
  ClickedNext: {},
  ClickedToday: {},
});

const RoomWeek = Html.component({
  name: "RoomWeek",
  props: Schema.Struct({}),
  model: Schema.Struct({ anchor: Schema.String }),
  message: Message,
}).make({
  init: () => ({ anchor: now }),
  update: {
    ClickedPrevious: ($) => $.set({ anchor: steppedWeek($.model.anchor, -1, timeZone) }),
    ClickedNext: ($) => $.set({ anchor: steppedWeek($.model.anchor, 1, timeZone) }),
    ClickedToday: ($) => $.set({ anchor: now }),
  },
  view: (h, model) =>
    h.section
      .attr("aria-labelledby", "room-week-title")
      .class("mx-auto flex max-w-6xl flex-col overflow-hidden rounded-xl border bg-card shadow-xs")
      .children(
        h.div.class("p-4").children(
          GanttToolbar(h, {
            title: "Rooms by week",
            titleId: "room-week-title",
            description: rangeTextOf({ range: weekRangeOf(model.anchor, timeZone), timeZone }),
            controls: [
              GanttNavigation(h, {
                onToday: Message.ClickedToday(),
                onPrevious: Message.ClickedPrevious(),
                onNext: Message.ClickedNext(),
              }),
            ],
          }),
        ),
        ResourceWeekBoard(h, {
          anchor: model.anchor,
          timeZone,
          resources: sampleTimeline.resources,
          events: sampleTimeline.events,
          label: "Rooms by week",
          resourceHeader: "Room",
          eventLabel: ({ event }, zone) =>
            `${event.title}, ${timeOf(event.start, zone)} – ${timeOf(event.end, zone)}`,
          eventTone: (event) => (event.data?.kind === "maintenance" ? "warning" : "primary"),
          now,
          class: "max-h-[60vh] rounded-none border-x-0 border-b-0",
        }),
      ),
});

export function mountRoomWeekExample(element: HTMLElement): () => void {
  const board: Layer.Layer<never> = BrowserHost.mount(RoomWeek, {}, element);
  const fiber = Effect.runFork(Layer.launch(board));
  fiber.addObserver((exit) => {
    if (exit._tag === "Failure" && !Cause.hasInterruptsOnly(exit.cause))
      console.error(Cause.pretty(exit.cause));
  });
  return () => {
    Effect.runFork(Fiber.interrupt(fiber));
  };
}
