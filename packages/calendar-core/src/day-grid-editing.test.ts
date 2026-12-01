import { describe, expect, it } from "vite-plus/test";
import { Temporal } from "temporal-polyfill";
import { dayGrid, type DayGridInput } from "./day-grid.js";
import {
  dayGridDateAt,
  dayGridDaysBetween,
  dayGridKeyAction,
  dayGridTimeline,
  evaluateDayGridEdit,
  type DayGridEditRequest,
} from "./day-grid-editing.js";
import {
  decodeEditingResult,
  resizableEdgesOf,
  type EditingInput,
  type Editing,
  type EditEvaluation,
  type EventProposal,
} from "./editing.js";

const base: DayGridInput = {
  anchor: "2026-10-28",
  view: "month",
  timeZone: "UTC",
  events: [
    {
      id: "event",
      resourceIds: ["a", "b"],
      title: "Event",
      start: "2026-10-30T09:12:34.123Z",
      end: "2026-11-02T11:12:34.123Z",
    },
  ],
};
const options = (input: Partial<EditingInput> = {}): Editing => {
  const result = decodeEditingResult({
    snap: "PT15M",
    startEditable: true,
    durationEditable: true,
    ...input,
  });
  if (result._tag === "Failure") throw result.failure;
  return result.success;
};
const evaluate = (request: DayGridEditRequest, input = base, editing = options()): EditEvaluation =>
  evaluateDayGridEdit(dayGridTimeline(input, dayGrid(input)), editing, request);
const proposal = (request: DayGridEditRequest, input = base): EventProposal => {
  const result = evaluate(request, input);
  if (result.status === "unavailable") throw new Error(result.reason);
  return result.proposal;
};

describe("day-grid editing", () => {
  it("moves across a week row with its exact time, elapsed duration and resources", () => {
    const changed = proposal({ operation: "move", eventId: "event", days: -7 });
    expect(changed.after.start).toBe("2026-10-23T09:12:34.123Z");
    expect(changed.after.end).toBe("2026-10-26T11:12:34.123Z");
    expect(changed.after.resourceIds).toEqual(["a", "b"]);
    expect(changed.sourceResourceId).toBe(changed.targetResourceId);
    const preview = dayGrid({ ...base, events: [changed.after] });
    const rows = preview.weeks.filter((week) => week.placements.length);
    expect(rows).toHaveLength(2);
    expect(rows[0]?.placements[0]?.endsAfter).toBe(true);
    expect(rows[1]?.placements[0]?.startsBefore).toBe(true);
  });

  it("moves across a month edge without snapping away the time of day", () => {
    const changed = proposal({ operation: "move", eventId: "event", days: 2 });
    expect(changed.after.start).toBe("2026-11-01T09:12:34.123Z");
    expect(changed.after.end).toBe("2026-11-04T11:12:34.123Z");
    expect(dayGridDaysBetween("2026-10-30", "2026-11-01")).toBe(2);
  });

  it.each(["start", "end"] as const)(
    "resizes the %s by whole days and keeps the other endpoint",
    (edge) => {
      const changed = proposal({ operation: "resize", edge, eventId: "event", days: 1 });
      expect(changed.edge).toBe(edge);
      expect(changed.after.start).toBe(
        edge === "start" ? "2026-10-31T09:12:34.123Z" : changed.before.start,
      );
      expect(changed.after.end).toBe(
        edge === "end" ? "2026-11-03T11:12:34.123Z" : changed.before.end,
      );
    },
  );

  it.each(["start", "end"] as const)(
    "clamps the %s before crossing the opposite endpoint",
    (edge) => {
      const changed = proposal({
        operation: "resize",
        edge,
        eventId: "event",
        days: edge === "start" ? 100 : -100,
      });
      expect(
        Temporal.Instant.compare(
          Temporal.Instant.from(changed.after.start),
          Temporal.Instant.from(changed.after.end),
        ),
      ).toBe(-1);
      expect(changed.after[edge]).not.toBe(changed.before[edge]);
    },
  );

  it("keeps the start's local clock time and elapsed length when the moved span contains DST", () => {
    const input: DayGridInput = {
      ...base,
      timeZone: "America/New_York",
      events: [
        {
          id: "event",
          title: "DST",
          resourceIds: ["a"],
          start: "2026-10-29T09:12:34.123-04:00",
          end: "2026-10-31T11:12:34.123-04:00",
        },
      ],
    };
    const changed = proposal({ operation: "move", eventId: "event", days: 2 }, input);
    const start = Temporal.Instant.from(changed.after.start);
    const end = Temporal.Instant.from(changed.after.end);
    expect(start.toZonedDateTimeISO(input.timeZone).toPlainTime().toString()).toBe("09:12:34.123");
    expect(start.toZonedDateTimeISO(input.timeZone).toPlainDate().toString()).toBe("2026-10-31");
    expect(end.epochNanoseconds - start.epochNanoseconds).toBe(
      Temporal.Instant.from(changed.before.end).epochNanoseconds -
        Temporal.Instant.from(changed.before.start).epochNanoseconds,
    );
  });

  it("keeps all-day spans at local midnight over DST", () => {
    const input: DayGridInput = {
      ...base,
      timeZone: "America/New_York",
      events: [
        {
          id: "event",
          title: "All day",
          resourceIds: ["a"],
          start: "2026-10-29T00:00-04:00",
          end: "2026-10-31T00:00-04:00",
        },
      ],
    };
    const changed = proposal({ operation: "move", eventId: "event", days: 2 }, input);
    expect(changed.after.start).toBe("2026-10-31T04:00:00Z");
    expect(changed.after.end).toBe("2026-11-02T05:00:00Z");
  });

  it("rejects constraints, overlap and allow through the shared evaluator", () => {
    const request = { operation: "move", eventId: "event", days: 1 } as const;
    expect(evaluate(request, base, options({ allow: () => false }))).toMatchObject({
      status: "rejected",
      rule: "allow",
    });
    expect(
      evaluate(
        request,
        base,
        options({ constraint: { start: base.events[0]!.start, end: base.events[0]!.end } }),
      ),
    ).toMatchObject({ status: "rejected", rule: "constraint" });
    const input = {
      ...base,
      events: [
        ...base.events,
        {
          id: "other",
          title: "Other",
          resourceIds: ["b"],
          start: "2026-11-02T00:00Z",
          end: "2026-11-03T00:00Z",
          overlap: false,
        },
      ],
    };
    expect(evaluate(request, input)).toMatchObject({ status: "rejected", rule: "overlap" });
    const error = new Error("rule");
    expect(
      evaluate(
        request,
        base,
        options({
          allow: () => {
            throw error;
          },
        }),
      ),
    ).toMatchObject({ status: "rejected", rule: "allow", error });
  });

  it("does not edit without permissions or editing, and leaves zero-day gestures unchanged", () => {
    const request = { operation: "move", eventId: "event", days: 0 } as const;
    const timeline = dayGridTimeline(base, dayGrid(base));
    expect(evaluateDayGridEdit(timeline, undefined, request)).toMatchObject({
      status: "unavailable",
    });
    expect(
      evaluate(request, base, options({ startEditable: false, resourceEditable: true })),
    ).toMatchObject({ status: "unavailable" });
    expect(evaluate(request)).toMatchObject({ status: "unchanged" });
  });

  it("offers handles only at actual ends, including week and visible-range clipping", () => {
    const layout = dayGrid({
      ...base,
      events: [
        {
          id: "event",
          title: "Clipped",
          resourceIds: ["a"],
          start: "2026-09-26T00:00Z",
          end: "2026-11-04T00:00Z",
        },
      ],
    });
    for (const item of layout.weeks.flatMap((week) => week.placements))
      expect(resizableEdgesOf(item, true)).toEqual({ start: false, end: false });
    const rows = dayGrid(base).weeks.flatMap((week) => week.placements);
    expect(rows.map((item) => resizableEdgesOf(item, true))).toEqual([{ start: true, end: false }]);
  });

  it("hit-tests another week and rejects points outside every day", () => {
    const cells = [
      { date: "2026-10-31", left: 0, right: 100, top: 100, bottom: 200 },
      { date: "2026-11-02", left: 0, right: 100, top: 200, bottom: 300 },
    ];
    expect(dayGridDateAt({ x: 50, y: 250 }, cells)).toBe("2026-11-02");
    expect(dayGridDateAt({ x: 100, y: 250 }, cells)).toBeUndefined();
  });

  it("maps arrows to days and weeks and modifiers to the start or end", () => {
    const key = {
      key: "ArrowDown",
      alt: false,
      shift: false,
      ctrl: false,
      meta: false,
      editable: false,
      composing: false,
    };
    expect(dayGridKeyAction(key)).toEqual({ kind: "step", days: 7 });
    expect(dayGridKeyAction({ ...key, key: "ArrowRight", alt: true })).toEqual({
      kind: "step",
      days: 1,
      edge: "start",
    });
    expect(dayGridKeyAction({ ...key, key: "ArrowLeft", shift: true })).toEqual({
      kind: "step",
      days: -1,
      edge: "end",
    });
    expect(dayGridKeyAction({ ...key, composing: true })).toBeUndefined();
  });
});
