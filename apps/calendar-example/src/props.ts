import type { Component } from "@effect/ui";
import { FrontDesk, type SampleEvent } from "./front-desk";
import {
  lazyServerEvents,
  lazyServerResources,
  sampleEditing,
  sampleTimeline,
} from "@omnisuite/calendar-sample-data/sample-timeline";
import {
  createSampleFetch,
  createWindowQueries,
} from "@omnisuite/calendar-sample-data/window-queries";
import {
  createResourceQueries,
  createSampleResourceFetch,
} from "@omnisuite/calendar-sample-data/resource-queries";

export type BoardProps = Component.Props<typeof FrontDesk>;

export function frontDeskProps(): BoardProps {
  return {
    input: sampleTimeline,
    queries: createWindowQueries(
      createSampleFetch(sampleTimeline.events, { failUntilRetry: "2026-11-02T00:00" }),
    ),
    editing: sampleEditing,
    now: sampleNow,
  };
}

export function housekeepingProps(): BoardProps {
  return {
    title: "Housekeeping",
    input: { resources: [], events: lazyServerEvents },
    queries: createWindowQueries(
      createSampleFetch(lazyServerEvents, { failUntilRetry: "2026-11-02T00:00" }),
    ),
    resourceQueries: createResourceQueries(
      createSampleResourceFetch(lazyServerResources, { pageSize: 5, failFirst: ["annex"] }),
    ),
    editing: sampleEditing,
    now: sampleNow,
  };
}

/** The sample stays are around 26 October 2026, so the example's "now" is a morning that week. */
const sampleNow = "2026-10-28T09:30Z";

const day = 86_400_000;
const monday = Date.parse("2026-10-26T12:00Z");

/**
 * A large hostel: `beds` beds, each with a stay every week for nine weeks either side of the
 * sample week. Only the rows in view are drawn, and scrolling to either end of the range shows
 * and loads the window beyond it.
 */
export function everyBedProps(beds = 600): BoardProps {
  const resources = Array.from({ length: beds }, (_, bed) => ({
    id: `bed-${bed + 1}`,
    title: `Bed ${bed + 1}`,
  }));
  const events = resources.flatMap(({ id }, bed) =>
    Array.from({ length: 19 }, (_, index): SampleEvent => {
      const week = index - 9;
      const start = monday + (week * 7 + (bed % 5)) * day;
      return {
        id: `${id}-week-${week}`,
        resourceIds: [id],
        title: `Guest ${bed + 1}.${index + 1}`,
        start: new Date(start).toISOString(),
        end: new Date(start + (2 + (bed % 3)) * day).toISOString(),
        data: { kind: bed % 11 === 0 ? "maintenance" : "stay" },
      };
    }),
  );
  return {
    title: "Every bed",
    input: { resources, events: [] },
    queries: createWindowQueries(createSampleFetch(events)),
    editing: sampleEditing,
    now: sampleNow,
    endless: true,
  };
}
