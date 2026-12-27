import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import { capacityLayout, type CapacityEvent, type CapacityResource } from "./capacity.ts";
import { CapacityTimeline, type CapacityTimelineProps } from "./index.ts";
import { dropOf, movingOf } from "./use-capacity-drag.ts";

const day = {
  start: "2026-12-14T08:00+07:00",
  end: "2026-12-14T18:00+07:00",
  slotDuration: "PT1H",
  timeZone: "Asia/Ho_Chi_Minh",
};
const event = (id: string, from: string, to: string, resourceIds = ["zoom"]): CapacityEvent => ({
  id,
  title: `Class ${id}`,
  resourceIds,
  start: `2026-12-14T${from}+07:00`,
  end: `2026-12-14T${to}+07:00`,
});
const split = (capacity: number | undefined, events: readonly CapacityEvent[]) => {
  const resource: CapacityResource = {
    id: "zoom",
    title: "Zoom",
    ...(capacity !== undefined && { capacity }),
  };
  const row = capacityLayout({ ...day, resources: [resource], events })!.rows[0]!;
  const lanes = (of: typeof row.within) =>
    of.placements.map((item) => `${item.event.id}@${item.lane}`);
  return { peak: row.peak, within: lanes(row.within), overflow: lanes(row.overflow) };
};

describe("capacityLayout", () => {
  it("moves events that start while the resource is full to the overflow", () => {
    expect(
      split(2, [
        event("a", "09:00", "11:00"),
        event("b", "09:30", "10:30"),
        event("c", "10:00", "12:00"),
        event("d", "10:15", "11:00"),
      ]),
    ).toEqual({ peak: 4, within: ["a@0", "b@1"], overflow: ["c@0", "d@1"] });
  });

  it("frees a slot at the exclusive end and holds none for an event over the limit", () => {
    expect(
      split(1, [
        event("a", "09:00", "10:00"),
        event("over", "09:30", "12:00"),
        event("b", "10:00", "11:00"),
      ]),
    ).toEqual({ peak: 2, within: ["a@0", "b@0"], overflow: ["over@0"] });
  });

  it("gives slots to events that start together in input order", () => {
    const events = [event("z", "09:00", "10:00"), event("a", "09:00", "10:00")];
    expect(split(1, events)).toMatchObject({ within: ["z@0"], overflow: ["a@0"] });
  });

  it("never overflows without a limit and always does with a limit of zero", () => {
    const events = [event("a", "09:00", "10:00"), event("b", "09:00", "10:00")];
    expect(split(undefined, events)).toMatchObject({ within: ["a@0", "b@1"], overflow: [] });
    expect(split(0, events)).toMatchObject({ within: [], overflow: ["a@0", "b@1"] });
  });

  it("counts events before the range towards the split but does not show them", () => {
    expect(
      split(1, [
        event("early", "06:00", "07:30"),
        event("a", "07:00", "10:00"),
        event("b", "09:00", "11:00"),
      ]),
    ).toEqual({ peak: 2, within: ["b@0"], overflow: ["a@0"] });
  });

  it("limits each resource of a shared event on its own", () => {
    const layout = capacityLayout({
      ...day,
      resources: [
        { id: "zoom", title: "Zoom", capacity: 1 },
        { id: "room", title: "Room", capacity: 1 },
      ],
      events: [event("a", "09:00", "10:00"), event("b", "09:00", "10:00", ["zoom", "room"])],
    })!;
    expect(layout.rows.map((row) => row.overflow.placements.length)).toEqual([1, 0]);
  });

  it("rejects limits that are not whole numbers from zero", () => {
    for (const capacity of [-1, 1.5, Number.NaN])
      expect(
        capacityLayout({ ...day, resources: [{ id: "a", title: "A", capacity }], events: [] }),
      ).toBeUndefined();
  });
});

describe("dropOf", () => {
  const input = {
    ...day,
    resources: [
      { id: "zoom", title: "Zoom", capacity: 1 },
      { id: "room", title: "Room", capacity: 1 },
    ],
    events: [event("a", "09:00", "10:00"), event("b", "09:00", "10:00", ["room"])],
  };
  const drop = (by: number, targetResourceId: string | undefined, kind = "pointer" as const) =>
    dropOf(input, capacityLayout(input)!, movingOf("PT15M")!, {
      input: kind,
      eventId: "a",
      sourceResourceId: "zoom",
      targetResourceId,
      by,
    });

  it("snaps the start, keeps the length and says when the target is full", () => {
    expect(drop(0.3, "room")).toMatchObject({
      changed: true,
      move: {
        start: "2026-12-14T02:15:00Z",
        end: "2026-12-14T03:15:00Z",
        resourceIds: ["room"],
        overLimit: true,
      },
    });
    expect(drop(1, "room")!.move.overLimit).toBe(false);
  });

  it("has no drop beside the board and no change within a snap step", () => {
    expect(drop(1, undefined)).toBeUndefined();
    expect(drop(0.05, "zoom")!.changed).toBe(false);
  });

  it("rejects a snap step that mixes units", () => {
    expect(movingOf("PT1H30M")).toBeUndefined();
  });
});

describe("CapacityTimeline", () => {
  const events = [event("a", "09:00", "10:00"), event("b", "09:30", "10:30")];
  const render = (options: Partial<CapacityTimelineProps> = {}) =>
    renderToStaticMarkup(
      createElement(CapacityTimeline, {
        ...day,
        label: "Zoom accounts",
        resources: [{ id: "zoom", title: "Zoom", capacity: 1 }],
        events,
        ...options,
      }),
    );

  it("shows the overflow row, named in words, only when the limit is exceeded", () => {
    const html = render();
    expect(html).toContain("Peak 2 of 1");
    expect(html.match(/data-capacity-overflow=/g)).toHaveLength(1);
    expect(html).toContain("1 over limit");
    expect(html).toMatch(/data-event-id="b" data-over-limit=""/);
    expect(html).not.toMatch(/data-event-id="a" data-over-limit/);
    expect(render({ events: events.slice(0, 1) })).not.toContain("data-capacity-overflow");
  });

  it("draws events tinted, or white with a border as the outline variant", () => {
    const variants = (html: string) =>
      [...html.matchAll(/<li.*?data-variant="([^"]+)"/g)].map((match) => match[1]);
    // Over the limit, an event is white on the hatching either way.
    expect(variants(render())).toEqual(["color", "modern"]);
    expect(variants(render({ eventVariant: "outline" }))).toEqual(["modern", "modern"]);
  });

  it("passes the original event and its state to the renderer", () => {
    const html = render({
      renderEvent: (item, { time, overLimit }) =>
        `${events.indexOf(item)}|${time}|${overLimit ? "over" : "ok"}`,
    });
    expect(html).toMatch(/0\|09:00\s?[–-]\s?10:00\|ok/);
    expect(html).toMatch(/1\|09:30\s?[–-]\s?10:30\|over/);
  });

  it("distinguishes no resources from invalid input", () => {
    expect(render({ resources: [], empty: "None" })).toBe("None");
    expect(render({ start: "invalid" })).toContain('role="alert"');
  });
});
