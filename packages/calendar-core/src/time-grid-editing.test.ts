import { expect, it } from "vite-plus/test";
import { Temporal } from "temporal-polyfill";
import { decodeEditingResult, type EditingInput } from "./editing.js";
import { decodeTimelineResult } from "./timeline.js";
import {
  evaluateTimeGridEdit,
  timeGridKeyShift,
  timeGridPointerShift,
  type TimeGridEdit,
} from "./time-grid-editing.js";
import { timeGridLayout } from "./time-grid.js";

const piece = { startsBefore: false, endsAfter: false };
function setup(
  start = "2026-10-26T09:00Z",
  end = "2026-10-26T10:00Z",
  timeZone = "UTC",
  options: Partial<EditingInput> = {},
) {
  const decoded = decodeTimelineResult({
    range: { start: "2026-10-24T00:00Z", end: "2026-11-05T00:00Z" },
    slotDuration: "P1D",
    timeZone,
    resources: [
      { id: "r", title: "R" },
      { id: "s", title: "S" },
    ],
    events: [{ id: "e", resourceIds: ["r", "s"], title: "Event", start, end }],
  });
  const editing = decodeEditingResult({
    snap: "PT15M",
    startEditable: true,
    durationEditable: true,
    ...options,
  });
  if (decoded._tag === "Failure" || editing._tag === "Failure") throw new Error("Invalid fixture");
  const event = decoded.success.events[0]!;
  return { timeline: decoded.success, editing: editing.success, event };
}
function evaluate(edit: TimeGridEdit, fixture = setup(), clipped = piece) {
  return evaluateTimeGridEdit(fixture.timeline, fixture.editing, fixture.event, edit, clipped);
}
function after(result: ReturnType<typeof evaluate>) {
  if (result.status === "unavailable") throw new Error("Expected proposal");
  return result.proposal.after;
}

it("moves in wall time and across days, snaps, preserves duration and resources", () => {
  const result = evaluate({ operation: "move", days: 1, minutes: 38 });
  expect(result.status).toBe("allowed");
  expect(after(result)).toMatchObject({
    start: "2026-10-27T09:45:00Z",
    end: "2026-10-27T10:45:00Z",
    resourceIds: ["r", "s"],
  });
  expect(evaluate({ operation: "move", days: 0, minutes: 3 }).status).toBe("unchanged");
});

it("moves a day one way and minutes the other", () => {
  const back = evaluate({ operation: "move", days: -1, minutes: 30 });
  expect(back.status === "allowed" && back.proposal.after.start).toBe("2026-10-25T09:30:00Z");
  const forward = evaluate({ operation: "move", days: 1, minutes: -30 });
  expect(forward.status === "allowed" && forward.proposal.after.start).toBe(
    "2026-10-27T08:30:00Z",
  );
});

it("resizes either edge, snaps and clamps before the opposite edge", () => {
  expect(after(evaluate({ operation: "resize", edge: "end", days: 0, minutes: 22 })).end).toBe(
    "2026-10-26T10:15:00Z",
  );
  expect(after(evaluate({ operation: "resize", edge: "start", days: 0, minutes: 30 })).start).toBe(
    "2026-10-26T09:30:00Z",
  );
  expect(after(evaluate({ operation: "resize", edge: "start", days: 0, minutes: 200 })).start).toBe(
    "2026-10-26T09:45:00Z",
  );
});

it("splits a moved preview across midnight", () => {
  const result = after(evaluate({ operation: "move", days: 0, minutes: 870 }));
  const layout = timeGridLayout({
    events: [
      {
        ...setup().event,
        start: Temporal.Instant.from(result.start),
        end: Temporal.Instant.from(result.end),
      },
    ],
    anchor: "2026-10-26",
    view: "week",
    timeZone: "UTC",
  });
  const pieces = layout.days.flatMap((day) => day.placements);
  expect(pieces.map((item) => item.timeLabel)).toEqual(["23:30 – 24:00", "00:00 – 00:30"]);
  expect(pieces.map((item) => [item.startsBefore, item.endsAfter])).toEqual([
    [false, true],
    [true, false],
  ]);
});

it("keeps the wall clock when moving onto a DST day", () => {
  const fixture = setup("2026-10-31T13:00Z", "2026-10-31T14:00Z", "America/New_York");
  const result = after(evaluate({ operation: "move", days: 1, minutes: 0 }, fixture));
  expect(result.start).toBe("2026-11-01T14:00:00Z");
  expect(result.end).toBe("2026-11-01T15:00:00Z");
});

it("keeps all-day length in calendar days across DST and resizes by days", () => {
  const fixture = setup("2026-10-31T04:00Z", "2026-11-01T04:00Z", "America/New_York");
  expect(after(evaluate({ operation: "move", days: 1, minutes: 300 }, fixture))).toMatchObject({
    start: "2026-11-01T04:00:00Z",
    end: "2026-11-02T05:00:00Z",
  });
  expect(
    after(evaluate({ operation: "resize", edge: "end", days: 1, minutes: 0 }, fixture)).end,
  ).toBe("2026-11-02T05:00:00Z");
  expect(
    after(evaluate({ operation: "resize", edge: "start", days: -1, minutes: 0 }, fixture)).start,
  ).toBe("2026-10-30T04:00:00Z");
});

it("uses shared rules, including rejected results and thrown rules", () => {
  expect(
    evaluate(
      { operation: "move", days: 1, minutes: 0 },
      setup(undefined, undefined, "UTC", { allow: () => false }),
    ),
  ).toMatchObject({ status: "rejected", rule: "allow" });
  expect(
    evaluate(
      { operation: "resize", edge: "end", days: 0, minutes: 15 },
      setup(undefined, undefined, "UTC", {
        allow: () => {
          throw new Error("Rule");
        },
      }),
    ),
  ).toMatchObject({ status: "rejected", rule: "allow", error: expect.any(Error) });
});

it("refuses clipped resize edges and stays read-only without editing", () => {
  expect(
    evaluate({ operation: "resize", edge: "start", days: 0, minutes: 15 }, setup(), {
      startsBefore: true,
      endsAfter: false,
    }).status,
  ).toBe("unavailable");
  expect(
    evaluate({ operation: "resize", edge: "end", days: 0, minutes: 15 }, setup(), {
      startsBefore: false,
      endsAfter: true,
    }).status,
  ).toBe("unavailable");
  const fixture = setup();
  expect(
    evaluateTimeGridEdit(
      fixture.timeline,
      undefined,
      fixture.event,
      { operation: "move", days: 1, minutes: 0 },
      piece,
    ).status,
  ).toBe("unavailable");
});

it("maps pointer and keyboard coordinates to the same wall-clock shifts", () => {
  expect(
    timeGridPointerShift({ startDay: 1, day: 2, startMinute: 540, minute: 580, allDay: false }),
  ).toEqual({ days: 1, minutes: 40 });
  expect(
    timeGridPointerShift({ startDay: 1, day: 2, startMinute: 540, minute: 580, allDay: true }),
  ).toEqual({ days: 1, minutes: 0 });
  const at = Temporal.ZonedDateTime.from("2026-10-26T09:00[UTC]");
  expect(timeGridKeyShift("ArrowDown", false, setup().editing, at)).toEqual({
    days: 0,
    minutes: 15,
  });
  expect(timeGridKeyShift("ArrowRight", false, setup().editing, at)).toEqual({
    days: 1,
    minutes: 0,
  });
  expect(
    timeGridPointerShift({ startDay: 0, day: 0, startMinute: 1460, minute: 1460, allDay: false }),
  ).toEqual({ days: 0, minutes: 0 });
  expect(
    timeGridKeyShift(
      "ArrowDown",
      false,
      setup(undefined, undefined, "UTC", { snap: "P1M" }).editing,
      at,
    ),
  ).toEqual({ days: 31, minutes: 0 });
});

it("keeps an all-day event all-day when the zone skips midnight", () => {
  const start = Temporal.PlainDate.from("2026-09-06")
    .toZonedDateTime("America/Santiago")
    .toInstant();
  const end = Temporal.PlainDate.from("2026-09-07").toZonedDateTime("America/Santiago").toInstant();
  const fixture = setup(start.toString(), end.toString(), "America/Santiago");
  const result = after(evaluate({ operation: "move", days: 1, minutes: 0 }, fixture));
  expect(Temporal.Instant.from(result.start).toZonedDateTimeISO("America/Santiago").hour).toBe(0);
  expect(result.end).toBe("2026-09-08T03:00:00Z");
});
