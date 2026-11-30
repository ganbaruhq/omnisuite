import { Temporal } from "temporal-polyfill";
import type { CalendarEvent } from "./event.js";

/**
 * Whether an event covers whole days in `timeZone`: it starts and ends at a local midnight.
 * A calendar view draws such an event along the top of its days rather than by the hour. The
 * same event may be all-day in one zone and not in another, since its instants do not move.
 */
export function isAllDay(event: Pick<CalendarEvent, "start" | "end">, timeZone: string) {
  const atMidnight = (instant: Temporal.Instant) => {
    const moment = instant.toZonedDateTimeISO(timeZone);
    return moment.equals(moment.startOfDay());
  };
  return (
    Temporal.Instant.compare(event.start, event.end) < 0 &&
    atMidnight(event.start) &&
    atMidnight(event.end)
  );
}
