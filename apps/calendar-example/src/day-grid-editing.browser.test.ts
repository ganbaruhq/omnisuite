import { UiSchema } from "@effect/ui";
import { BrowserHost, Html } from "@effect/ui/html";
import { DayGrid, type DayGridProps } from "@omnisuite/calendar-effect";
import type { CalendarEventInput, EventProposal } from "@omnisuite/calendar-core";
import { Cause, Effect, Fiber, Layer, Schema } from "effect";
import { afterEach, beforeEach, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import "./styles.css";
import "./logged-failures";

const initial: readonly CalendarEventInput[] = [
  {
    id: "timed",
    resourceIds: ["calendar", "other"],
    title: "Morning meeting",
    start: "2026-10-28T09:12:00Z",
    end: "2026-10-28T10:12:00Z",
  },
  {
    id: "bar",
    resourceIds: ["calendar"],
    title: "Conference",
    start: "2026-10-29T00:00:00Z",
    end: "2026-11-01T00:00:00Z",
  },
];
const Message = UiSchema.TaggedEnum({
  Proposed: {
    proposal: Schema.declare(
      (input): input is EventProposal => typeof input === "object" && input !== null,
    ),
  },
});
const Events = Schema.declare((input): input is readonly CalendarEventInput[] =>
  Array.isArray(input),
);
let proposals: EventProposal[] = [];
const Host = Html.component({
  name: "DayGridTestHost",
  props: Schema.Struct({
    props: Schema.declare(
      (input): input is DayGridProps => typeof input === "object" && input !== null,
    ),
  }),
  model: Schema.Struct({ events: Events }),
  message: Message,
}).make({
  init: ({ props }) => ({ events: props.props.events }),
  update: {
    Proposed: ($, { proposal }) => {
      proposals.push(proposal);
      return $.set({
        events: $.model.events.map((event) =>
          event.id === proposal.eventId ? proposal.after : event,
        ),
      });
    },
  },
  view: (h, model) =>
    DayGrid(h, {
      props: { ...h.props.props, events: model.events },
      onEmit: (event) =>
        event._tag === "Proposed" ? Message.Proposed({ proposal: event.proposal }) : undefined,
    }),
});

let container: HTMLElement;
let dispose: (() => void) | undefined;
const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
beforeEach(async () => {
  proposals = [];
  await page.viewport(1280, 1000);
  container = document.body.appendChild(document.createElement("div"));
});
afterEach(async () => {
  dispose?.();
  await expect.poll(() => container.childElementCount).toBe(0);
  container.remove();
  dispose = undefined;
  await page.viewport(414, 896);
});
async function mount(overrides: Partial<DayGridProps> = {}, editable = true): Promise<void> {
  const board = BrowserHost.mount(
    Host,
    {
      props: {
        events: initial,
        anchor: "2026-10-28",
        view: "month",
        now: "2026-10-28T12:00Z",
        timeZone: "UTC",
        ...(editable && {
          editing: { snap: "PT15M", startEditable: true, durationEditable: true },
        }),
        ...overrides,
      },
    },
    container,
  );
  const fiber = Effect.runFork(Layer.launch(board));
  fiber.addObserver((exit) => {
    if (exit._tag === "Failure" && !Cause.hasInterruptsOnly(exit.cause))
      console.error(Cause.pretty(exit.cause));
  });
  dispose = () => {
    Effect.runFork(Fiber.interrupt(fiber));
  };
  await expect
    .poll(() => container.querySelector("[data-day-grid-view], [role=alert], [data-day-grid-list]"))
    .toBeTruthy();
}
const event = (id = "timed"): HTMLElement =>
  container.querySelector<HTMLElement>(`[data-day-grid-event="${id}"]`)!;
const cell = (date: string): HTMLElement =>
  container.querySelector<HTMLElement>(`[data-date="${date}"]`)!;
const preview = (): HTMLElement | null =>
  container.querySelector<HTMLElement>("[data-day-grid-preview]");
const status = (): string | null | undefined =>
  container.querySelector("[data-day-grid-status]")?.textContent;
const centre = (element: Element): { x: number; y: number } => {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
};
function fire(
  type: string,
  target: EventTarget,
  point: { x: number; y: number },
  pointerType = "mouse",
): void {
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      composed: true,
      pointerId: 1,
      pointerType,
      isPrimary: true,
      button: 0,
      buttons: type === "pointerup" ? 0 : 1,
      clientX: point.x,
      clientY: point.y,
    }),
  );
}
async function hold(target: HTMLElement, pointerType = "mouse"): Promise<void> {
  fire("pointerdown", target, centre(target), pointerType);
  await sleep(350);
  await expect.poll(preview).toBeTruthy();
}
async function move(date: string): Promise<void> {
  fire("pointermove", document, centre(cell(date)));
  await sleep(30);
}
async function release(date: string): Promise<void> {
  fire("pointerup", document, centre(cell(date)));
  await sleep(50);
}

it("moves by pointer to another day, keeps time and resources, and restores focus", async () => {
  await mount();
  expect(event().getAttribute("aria-hidden")).toBeNull();
  expect(event().getAttribute("aria-label")).toContain("Morning meeting");
  await hold(event());
  expect(event().dataset.dragging).toBe("true");
  expect(getComputedStyle(event()).filter).toBe("grayscale(1)");
  await move("2026-10-29");
  expect(preview()?.dataset.status).toBe("allowed");
  await release("2026-10-29");
  await expect.poll(() => proposals.length).toBe(1);
  expect(proposals[0]?.after.start).toBe("2026-10-29T09:12:00Z");
  expect(proposals[0]?.after.end).toBe("2026-10-29T10:12:00Z");
  expect(proposals[0]?.after.resourceIds).toEqual(["calendar", "other"]);
  await expect.poll(() => document.activeElement).toBe(event());
  expect(preview()).toBeNull();
  expect(status()).toContain("Move Morning meeting");
});

it("previews a bar across week rows and moves into the adjacent month with touch", async () => {
  await mount({ anchor: "2026-11-01" });
  await hold(event("bar"), "touch");
  await move("2026-11-02");
  await expect.poll(() => container.querySelectorAll("[data-day-grid-preview]").length).toBe(2);
  await release("2026-11-02");
  await expect.poll(() => proposals.length).toBe(1);
  // The press was in the middle day of the bar, and the offset within it is retained.
  expect(proposals[0]?.after.start).toBe("2026-11-01T00:00:00Z");
});

it("resizes a real bar end immediately without a hold", async () => {
  await mount();
  const handle = event("bar").querySelector<HTMLElement>(
    '[data-day-grid-resize-handle][data-edge="end"]',
  )!;
  fire("pointerdown", handle, centre(handle));
  await expect.poll(preview).toBeTruthy();
  expect(container.querySelector("[data-operation=resize]")).toBeTruthy();
  await move("2026-11-01");
  await release("2026-11-01");
  await expect.poll(() => proposals.length).toBe(1);
  expect(proposals[0]?.edge).toBe("end");
  expect(proposals[0]?.after.end).toBe("2026-11-02T00:00:00Z");
  expect(proposals[0]?.after.start).toBe("2026-10-29T00:00:00Z");
});

it("lays stationary events around a preview rather than covering them", async () => {
  await mount();
  await hold(event("bar"));
  await move("2026-10-29");
  expect(preview()?.style.top).toBe("33px");
  expect(event().style.top).toBe("57px");
  await userEvent.keyboard("{Escape}");
  await expect.poll(preview).toBeNull();
  expect(event().style.top).toBe("33px");
});

it("cancels with Escape and pointer cancellation, without emitting", async () => {
  await mount();
  await hold(event());
  await move("2026-10-30");
  await userEvent.keyboard("{Escape}");
  await expect.poll(preview).toBeNull();
  expect(proposals).toHaveLength(0);
  expect(status()).toContain("cancelled");
  await hold(event());
  fire("pointercancel", document, centre(event()));
  await expect.poll(preview).toBeNull();
  expect(proposals).toHaveLength(0);
});

it("holds the preview on the first week while the pointer is above the days", async () => {
  await mount();
  await hold(event());
  await move("2026-10-29");
  const heading = container.querySelector('[role="columnheader"]')!.getBoundingClientRect();
  fire("pointermove", document, { x: centre(cell("2026-10-29")).x, y: heading.top + 2 });
  const first = container.querySelector("[data-date][role=gridcell]")!.getBoundingClientRect();
  await expect.poll(() => preview()?.getBoundingClientRect().top).toBeLessThan(first.bottom);
  expect(preview()?.dataset.status).toBe("allowed");
});

it("leaves an event where it was when it is let go beside the days", async () => {
  await mount();
  const before = event().getBoundingClientRect();
  await hold(event());
  await move("2026-10-29");
  expect(preview()?.dataset.status).toBe("allowed");
  const days = [...container.querySelectorAll("[data-date][role=gridcell]")].map((day) =>
    day.getBoundingClientRect(),
  );
  const off = {
    x: Math.max(...days.map((day) => day.right)) + 4,
    y: centre(cell("2026-10-29")).y,
  };
  fire("pointermove", document, off);
  await expect.poll(preview).toBeNull();
  // With no destination only the original shows, still disabled.
  expect(getComputedStyle(event()).filter).toBe("grayscale(1)");
  fire("pointerup", document, off);
  await sleep(50);
  expect(proposals).toEqual([]);
  expect(event().getBoundingClientRect().left).toBeCloseTo(before.left, 0);
  expect(event().getBoundingClientRect().top).toBeCloseTo(before.top, 0);
});

it("requires a hold by touch and abandons a touch that moves before activation", async () => {
  await mount();
  fire("pointerdown", event(), centre(event()), "touch");
  fire("pointermove", document, centre(cell("2026-10-29")), "touch");
  await sleep(350);
  fire("pointerup", document, centre(cell("2026-10-29")), "touch");
  expect(preview()).toBeNull();
  expect(proposals).toHaveLength(0);
});

it("moves by mouse at once, without the hold", async () => {
  await mount();
  fire("pointerdown", event(), centre(event()));
  await move("2026-10-29");
  await expect.poll(preview).toBeTruthy();
  await release("2026-10-29");
  await expect.poll(() => proposals.length).toBe(1);
});

it("moves by keyboard through a week row, confirms, and keeps focus", async () => {
  await mount({ anchor: "2026-11-01" });
  event().focus();
  await userEvent.keyboard("{Enter}{ArrowDown}{ArrowRight}");
  await expect.poll(preview).toBeTruthy();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => proposals.length).toBe(1);
  expect(proposals[0]?.after.start).toBe("2026-11-05T09:12:00Z");
  await expect.poll(() => document.activeElement).toBe(event());
});

it("resizes either end with keyboard modifiers and cancels a keyboard move", async () => {
  await mount();
  event("bar").focus();
  await userEvent.keyboard("{Alt>}{ArrowLeft}{/Alt}{Enter}");
  await expect.poll(() => proposals.length).toBe(1);
  expect(proposals[0]?.after.start).toBe("2026-10-28T00:00:00Z");
  event("bar").focus();
  await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}{Enter}");
  await expect.poll(() => proposals.length).toBe(2);
  expect(proposals[1]?.after.end).toBe("2026-11-02T00:00:00Z");
  event().focus();
  await userEvent.keyboard("{Enter}{ArrowLeft}{Escape}");
  await expect.poll(preview).toBeNull();
  expect(proposals).toHaveLength(2);
});

it("shows rejection and never proposes a rejected destination", async () => {
  await mount({ editing: { snap: "PT15M", startEditable: true, allow: () => false } });
  await hold(event());
  await move("2026-10-29");
  await expect.poll(() => preview()?.dataset.status).toBe("rejected");
  expect(status()).toContain("Not allowed");
  await release("2026-10-29");
  expect(proposals).toHaveLength(0);
});

it("keeps events hidden, unfocusable, and uneditable without editing", async () => {
  await mount({}, false);
  expect(event().getAttribute("aria-hidden")).toBe("true");
  expect(event().hasAttribute("tabindex")).toBe(false);
  expect(container.querySelector("[data-editable], [data-day-grid-resize-handle]")).toBeNull();
  expect(cell("2026-10-28").getAttribute("aria-label")).toContain("Morning meeting");
  fire("pointerdown", event(), centre(event()));
  await sleep(350);
  await move("2026-10-29");
  await release("2026-10-29");
  expect(preview()).toBeNull();
  expect(proposals).toHaveLength(0);
});

it("keeps list view read-only even with editing supplied", async () => {
  await mount({ view: "list" });
  expect(container.textContent).toContain("Morning meeting");
  expect(
    container.querySelector(
      "[data-editable], [data-day-grid-resize-handle], [data-day-grid-preview]",
    ),
  ).toBeNull();
});

it("edits the week view and preserves events whose permissions are read-only in cell labels", async () => {
  await mount({
    view: "week",
    events: [
      ...initial,
      {
        id: "locked",
        title: "Locked meeting",
        resourceIds: ["calendar"],
        start: "2026-10-28T12:00Z",
        end: "2026-10-28T13:00Z",
        startEditable: false,
        durationEditable: false,
      },
    ],
  });
  expect(cell("2026-10-28").getAttribute("aria-label")).toContain("Locked meeting");
  expect(event("locked").hasAttribute("tabindex")).toBe(false);
  await hold(event());
  await move("2026-10-29");
  await release("2026-10-29");
  await expect.poll(() => proposals.length).toBe(1);
  expect(proposals[0]?.after.start).toBe("2026-10-29T09:12:00Z");
});

it("only offers handles on true endpoints of a bar that wraps a week", async () => {
  await mount({
    anchor: "2026-11-01",
    events: [
      {
        id: "bar",
        title: "Wrap",
        resourceIds: ["calendar"],
        start: "2026-11-01T00:00Z",
        end: "2026-11-04T00:00Z",
      },
    ],
  });
  const segments = [...container.querySelectorAll<HTMLElement>('[data-day-grid-event="bar"]')];
  expect(segments).toHaveLength(2);
  expect(segments[0]?.querySelector('[data-edge="start"]')).toBeTruthy();
  expect(segments[0]?.querySelector('[data-edge="end"]')).toBeNull();
  expect(segments[1]?.querySelector('[data-edge="start"]')).toBeNull();
  expect(segments[1]?.querySelector('[data-edge="end"]')).toBeTruthy();
});

it("renders invalid editing as invalid", async () => {
  await mount({ editing: { snap: "invalid" } });
  expect(container.querySelector('[data-status="invalid"]')?.textContent).toContain("editing.snap");
  expect(container.querySelector("[data-editable]")).toBeNull();
});
