import { Html } from "@effect/ui/html";
import { HtmlScene } from "@effect/ui/html/testing";
import { Locator, type Steps } from "@effect/ui/testing";
import {
  decodeTimelineResult,
  type CalendarEventInput,
  type CalendarNodeInput,
  type EditingInput,
} from "@omnisuite/calendar-core";
import { Effect } from "effect";
import { describe, expect, it } from "vite-plus/test";
import { decodeEditing, idleEditor, type EditorContext } from "./editor.js";
import { applyPointerFact, PointerFact, TimelinePointer, type PointerState } from "./pointer.js";
import { ResourceTimeline, type ResourceTimelineProps } from "./resource-timeline.js";

const resources: readonly CalendarNodeInput[] = [
  { id: "room-101", title: "Room 101" },
  { id: "room-102", title: "Room 102" },
];
const emma: CalendarEventInput = {
  id: "emma",
  title: "Emma",
  resourceIds: ["room-101"],
  start: "2026-10-26T09:00Z",
  end: "2026-10-26T10:00Z",
};
const liam: CalendarEventInput = {
  id: "liam",
  title: "Liam",
  resourceIds: ["room-102"],
  start: "2026-10-26T12:00Z",
  end: "2026-10-26T14:00Z",
  overlap: false,
};
const editing: EditingInput = {
  snap: "PT30M",
  startEditable: true,
  resourceEditable: true,
  durationEditable: true,
};

const propsOf = (overrides: Partial<ResourceTimelineProps> = {}): ResourceTimelineProps => ({
  range: { start: "2026-10-26T00:00Z", end: "2026-10-27T00:00Z" },
  slotDuration: "PT1H",
  resources,
  events: [emma, liam],
  editing,
  ...overrides,
});

// The parts drawn the way an application draws them; `details` puts a button inside each event.
const sceneOf = (props: ResourceTimelineProps, details = false) =>
  HtmlScene.make(ResourceTimeline, props, {
    elements: Html,
    view: (timeline, h) => {
      if (timeline.status === "invalid") return h.p(`Invalid: ${timeline.error.message}`);
      return timeline
        .root(h.div)
        .children(
          timeline.editStatus(h.div),
          timeline
            .viewport(h.div)
            .children(
              ...timeline.visibleRows.map((row) =>
                row.kind === "resource"
                  ? timeline
                      .resourceRow(h.div.key(row.resource.id), row)
                      .children(
                        timeline
                          .lane(h.div, row)
                          .children(
                            timeline.preview(h.div.key("preview"), row),
                            ...row.placements.map((placement) =>
                              timeline
                                .event(h.div.key(placement.occurrenceId), placement)
                                .children(
                                  timeline.resizeHandle(h.div.key("start"), placement, "start"),
                                  placement.event.title,
                                  details &&
                                    h.button
                                      .key("details")
                                      .attrs({ type: "button", "data-details": placement.event.id })
                                      .children("Details"),
                                  timeline.resizeHandle(h.div.key("end"), placement, "end"),
                                ),
                            ),
                          ),
                      )
                  : h.div.key(row.resource.id),
              ),
            ),
        );
    },
  });

const played = <A, E>(effect: Effect.Effect<A, E, any>) =>
  Effect.runPromise(Effect.scoped(effect) as Effect.Effect<A, E>);

const pointer = TimelinePointer({ span: 24, source: null, refused: 0 });
const following = (source: string) => TimelinePointer({ span: 24, source, refused: 0 });
const root = Locator.attr("data-timeline-root");
const preview = Locator.attr("data-timeline-preview");
const status = Locator.attr("data-timeline-status");
const eventNamed = (id: string): Locator.Locator => ({
  description: `event ${id}`,
  all: (node) =>
    Locator.attr("data-timeline-event")
      .all(node)
      .filter(({ attrs }) => attrs?.["data-event-id"] === id),
});
const press = (fields: Partial<Parameters<typeof PointerFact.Pressed>[0]> = {}) =>
  PointerFact.Pressed({
    operation: "move",
    eventId: "emma",
    resourceId: "room-101",
    slot: 9.25,
    targetResourceId: "room-101",
    ...fields,
  });

/** Acknowledges the events emitted since the last acknowledgement, matching them to `expected`. */
const emittedLike =
  (expected: ReadonlyArray<object>) =>
  <S extends Steps.Steps.Any>(scene: S): S => {
    let events: ReadonlyArray<unknown> = [];
    scene.check(({ emitted }) => {
      events = emitted;
      expect(emitted).toMatchObject(expected);
    });
    return events.length === 0 ? scene : scene.emitted(...(events as [unknown, ...unknown[]]));
  };

describe("ResourceTimeline editing", () => {
  it("marks what can be edited and draws a handle on each resizable edge", () =>
    played(
      Effect.gen(function* () {
        const scene = yield* sceneOf(propsOf());
        scene
          .expectMount(pointer)
          .expect(eventNamed("emma"))
          .toHaveAttributes({
            "data-editable": "",
            "data-movable": "true",
            "data-resizable": "true",
            tabindex: "0",
          })
          .expect(Locator.attr("data-timeline-resize-handle"))
          .toHaveCount(4)
          .expect(preview)
          .toBeAbsent()
          .expect(status)
          .toHaveText("");
      }),
    ));

  it("is read-only, with no mount and no handles, without editing", () =>
    played(
      Effect.gen(function* () {
        const scene = yield* sceneOf(propsOf({ editing: undefined }));
        scene
          .expect(eventNamed("emma"))
          .toHaveAttribute("data-editable", false)
          .expect(Locator.attr("data-timeline-resize-handle"))
          .toHaveCount(0);
      }),
    ));

  it("previews a move, snapped, in the target row and proposes it on release", () =>
    played(
      Effect.gen(function* () {
        const scene = yield* sceneOf(propsOf());
        scene
          .expectMount(pointer)
          .mounted(TimelinePointer, press())
          .expectMount(following("room-101"))
          .expect(root)
          .toHaveAttributes({ "data-gesture": "pointer", "data-operation": "move" })
          .expect(eventNamed("emma"))
          .toHaveAttribute("data-dragging", "true")
          .expect(eventNamed("emma"))
          .toHaveAttribute("style", /opacity:0\.5;filter:grayscale\(1\);pointer-events:none$/)
          .expect(preview)
          .toHaveAttribute("data-status", "unchanged")
          // 1.3 slots later is 10:18, which snaps to 10:30.
          .mounted(
            TimelinePointer,
            PointerFact.Moved({ slot: 10.55, targetResourceId: "room-102" }),
          )
          .expect(Locator.inside(Locator.attr("data-resource-id", "room-102"), preview))
          .toExist()
          .expect(preview)
          .toHaveAttributes({
            "data-status": "allowed",
            "aria-label": "Move Emma to Room 102, Oct 26, 2026, 10:30 AM to Oct 26, 2026, 11:30 AM",
          })
          .expect(status)
          .toHaveText("Move Emma to Room 102, Oct 26, 2026, 10:30 AM to Oct 26, 2026, 11:30 AM")
          .expectNone();

        // Liam forbids sharing time, so this destination is rejected.
        scene
          .mounted(
            TimelinePointer,
            PointerFact.Moved({ slot: 12.25, targetResourceId: "room-102" }),
          )
          .expect(preview)
          .toHaveAttributes({ "data-status": "rejected", "data-rule": "overlap" })
          .mounted(
            TimelinePointer,
            PointerFact.Moved({ slot: 10.55, targetResourceId: "room-102" }),
          )
          .mounted(TimelinePointer, PointerFact.Released({ canceled: false }))
          .expectMount(pointer)
          .expectNone()
          .pipe(
            emittedLike([
              {
                _tag: "Proposed",
                proposal: {
                  operation: "move",
                  eventId: "emma",
                  sourceResourceId: "room-101",
                  targetResourceId: "room-102",
                  after: {
                    start: "2026-10-26T10:30:00Z",
                    end: "2026-10-26T11:30:00Z",
                    resourceIds: ["room-102"],
                  },
                },
              },
            ]),
          )
          .expect(root)
          .toHaveAttribute("data-gesture", false)
          .expect(preview)
          .toBeAbsent()
          .expect(status)
          .toHaveText("Move Emma to Room 102, Oct 26, 2026, 10:30 AM to Oct 26, 2026, 11:30 AM");
      }),
    ));

  it("proposes nothing for a rejected release, and says why", () =>
    played(
      Effect.gen(function* () {
        const scene = yield* sceneOf(propsOf());
        scene
          .expectMount(pointer)
          .mounted(TimelinePointer, press())
          .expectMount(following("room-101"))
          .mounted(
            TimelinePointer,
            PointerFact.Moved({ slot: 12.25, targetResourceId: "room-102" }),
          )
          .mounted(TimelinePointer, PointerFact.Released({ canceled: false }))
          .expectMount(pointer)
          .expectNone()
          .expect(root)
          .toHaveAttribute("data-cancel-reason", "rejected")
          .expect(status)
          .toHaveText("Move cancelled: that destination is not allowed.");
      }),
    ));

  it("cancels on Escape, and when released over no resource", () =>
    played(
      Effect.gen(function* () {
        const scene = yield* sceneOf(propsOf());
        scene
          .expectMount(pointer)
          .mounted(TimelinePointer, press())
          .expectMount(following("room-101"))
          .mounted(TimelinePointer, PointerFact.Moved({ slot: 11, targetResourceId: "room-102" }))
          .mounted(TimelinePointer, PointerFact.Released({ canceled: true }))
          .expectMount(pointer)
          .expectNone()
          .expect(root)
          .toHaveAttribute("data-cancel-reason", "escape")
          .expect(status)
          .toHaveText("Move cancelled.")
          .expect(eventNamed("emma"))
          .toHaveAttribute("data-dragging", false);

        scene
          .mounted(TimelinePointer, press())
          .expectMount(following("room-101"))
          .expect(root)
          .toHaveAttribute("data-cancel-reason", false)
          .mounted(TimelinePointer, PointerFact.Moved({ slot: 11, targetResourceId: null }))
          .expect(preview)
          .toBeAbsent()
          .expect(status)
          .toHaveText("Moving Emma: not over a resource.")
          .mounted(TimelinePointer, PointerFact.Released({ canceled: false }))
          .expectMount(pointer)
          .expectNone()
          .expect(root)
          .toHaveAttribute("data-cancel-reason", "invalid-target");
      }),
    ));

  it("resizes an edge along the time axis, wherever the pointer is", () =>
    played(
      Effect.gen(function* () {
        const scene = yield* sceneOf(propsOf());
        scene
          .expectMount(pointer)
          .mounted(TimelinePointer, press({ operation: "resize", edge: "end", slot: 10 }))
          .expectMount(following("room-101"))
          .expect(root)
          .toHaveAttribute("data-operation", "resize")
          .mounted(TimelinePointer, PointerFact.Moved({ slot: 11.6, targetResourceId: null }))
          .expect(preview)
          .toHaveAttribute(
            "aria-label",
            "Resize the end of Emma on Room 101, Oct 26, 2026, 9:00 AM to Oct 26, 2026, 11:30 AM",
          )
          .mounted(TimelinePointer, PointerFact.Released({ canceled: false }))
          .expectMount(pointer)
          .expectNone()
          .pipe(
            emittedLike([
              {
                _tag: "Proposed",
                proposal: {
                  operation: "resize",
                  edge: "end",
                  after: { start: "2026-10-26T09:00:00Z", end: "2026-10-26T11:30:00Z" },
                },
              },
            ]),
          );
      }),
    ));

  it("keeps the same state for a move that shows the same result", () => {
    const decoded = decodeTimelineResult({ ...propsOf(), editing: undefined });
    if (decoded._tag !== "Success") throw new Error("the fixture must decode");
    const context: EditorContext = {
      timeline: decoded.success,
      editing: decodeEditing(editing, undefined) as EditorContext["editing"],
      rows: decoded.success.rows,
      describe: undefined,
    };
    const idle: PointerState = { ...idleEditor, pointer: null };
    const moved = (slot: number, targetResourceId: string | null, from: PointerState) =>
      applyPointerFact(from, context, PointerFact.Moved({ slot, targetResourceId })).state;

    const pressed = applyPointerFact(idle, context, press()).state;
    expect(pressed.gesture?.input).toBe("pointer");
    const shown = moved(10.55, "room-102", pressed);
    expect(shown).not.toBe(pressed);
    // 10:18, 10:21 and 10:24 all snap to 10:30 in the same row: nothing to draw again.
    expect(moved(10.55, "room-102", shown)).toBe(shown);
    expect(moved(10.6, "room-102", shown)).toBe(shown);
    expect(moved(10.65, "room-102", shown)).toBe(shown);
    // Another snapped time, another row and no row are each a new state.
    expect(moved(11.25, "room-102", shown)).not.toBe(shown);
    expect(moved(10.6, "room-101", shown)).not.toBe(shown);
    expect(moved(10.6, null, shown)).not.toBe(shown);
  });

  it("ends where the pointer is let go, after moves that showed the same result", () =>
    played(
      Effect.gen(function* () {
        const scene = yield* sceneOf(propsOf());
        scene
          .expectMount(pointer)
          .mounted(TimelinePointer, press())
          .expectMount(following("room-101"))
          .mounted(
            TimelinePointer,
            PointerFact.Moved({ slot: 10.55, targetResourceId: "room-102" }),
          )
          .mounted(TimelinePointer, PointerFact.Moved({ slot: 10.6, targetResourceId: "room-102" }))
          .expect(preview)
          .toHaveAttribute(
            "aria-label",
            "Move Emma to Room 102, Oct 26, 2026, 10:30 AM to Oct 26, 2026, 11:30 AM",
          );

        // Let go two slots from the press, which no move reported.
        scene
          .mounted(
            TimelinePointer,
            PointerFact.Released({
              canceled: false,
              at: { slot: 11.25, targetResourceId: "room-101" },
            }),
          )
          .expectMount(pointer)
          .expectNone()
          .pipe(
            emittedLike([
              {
                _tag: "Proposed",
                proposal: {
                  targetResourceId: "room-101",
                  after: { start: "2026-10-26T11:00:00Z", end: "2026-10-26T12:00:00Z" },
                },
              },
            ]),
          );
      }),
    ));

  it("has no destination while the lane cannot be measured, and cancels on release", () =>
    played(
      Effect.gen(function* () {
        const scene = yield* sceneOf(propsOf());
        scene
          .expectMount(pointer)
          .mounted(TimelinePointer, press({ slot: null }))
          .expectMount(following("room-101"))
          .expect(preview)
          .toBeAbsent()
          .mounted(TimelinePointer, PointerFact.Moved({ slot: null, targetResourceId: "room-102" }))
          .expect(preview)
          .toBeAbsent()
          .mounted(
            TimelinePointer,
            PointerFact.Released({
              canceled: false,
              at: { slot: null, targetResourceId: "room-102" },
            }),
          )
          .expectMount(pointer)
          .expectNone()
          .expect(root)
          .toHaveAttribute("data-cancel-reason", "invalid-target");
      }),
    ));

  it("tells the mount of a press it does not take, so the drag is let go", () =>
    played(
      Effect.gen(function* () {
        const scene = yield* sceneOf(propsOf());
        scene
          .expectMount(pointer)
          .focus(eventNamed("emma"))
          .keydown(eventNamed("emma"), "Enter")
          .expect(root)
          .toHaveAttribute("data-gesture", "keyboard")
          .mounted(TimelinePointer, press({ eventId: "liam", resourceId: "room-102" }))
          .expectMount(TimelinePointer({ span: 24, source: null, refused: 1 }))
          .expect(root)
          .toHaveAttribute("data-gesture", "keyboard");
      }),
    ));

  it("says nothing changed for a release where the gesture began", () =>
    played(
      Effect.gen(function* () {
        const scene = yield* sceneOf(propsOf());
        scene
          .expectMount(pointer)
          .mounted(TimelinePointer, press())
          .expectMount(following("room-101"))
          .mounted(TimelinePointer, PointerFact.Released({ canceled: false }))
          .expectMount(pointer)
          .expectNone()
          .expect(status)
          .toHaveText("Emma was not moved.");
      }),
    ));

  it("cancels the gesture when the dragged event changes under it", () =>
    played(
      Effect.gen(function* () {
        const scene = yield* sceneOf(propsOf());
        scene
          .expectMount(pointer)
          .mounted(TimelinePointer, press())
          .expectMount(following("room-101"))
          .props(propsOf({ events: [{ ...emma, title: "Emma B." }, liam] }));
        scene
          .subscription(
            scene.subscriptions.find((key) => key.startsWith("edit:"))!,
            {
              _tag: "Reconciled",
            },
          )
          .expectMount(pointer)
          .expect(root)
          .toHaveAttribute("data-cancel-reason", "event-changed")
          .expect(status)
          .toHaveText("Move cancelled: the event changed.");
      }),
    ));

  it("reports a rule that throws once per gesture, as a rejection", () =>
    played(
      Effect.gen(function* () {
        const error = new Error("rule failed");
        const scene = yield* sceneOf(
          propsOf({
            editing: {
              ...editing,
              allow: () => {
                throw error;
              },
            },
          }),
        );
        scene
          .expectMount(pointer)
          .mounted(TimelinePointer, press())
          .expectMount(following("room-101"))
          .mounted(TimelinePointer, PointerFact.Moved({ slot: 11, targetResourceId: "room-102" }))
          .expectNone()
          .pipe(
            emittedLike([
              { _tag: "RuleFailed", error, rule: "allow", proposal: { eventId: "emma" } },
            ]),
          )
          .expect(preview)
          .toHaveAttributes({ "data-status": "rejected", "data-rule": "allow" })
          .mounted(TimelinePointer, PointerFact.Moved({ slot: 12, targetResourceId: "room-102" }))
          .expectNone()
          .pipe(emittedLike([]));
      }),
    ));
});

describe("ResourceTimeline keys", () => {
  const emmaEvent = eventNamed("emma");
  const details = Locator.attr("data-details", "emma");

  it("prevents the default of the keys it handles, and of no other", () =>
    played(
      Effect.gen(function* () {
        const scene = yield* sceneOf(propsOf());
        scene.expectMount(pointer).focus(emmaEvent);
        const ignored = (key: string, held: { readonly ctrl?: boolean } = {}) => {
          scene.keydown(emmaEvent, key, held).expectIgnored();
          expect(scene.defaultPrevented, key).toBe(false);
        };
        const handled = (key: string, held: { readonly shift?: boolean } = {}) => {
          scene.keydown(emmaEvent, key, held);
          expect(scene.defaultPrevented, key).toBe(true);
        };

        // Not editing: the page keeps Tab, scrolling and the plain arrows.
        for (const key of ["Tab", "PageDown", "ArrowRight", "ArrowLeft", "ArrowDown", "Escape"])
          ignored(key);
        ignored("ArrowRight", { ctrl: true });

        handled(" ");
        scene.expect(root).toHaveAttribute("data-gesture", "keyboard");
        for (const key of ["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"]) handled(key);
        // Editing: still only the keys of the gesture.
        ignored("Tab");
        ignored("PageDown");
        // The cancelling Escape is prevented, which keeps it from a dialog around the timeline.
        handled("Escape");
        scene.expect(root).toHaveAttribute("data-cancel-reason", "escape");

        handled("ArrowRight", { shift: true });
        scene.expect(root).toHaveAttribute("data-operation", "resize");
        handled("Enter");
        scene.pipe(emittedLike([{ _tag: "Proposed", proposal: { operation: "resize" } }]));
      }),
    ));

  it("leaves alone the keys pressed on something inside an event", () =>
    played(
      Effect.gen(function* () {
        const scene = yield* sceneOf(propsOf(), true);
        scene.expectMount(pointer);
        const left = (key: string, held: { readonly shift?: boolean } = {}) => {
          scene.keydown(details, key, held).expectIgnored();
          expect(scene.defaultPrevented, key).toBe(false);
        };

        // The button was focused directly, as by a click: its keys start nothing.
        left("Enter");
        left(" ");
        left("ArrowRight", { shift: true });
        scene.expect(root).toHaveAttribute("data-gesture", false);

        // Focus goes from the event to the button inside it: the event's gesture is cancelled,
        // and the button's keys neither steer nor confirm one.
        scene
          .focus(emmaEvent)
          .keydown(emmaEvent, "Enter")
          .blur(emmaEvent)
          .expect(root)
          .toHaveAttribute("data-cancel-reason", "blur");
        left("Enter");
        left("ArrowRight");
        left("Escape");
        scene.expect(root).toHaveAttribute("data-gesture", false).expectNone();
      }),
    ));

  it("stops following a keyboard edit when the pointer is pressed", () =>
    played(
      Effect.gen(function* () {
        const scene = yield* sceneOf(propsOf());
        scene
          .expectMount(pointer)
          .focus(emmaEvent)
          .keydown(emmaEvent, "Enter")
          .keydown(emmaEvent, "ArrowDown")
          .keydown(emmaEvent, "Enter")
          .pipe(emittedLike([{ _tag: "Proposed", proposal: { targetResourceId: "room-102" } }]));
        // Focus waits for the events to change, as a Subscription.
        const waiting = () => scene.subscriptions.some((key) => key.startsWith("focus:"));
        expect(waiting()).toBe(true);

        scene
          .mounted(TimelinePointer, press({ eventId: "liam", resourceId: "room-102" }))
          .expectMount(following("room-102"));
        expect(waiting()).toBe(false);
      }),
    ));
});
