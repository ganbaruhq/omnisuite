import type { CalendarEvent, TimelinePreset, TimelineSlot } from "@omnisuite/calendar-core";
import type { GanttWords } from "@omnisuite/calendar-effect/gantt";

// What the hostel's board says and how wide it draws each scale. The markup and the classes are
// `GanttBoard`'s; this is only what belongs to the example.

/** The time zones the toolbar offers. */
export const timeZones = ["UTC", "Asia/Ho_Chi_Minh", "America/New_York"] as const;

/** The least width of one slot at each scale. */
export const slotWidth: Record<TimelinePreset, string> = {
  hour: "4.5rem",
  day: "8rem",
  week: "9rem",
  month: "6rem",
};

// The board asks for every card's text each time it draws, and the text of an event that has
// not changed is the same: it is kept with the event, for each time zone.
const kept = new WeakMap<object, Map<string, string>>();
const keeping = (owner: object, key: string, make: () => string) => {
  let texts = kept.get(owner);
  if (!texts) kept.set(owner, (texts = new Map()));
  let text = texts.get(key);
  if (text === undefined) texts.set(key, (text = make()));
  return text;
};

export const timeOf = (instant: CalendarEvent["start"], timeZone: string) =>
  keeping(instant, `time:${timeZone}`, () =>
    instant.toZonedDateTimeISO(timeZone).toLocaleString("en-GB", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }),
  );

/** The days an event spans, such as "24 – 27 Oct", for the quiet end of its card. */
export function stayText(event: Pick<CalendarEvent, "start" | "end">, timeZone: string) {
  return keeping(event, `stay:${timeZone}`, () => stayTextOf(event, timeZone));
}

function stayTextOf(event: Pick<CalendarEvent, "start" | "end">, timeZone: string) {
  const start = event.start.toZonedDateTimeISO(timeZone);
  const end = event.end.toZonedDateTimeISO(timeZone);
  if (start.toPlainDate().equals(end.toPlainDate()))
    return `${start.toLocaleString("en-GB", { hour: "2-digit", minute: "2-digit" })} – ${end.toLocaleString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
  const month = (moment: typeof start) => moment.toLocaleString("en-GB", { month: "short" });
  return start.month === end.month && start.year === end.year
    ? `${start.day} – ${end.day} ${month(end)}`
    : `${start.day} ${month(start)} – ${end.day} ${month(end)}`;
}

/** Saturday and Sunday, which the day scale shades. */
export const isWeekend = (slot: TimelineSlot) => slot.start.dayOfWeek >= 6;

/** The text of an axis slot: a line that names the date and one for the time or unit. */
export function slotLabel(
  preset: TimelinePreset,
  slot: TimelineSlot,
  previous: TimelineSlot | undefined,
) {
  const { start } = slot;
  switch (preset) {
    case "hour":
      return {
        top:
          !previous || !previous.start.toPlainDate().equals(start.toPlainDate())
            ? start.toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short" })
            : "",
        bottom: start.toLocaleString("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          ...(slot.repeated && { timeZoneName: "short" }),
        }),
      };
    case "day":
      return {
        top: start.toLocaleString("en-GB", { weekday: "short" }),
        bottom: String(start.day),
      };
    case "week":
      return {
        top: "Week of",
        bottom: start.toLocaleString("en-GB", { day: "numeric", month: "short" }),
      };
    case "month":
      return {
        top: String(start.year),
        bottom: start.toLocaleString("en-GB", { month: "short" }),
      };
  }
}

/** The board's sentences that name the hostel's own things. */
export const words: Partial<GanttWords> = {
  windowEmpty: "No stays or maintenance in this window.",
  listLoading: "Loading rooms…",
  listLoadingMore: "Loading more rooms…",
  listEmpty: "There are no rooms to show.",
  listFailed: "Could not load more rooms. What is loaded is still shown.",
};
