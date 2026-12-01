import type { CalendarEventInput } from "@omnisuite/calendar-core";

export type CalendarTone = "primary" | "success" | "warning" | "destructive" | "muted";

export type SampleCalendarEvent = CalendarEventInput<{ tone: CalendarTone }>;

/** The one resource every event of the sample calendar belongs to: a calendar has no rows. */
export const sampleCalendarId = "calendar";

/** The moment the calendar examples treat as now, and the time zone they are written for. */
export const sampleCalendarNow = "2026-10-28T09:30Z";
export const sampleCalendarTimeZone = "UTC";

const event = (
  id: string,
  title: string,
  start: string,
  end: string,
  tone: CalendarTone = "primary",
): SampleCalendarEvent => ({
  id,
  resourceIds: [sampleCalendarId],
  title,
  start,
  end,
  data: { tone },
});

/**
 * A team's calendar around the week of 26 October 2026, for the views that have no resource
 * rows: the time grid, the month grid and the agenda. It has events by the hour, some that
 * overlap, some that cross midnight, and all-day events of one and of several days (those that
 * start and end at midnight in UTC). A few lie in other months, for the views that show a year.
 */
export const sampleCalendarEvents: readonly SampleCalendarEvent[] = [
  // All-day, one day and several.
  event("conference", "Product conference", "2026-10-26T00:00Z", "2026-10-29T00:00Z", "success"),
  event("release", "Release day", "2026-10-28T00:00Z", "2026-10-29T00:00Z", "warning"),
  event("holiday", "Office closed", "2026-10-31T00:00Z", "2026-11-01T00:00Z", "muted"),
  event("offsite", "Team offsite", "2026-11-04T00:00Z", "2026-11-07T00:00Z", "success"),
  // By the hour, in the week of 26 October.
  event("standup-mon", "Standup", "2026-10-26T09:00Z", "2026-10-26T09:30Z"),
  event("planning", "Sprint planning", "2026-10-26T10:00Z", "2026-10-26T12:00Z"),
  event("lunch-mon", "Lunch with Ana", "2026-10-26T12:30Z", "2026-10-26T13:30Z", "muted"),
  event("standup-tue", "Standup", "2026-10-27T09:00Z", "2026-10-27T09:30Z"),
  event("design", "Design review", "2026-10-27T10:00Z", "2026-10-27T11:30Z", "warning"),
  // These three overlap, so a time grid draws them side by side.
  event("interview", "Interview: backend", "2026-10-27T14:00Z", "2026-10-27T15:30Z"),
  event("one-on-one", "1:1 with Sam", "2026-10-27T14:30Z", "2026-10-27T15:00Z", "success"),
  event("vendor", "Vendor call", "2026-10-27T15:00Z", "2026-10-27T16:00Z", "muted"),
  event("standup-wed", "Standup", "2026-10-28T09:00Z", "2026-10-28T09:30Z"),
  event("deploy", "Deploy window", "2026-10-28T11:00Z", "2026-10-28T13:00Z", "destructive"),
  event("retro", "Retrospective", "2026-10-28T15:00Z", "2026-10-28T16:00Z"),
  event("standup-thu", "Standup", "2026-10-29T09:00Z", "2026-10-29T09:30Z"),
  event("workshop", "Workshop", "2026-10-29T13:00Z", "2026-10-29T17:00Z", "warning"),
  // Crosses midnight: one event over two days, by the hour.
  event("on-call", "On-call handover", "2026-10-29T22:00Z", "2026-10-30T02:00Z", "destructive"),
  event("standup-fri", "Standup", "2026-10-30T09:00Z", "2026-10-30T09:30Z"),
  event("demo", "Demo", "2026-10-30T16:00Z", "2026-10-30T17:00Z", "success"),
  // The weeks around it, for the month grid and the lists.
  event("kickoff", "Quarter kickoff", "2026-10-19T10:00Z", "2026-10-19T11:30Z"),
  event("dentist", "Dentist", "2026-10-21T08:00Z", "2026-10-21T09:00Z", "muted"),
  event("review", "Budget review", "2026-10-22T14:00Z", "2026-10-22T15:00Z", "warning"),
  event("board", "Board meeting", "2026-11-02T10:00Z", "2026-11-02T12:00Z", "destructive"),
  event("training", "Security training", "2026-11-03T13:00Z", "2026-11-03T15:00Z"),
  event("webinar", "Customer webinar", "2026-11-10T16:00Z", "2026-11-10T17:00Z", "success"),
  event("audit", "Audit", "2026-11-12T09:00Z", "2026-11-13T17:00Z", "warning"),
  // Many on one day, so a month cell has more than it can show.
  event("busy-1", "Hiring sync", "2026-11-05T09:00Z", "2026-11-05T09:30Z"),
  event("busy-2", "Roadmap", "2026-11-05T10:00Z", "2026-11-05T11:00Z", "warning"),
  event("busy-3", "Support review", "2026-11-05T11:30Z", "2026-11-05T12:00Z", "muted"),
  event("busy-4", "Pairing", "2026-11-05T13:00Z", "2026-11-05T15:00Z"),
  event("busy-5", "Town hall", "2026-11-05T16:00Z", "2026-11-05T17:00Z", "success"),
  // Other months of the year.
  event("summit", "Engineering summit", "2026-03-16T00:00Z", "2026-03-19T00:00Z", "success"),
  event("midyear", "Mid-year review", "2026-06-15T09:00Z", "2026-06-15T12:00Z", "warning"),
  event("launch", "Launch", "2026-09-08T10:00Z", "2026-09-08T11:00Z", "destructive"),
  event("party", "Year-end party", "2026-12-18T18:00Z", "2026-12-18T23:00Z", "success"),
];
