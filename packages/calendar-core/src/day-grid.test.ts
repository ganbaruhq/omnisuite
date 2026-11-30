import { describe, expect, it } from "vite-plus/test";
import { dayGrid, type DayGridInput } from "./day-grid.js";

const event = (id: string, start: string, end: string) => ({
  id,
  title: id,
  start,
  end,
  resourceIds: ["calendar"],
});
const input = (overrides: Partial<DayGridInput> = {}): DayGridInput => ({
  events: [],
  anchor: "2026-10-28",
  timeZone: "UTC",
  view: "month",
  ...overrides,
});

describe("dayGrid", () => {
  it("covers whole weeks, mutes adjacent months and marks today in the display zone", () => {
    const layout = dayGrid(input({ now: "2026-10-28T00:00Z" }));
    expect(layout.title).toBe("October 2026");
    expect(layout.start.toString()).toBe("2026-09-28");
    expect(layout.end.toString()).toBe("2026-11-02");
    expect(layout.weeks).toHaveLength(5);
    expect(layout.weeks[0]?.days[0]?.outsideMonth).toBe(true);
    expect(
      layout.weeks
        .flatMap((week) => week.days)
        .filter((day) => day.today)
        .map((day) => day.date.toString()),
    ).toEqual(["2026-10-28"]);
    expect(dayGrid(input({ weekStart: 7 })).start.toString()).toBe("2026-09-27");
  });

  it("splits bars at week and range edges without changing lanes; midnight ends are exclusive", () => {
    const layout = dayGrid(
      input({
        events: [
          event("long", "2026-09-27T00:00Z", "2026-10-07T00:00Z"),
          event("second", "2026-10-02T00:00Z", "2026-10-07T00:00Z"),
          event("overnight", "2026-10-04T22:00Z", "2026-10-05T02:00Z"),
        ],
      }),
    );
    const first = layout.weeks[0]?.placements;
    const second = layout.weeks[1]?.placements;
    expect(
      first?.map(({ event, offset, span, lane, startsBefore, endsAfter }) => [
        event.id,
        offset,
        span,
        lane,
        startsBefore,
        endsAfter,
      ]),
    ).toEqual([
      ["long", 0, 7, 0, true, true],
      ["second", 4, 3, 1, false, true],
      ["overnight", 6, 1, 2, false, true],
    ]);
    expect(
      second?.map(({ event, span, lane, startsBefore, endsAfter }) => [
        event.id,
        span,
        lane,
        startsBefore,
        endsAfter,
      ]),
    ).toEqual([
      ["long", 2, 0, true, false],
      ["second", 2, 1, true, false],
      ["overnight", 1, 2, true, false],
    ]);
  });

  it("orders bars before timed events and counts overflow independently for each day", () => {
    const events = [
      event("early", "2026-10-26T08:00Z", "2026-10-26T09:00Z"),
      event("bar", "2026-10-26T00:00Z", "2026-10-28T00:00Z"),
      event("late", "2026-10-26T10:00Z", "2026-10-26T11:00Z"),
      event("tuesday", "2026-10-27T10:00Z", "2026-10-27T11:00Z"),
    ];
    const layout = dayGrid(input({ events, monthLaneLimit: 2 }));
    const week = layout.weeks.at(-1);
    expect(week?.days[0]?.events.map((item) => item.event.id)).toEqual(["bar", "early", "late"]);
    expect(week?.days.map((day) => day.hiddenCount)).toEqual([1, 0, 0, 0, 0, 0, 0]);
    const full = dayGrid(input({ events, view: "week", monthLaneLimit: 2 }));
    expect(full.weeks[0]?.days.every((day) => day.hiddenCount === 0)).toBe(true);
    expect(full.weeks[0]?.laneCount).toBe(3);
    expect(dayGrid(input({ events: [...events].reverse() })).weeks.at(-1)?.placements).toEqual(
      dayGrid(input({ events })).weeks.at(-1)?.placements,
    );
  });

  it("uses local days over DST and includes timed events across midnight as bars", () => {
    const layout = dayGrid(
      input({
        anchor: "2026-11-01",
        timeZone: "America/New_York",
        view: "week",
        now: "2026-11-02T03:00Z",
        events: [
          event("dst", "2026-10-31T00:00-04:00", "2026-11-02T00:00-05:00"),
          event("night", "2026-10-30T23:00-04:00", "2026-10-31T01:00-04:00"),
          event("midnight-end", "2026-10-29T22:00-04:00", "2026-10-30T00:00-04:00"),
        ],
      }),
    );
    expect(
      layout.weeks[0]?.placements.map(({ event, offset, span, allDay, bar }) => [
        event.id,
        offset,
        span,
        allDay,
        bar,
      ]),
    ).toEqual([
      ["night", 4, 2, false, true],
      ["dst", 5, 2, true, true],
      ["midnight-end", 3, 1, false, false],
    ]);
    expect(layout.weeks[0]?.days[6]?.today).toBe(true);
    expect(layout.weeks[0]?.days[5]?.events.find((item) => item.event.id === "night")?.time).toBe(
      "00:00",
    );
    expect(layout.weeks[0]?.days.every((day) => !day.outsideMonth)).toBe(true);
  });

  it("gives list and week the same range and events, with an empty week supported", () => {
    const week = dayGrid(input({ view: "week" }));
    const list = dayGrid(input({ view: "list" }));
    expect(list.title).toBe("26 Oct 2026 – 1 Nov 2026");
    expect(list.weeks).toEqual(week.weeks);
    expect(list.weeks[0]?.placements).toEqual([]);
  });

  it("rejects invalid dates, zones, week starts, lane limits and event intervals", () => {
    for (const overrides of [
      { anchor: "invalid" },
      { timeZone: "Mars/Olympus" },
      { weekStart: 0 },
      { monthLaneLimit: 0 },
      { events: [event("backward", "2026-10-28T12:00Z", "2026-10-28T11:00Z")] },
    ])
      expect(() => dayGrid(input(overrides))).toThrow();
  });
});
