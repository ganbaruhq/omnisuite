import { describe, expect, it } from "vite-plus/test";
import { Temporal } from "temporal-polyfill";
import { agendaOf, agendaPeriodOf, stepAgendaAnchor, type AgendaView } from "./agenda.js";

const event = (id: string, start: string, end: string, title = id) => ({
  id,
  title,
  start: Temporal.Instant.from(start),
  end: Temporal.Instant.from(end),
});
const layout = (
  events: ReturnType<typeof event>[],
  anchor = "2026-10-28",
  view: AgendaView = "week",
  timeZone = "UTC",
) => agendaOf({ events, anchor: Temporal.PlainDate.from(anchor), view, timeZone });

describe("agenda", () => {
  it("names and steps each calendar period, including weeks across years", () => {
    const anchor = Temporal.PlainDate.from("2026-10-28");
    expect(agendaPeriodOf({ anchor, view: "week" }).title).toBe("26 Oct – 1 Nov 2026");
    expect(agendaPeriodOf({ anchor, view: "month" }).title).toBe("October 2026");
    expect(agendaPeriodOf({ anchor, view: "year" }).title).toBe("2026");
    expect(stepAgendaAnchor(anchor, "month", 1).toString()).toBe("2026-11-28");
    expect(stepAgendaAnchor(anchor, "year", -1).toString()).toBe("2025-10-28");
    expect(stepAgendaAnchor(anchor, "week", 1).toString()).toBe("2026-11-04");
    expect(
      agendaPeriodOf({ anchor: Temporal.PlainDate.from("2027-01-01"), view: "week" }).title,
    ).toBe("28 Dec 2026 – 3 Jan 2027");
    expect(agendaPeriodOf({ anchor, view: "week", weekStart: 7 }).start.toString()).toBe(
      "2026-10-25",
    );
    expect(() => agendaPeriodOf({ anchor, view: "week", weekStart: 0 })).toThrow(RangeError);
  });

  it("shows only occupied days and orders all-day, start, then title", () => {
    const result = layout([
      event("z", "2026-10-28T10:00Z", "2026-10-28T11:00Z", "Zebra"),
      event("a", "2026-10-28T10:00Z", "2026-10-28T11:00Z", "Alpha"),
      event("early", "2026-10-28T09:00Z", "2026-10-28T10:00Z"),
      event("day", "2026-10-28T00:00Z", "2026-10-29T00:00Z"),
    ]);
    expect(result.days).toHaveLength(1);
    expect(result.days[0]?.entries.map(({ event }) => event.id)).toEqual([
      "day",
      "early",
      "a",
      "z",
    ]);
    expect(result.days[0]?.entries.map(({ time }) => time)).toEqual([
      "all-day",
      "09:00 – 10:00",
      "10:00 – 11:00",
      "10:00 – 11:00",
    ]);
    expect(layout([]).days).toEqual([]);
  });

  it("repeats multi-day events with sensible first, middle and last times", () => {
    const result = layout([event("night", "2026-10-27T22:00Z", "2026-10-29T06:00Z")]);
    expect(result.days.map((day) => [day.date.toString(), day.entries[0]?.time])).toEqual([
      ["2026-10-27", "from 22:00"],
      ["2026-10-28", "all-day"],
      ["2026-10-29", "until 06:00"],
    ]);
    expect(result.days[0]?.entries[0]?.event).toBe(result.days[2]?.entries[0]?.event);
  });

  it("clips at the range and excludes exclusive midnight ends", () => {
    const result = layout([
      event("before", "2026-10-25T20:00Z", "2026-10-26T00:00Z"),
      event("cross", "2026-10-25T22:00Z", "2026-10-26T06:00Z"),
      event("last", "2026-11-01T22:00Z", "2026-11-02T00:00Z"),
      event("after", "2026-11-02T00:00Z", "2026-11-02T01:00Z"),
    ]);
    expect(
      result.days.map((day) => day.entries.map(({ event, time }) => [event.id, time])),
    ).toEqual([[["cross", "until 06:00"]], [["last", "from 22:00"]]]);
  });

  it("uses local dates and local midnights through short and long DST days", () => {
    for (const [anchor, start, end] of [
      ["2026-03-08", "2026-03-08T05:00Z", "2026-03-09T04:00Z"],
      ["2026-11-01", "2026-11-01T04:00Z", "2026-11-02T05:00Z"],
    ]) {
      const result = layout([event("day", start!, end!)], anchor, "month", "America/New_York");
      expect(result.days).toHaveLength(1);
      expect(result.days[0]?.date.toString()).toBe(anchor);
      expect(result.days[0]?.entries[0]).toMatchObject({ allDay: true, time: "all-day" });
    }
    const result = layout(
      [event("local", "2026-10-27T23:00Z", "2026-10-28T01:00Z")],
      "2026-10-28",
      "month",
      "Asia/Ho_Chi_Minh",
    );
    expect(result.days[0]?.date.toString()).toBe("2026-10-28");
    expect(result.days[0]?.entries[0]?.time).toBe("06:00 – 08:00");
  });

  it("groups a year into chronological months and keeps leap day", () => {
    const result = layout(
      [event("leap", "2024-02-29T00:00Z", "2024-03-02T00:00Z")],
      "2024-10-28",
      "year",
    );
    expect(result.days.map(({ monthLabel }) => monthLabel)).toEqual([
      "February 2024",
      "March 2024",
    ]);
  });
});
