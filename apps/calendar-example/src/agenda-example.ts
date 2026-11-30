import { BrowserHost } from "@effect/ui/html";
import { Agenda } from "@omnisuite/calendar-effect";
import {
  sampleCalendarEvents,
  sampleCalendarNow,
  sampleCalendarTimeZone,
} from "@omnisuite/calendar-sample-data/sample-calendar";
import { Cause, Effect, Fiber, Layer } from "effect";

const tones = new Map(sampleCalendarEvents.map((event) => [event.id, event.data?.tone]));

export function mountAgendaExample(element: HTMLElement): () => void {
  const board: Layer.Layer<never> = BrowserHost.mount(
    Agenda,
    {
      events: sampleCalendarEvents,
      now: sampleCalendarNow,
      timeZone: sampleCalendarTimeZone,
      // Shows the "Infinite scroll" switch, off to begin with.
      endless: false,
      eventTone: (event) => tones.get(event.id) ?? "primary",
    },
    element,
  );
  const fiber = Effect.runFork(Layer.launch(board));
  fiber.addObserver((exit) => {
    if (exit._tag === "Failure" && !Cause.hasInterruptsOnly(exit.cause))
      console.error(Cause.pretty(exit.cause));
  });
  return () => {
    Effect.runFork(Fiber.interrupt(fiber));
  };
}
