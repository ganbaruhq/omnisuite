import { decodeTimelineResult } from "@omnisuite/calendar-core";
import { describe, expect, it } from "vite-plus/test";
import {
  extendedNavigation,
  extendedViewOf,
  instantOffsetOf,
  navigationViewOf,
  noExtent,
  rangeTextOf,
  steppedAnchor,
  type TimelineNavigation,
} from "./navigation.js";

// The day scale shows a week of days from the anchor's own day.
const week: TimelineNavigation = { anchor: "2026-10-26T12:00Z", preset: "day", timeZone: "UTC" };

const viewOf = (navigation: TimelineNavigation) => {
  const view = navigationViewOf(navigation);
  if (view._tag !== "Success") throw new Error("invalid navigation");
  return view.success;
};

const timelineOf = (navigation: TimelineNavigation) => {
  const result = decodeTimelineResult({ ...viewOf(navigation), resources: [], events: [] });
  if (result._tag !== "Success") throw new Error("invalid timeline");
  return result.success;
};

describe("timeline navigation", () => {
  it("shows the week of days that begins on the anchor's day", () => {
    expect(rangeTextOf(viewOf(week))).toBe("26 Oct 2026 – 1 Nov 2026");
  });

  it("names one day when the range is a single day", () => {
    expect(rangeTextOf(viewOf({ ...week, anchor: "2026-10-28T00:00Z", preset: "hour" }))).toBe(
      "28 Oct 2026",
    );
  });

  it("steps to the window after and back to the one it left", () => {
    const next = { ...week, anchor: steppedAnchor(week, 1) };
    expect(rangeTextOf(viewOf(next))).toBe("2 Nov 2026 – 8 Nov 2026");
    const back = { ...next, anchor: steppedAnchor(next, -1) };
    expect(viewOf(back).range).toEqual(viewOf(week).range);
  });

  it("steps by the length of the day in the zone shown", () => {
    // Clocks go back in New York on 1 November 2026, so that week is an hour longer.
    const newYork = { ...week, timeZone: "America/New_York" };
    const next = { ...newYork, anchor: steppedAnchor(newYork, 1) };
    expect(rangeTextOf(viewOf(next))).toBe("2 Nov 2026 – 8 Nov 2026");
  });

  it("stays where it is when the navigation is invalid", () => {
    const invalid = { ...week, timeZone: "Nowhere/Land" };
    expect(navigationViewOf(invalid)._tag).toBe("Failure");
    expect(steppedAnchor(invalid, 1)).toBe(invalid.anchor);
  });
});

describe("a timeline without end", () => {
  const extendedOf = (
    navigation: TimelineNavigation,
    extent: { before: number; after: number },
  ) => {
    const view = extendedViewOf(navigation, extent);
    if (view._tag !== "Success") throw new Error("invalid navigation");
    return view.success;
  };

  it("is the anchored window alone until it grows", () => {
    const view = extendedOf(week, noExtent);
    expect(view.range).toEqual(viewOf(week).range);
    expect(view.windows).toEqual([viewOf(week).range]);
  });

  it("covers the windows before and after as one range, a window apiece", () => {
    const view = extendedOf(week, { before: 1, after: 2 });
    expect(rangeTextOf(view)).toBe("19 Oct 2026 – 15 Nov 2026");
    expect(view.windows).toHaveLength(4);
    expect(view.windows[1]).toEqual(viewOf(week).range);
    // Each window is the one the arrows would lead to.
    expect(view.windows[2]).toEqual(viewOf({ ...week, anchor: steppedAnchor(week, 1) }).range);
    expect(view.windows[0]!.end).toBe(view.windows[1]!.start);
  });

  it("grows by a window on the side the viewer reached", () => {
    const model = { ...week, ...noExtent };
    expect(extendedNavigation(model, "end")).toEqual({ anchor: week.anchor, before: 0, after: 1 });
    expect(extendedNavigation(model, "start")).toEqual({
      anchor: week.anchor,
      before: 1,
      after: 0,
    });
  });

  it("lets go of the furthest window on the other side once it is full", () => {
    const full = { ...week, before: 1, after: 1 };
    expect(extendedNavigation(full, "end", { maxWindows: 3 })).toEqual({
      anchor: week.anchor,
      before: 0,
      after: 2,
    });
  });

  it("moves its anchor when every window is on the side the viewer reached", () => {
    const full = { ...week, before: 0, after: 2 };
    const next = extendedNavigation(full, "end", { maxWindows: 3 });
    expect(next).toEqual({ anchor: steppedAnchor(week, 1), before: 0, after: 2 });
    expect(extendedOf({ ...week, ...next }, next).range.start).toBe(viewOf(week).range.end);
  });

  it("fails as the navigation does", () => {
    expect(extendedViewOf({ ...week, timeZone: "Nowhere/Land" }, noExtent)._tag).toBe("Failure");
  });
});

describe("instantOffsetOf", () => {
  const timeline = timelineOf(week);

  it("places a moment inside its own slot", () => {
    // Wednesday is the third of seven days; 12:00 is half way through it.
    expect(instantOffsetOf(timeline, "2026-10-28T12:00Z")).toBeCloseTo((2.5 / 7) * 100);
    expect(instantOffsetOf(timeline, "2026-10-26T00:00Z")).toBe(0);
  });

  it("is undefined outside the range and for text that is not a moment", () => {
    expect(instantOffsetOf(timeline, "2026-11-02T00:00Z")).toBeUndefined();
    expect(instantOffsetOf(timeline, "2026-10-25T23:59Z")).toBeUndefined();
    expect(instantOffsetOf(timeline, "soon")).toBeUndefined();
  });
});
