import { describe, expect, it } from "vite-plus/test";
import type { CalendarEventInput } from "./event.js";
import { decodeTimelineResult } from "./timeline.js";
import { timeGridLayout, type TimeGridOptions } from "./time-grid.js";

const event = (id: string, start: string, end: string): CalendarEventInput => ({
  id,
  title: id,
  resourceIds: ["calendar"],
  start,
  end,
});
function layout(
  events: readonly CalendarEventInput[],
  options: Partial<Omit<TimeGridOptions, "events">> = {},
) {
  const result = decodeTimelineResult({
    range: { start: "2026-01-01T00:00Z", end: "2027-01-01T00:00Z" },
    slotDuration: "P1D",
    resources: [],
    events,
  });
  if (result._tag === "Failure") throw result.failure;
  return timeGridLayout({
    events: result.success.events,
    anchor: "2026-10-28",
    timeZone: "UTC",
    view: "week",
    ...options,
  });
}
describe("time grid", () => {
  it("keeps a minimum drawing height for a short event just before midnight", () => {
    const grid = layout([event("late", "2026-10-28T23:45Z", "2026-10-29T00:00Z")], { view: "day" });
    expect(grid.days[0]?.placements[0]).toMatchObject({ offset: 1425, span: 30 });
    expect(grid.days[0]?.placements[0]?.end.toString()).toBe("2026-10-29T00:00:00Z");
  });
  it("shows a Monday week, custom week start, or a single day", () => {
    expect(layout([]).days.map((day) => day.date.toString())).toEqual([
      "2026-10-26",
      "2026-10-27",
      "2026-10-28",
      "2026-10-29",
      "2026-10-30",
      "2026-10-31",
      "2026-11-01",
    ]);
    expect(layout([]).title).toBe("26 Oct 2026 – 1 Nov 2026");
    expect(layout([], { weekStart: 7 }).days[0]?.date.toString()).toBe("2026-10-25");
    expect(layout([], { view: "day" }).title).toBe("28 Oct 2026");
    expect(() => layout([], { weekStart: 0 })).toThrow(RangeError);
  });
  it("places by minute, keeps short events readable and accounts for their drawn overlap", () => {
    const grid = layout(
      [
        event("short", "2026-10-28T09:00Z", "2026-10-28T09:15Z"),
        event("next", "2026-10-28T09:20Z", "2026-10-28T10:00Z"),
        event("adjacent", "2026-10-28T10:00Z", "2026-10-28T11:00Z"),
      ],
      { view: "day" },
    );
    expect(
      grid.days[0]?.placements.map(({ offset, span, column, columnCount }) => ({
        offset,
        span,
        column,
        columnCount,
      })),
    ).toEqual([
      { offset: 540, span: 30, column: 0, columnCount: 2 },
      { offset: 560, span: 40, column: 1, columnCount: 2 },
      { offset: 600, span: 60, column: 0, columnCount: 1 },
    ]);
  });
  it("uses cluster columns and widens over consecutive free columns to the right", () => {
    const events = [
      event("long", "2026-10-28T09:00Z", "2026-10-28T12:00Z"),
      event("early", "2026-10-28T09:00Z", "2026-10-28T10:00Z"),
      event("third", "2026-10-28T09:00Z", "2026-10-28T09:30Z"),
      event("wide", "2026-10-28T10:00Z", "2026-10-28T11:00Z"),
    ];
    const grid = layout(events, { view: "day" });
    expect(grid.days[0]?.placements.find((piece) => piece.event.id === "wide")).toMatchObject({
      column: 1,
      columnCount: 3,
      columnSpan: 2,
    });
    expect(layout([...events].reverse(), { view: "day" })).toEqual(grid);
  });
  it("splits overnight events at local midnight and omits half-open range boundaries", () => {
    const grid = layout([
      event("overnight", "2026-10-25T23:00Z", "2026-10-27T02:00Z"),
      event("before", "2026-10-25T20:00Z", "2026-10-26T00:00Z"),
      event("after", "2026-11-02T00:00Z", "2026-11-02T02:00Z"),
    ]);
    const pieces = grid.days.flatMap((day) => day.placements);
    expect(pieces).toHaveLength(2);
    expect(pieces[0]).toMatchObject({
      dayIndex: 0,
      offset: 0,
      span: 1440,
      startsBefore: true,
      endsAfter: true,
    });
    expect(pieces[1]).toMatchObject({
      dayIndex: 1,
      offset: 0,
      span: 120,
      startsBefore: true,
      endsAfter: false,
    });
    expect(pieces[0]?.event).toBe(pieces[1]?.event);
  });
  it("spans all-day bars in reusable lanes, clipped at both edges", () => {
    const grid = layout([
      event("whole", "2026-10-24T00:00Z", "2026-11-04T00:00Z"),
      event("first", "2026-10-26T00:00Z", "2026-10-28T00:00Z"),
      event("next", "2026-10-28T00:00Z", "2026-10-29T00:00Z"),
    ]);
    expect(grid.allDay.map(({ event: item, ...box }) => ({ id: item.id, ...box }))).toEqual([
      { id: "whole", offset: 0, span: 7, lane: 0, startsBefore: true, endsAfter: true },
      { id: "first", offset: 0, span: 2, lane: 1, startsBefore: false, endsAfter: false },
      { id: "next", offset: 2, span: 1, lane: 1, startsBefore: false, endsAfter: false },
    ]);
    expect(grid.allDayLaneCount).toBe(2);
    expect(grid.days.flatMap((day) => day.placements)).toEqual([]);
  });
  it("classifies all-day and splits dates in the display time zone", () => {
    const grid = layout(
      [
        event("local-day", "2026-10-27T17:00Z", "2026-10-28T17:00Z"),
        event("local-night", "2026-10-28T16:30Z", "2026-10-28T18:00Z"),
      ],
      { view: "day", timeZone: "Asia/Ho_Chi_Minh" },
    );
    expect(grid.allDay[0]?.event.id).toBe("local-day");
    expect(grid.days[0]?.placements[0]).toMatchObject({ offset: 1410, span: 30, endsAfter: true });
  });
  it("uses DST-safe local day boundaries and keeps repeated clock intervals positive", () => {
    const spring = layout(
      [
        event("spring-day", "2026-03-08T05:00Z", "2026-03-09T04:00Z"),
        event("spring-hour", "2026-03-08T06:30Z", "2026-03-08T07:30Z"),
      ],
      { anchor: "2026-03-08", view: "day", timeZone: "America/New_York" },
    );
    expect(spring.days[0]?.start.until(spring.days[0].end).total("hours")).toBe(23);
    expect(spring.allDay[0]?.span).toBe(1);
    expect(spring.days[0]?.placements[0]).toMatchObject({
      offset: 90,
      span: 120,
      timeLabel: "01:30 – 03:30",
    });
    const fall = layout([event("fold", "2026-11-01T05:30Z", "2026-11-01T06:30Z")], {
      anchor: "2026-11-01",
      view: "day",
      timeZone: "America/New_York",
    });
    expect(fall.days[0]?.start.until(fall.days[0].end).total("hours")).toBe(25);
    expect(fall.days[0]?.placements[0]).toMatchObject({ offset: 90, span: 60 });
  });
});
