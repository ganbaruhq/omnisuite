import { BrowserHost } from "@effect/ui/html";
import { TimeGrid } from "@omnisuite/calendar-effect";
import {
  sampleCalendarEvents,
  sampleCalendarNow,
  sampleCalendarTimeZone,
} from "@omnisuite/calendar-sample-data/sample-calendar";
import { Effect, Fiber, Layer } from "effect";
import { afterEach, beforeEach, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { mountTimeGridExample } from "./time-grid-example";
import "./styles.css";
import "./logged-failures";

let container: HTMLElement;
let unmount: (() => void) | undefined;
const title = () => container.querySelector("h2")?.textContent;
const dayCount = () => container.querySelectorAll("[data-time-grid-day]").length;
const viewport = () => container.querySelector<HTMLElement>("[data-time-grid-viewport]")!;
beforeEach(async () => {
  await page.viewport(1280, 900);
  container = document.body.appendChild(document.createElement("div"));
  unmount = mountTimeGridExample(container);
  await expect.poll(title).toBe("26 Oct 2026 – 1 Nov 2026");
});
afterEach(() => {
  unmount?.();
  container.remove();
});

it("renders week events, all-day lanes, today and working-hour scrolling", async () => {
  expect(dayCount()).toBe(7);
  expect(container.querySelector('[data-time-grid-event="planning"]')?.textContent).toContain(
    "Sprint planning",
  );
  expect(container.querySelector('[data-time-grid-all-day="conference"]')?.textContent).toContain(
    "Product conference",
  );
  expect(container.querySelector('[aria-current="date"]')?.getAttribute("aria-label")).toBe(
    "Wed 28 Oct",
  );
  expect(container.querySelectorAll('[data-time-grid-event="on-call"]')).toHaveLength(2);
  const line = container.querySelector<HTMLElement>("[data-time-grid-now]")!;
  expect(Number.parseFloat(line.style.top)).toBeCloseTo(570 * 0.9);
  await expect.poll(() => viewport().scrollTop).toBeGreaterThan(350);
  const header = container.querySelector<HTMLElement>("[data-time-grid-header]")!;
  expect(header.getBoundingClientRect().top).toBeGreaterThanOrEqual(
    viewport().getBoundingClientRect().top,
  );
});

it("navigates next, previous and Today and switches between day and week", async () => {
  await userEvent.click(page.getByRole("button", { name: "Next", exact: true }));
  await expect.poll(title).toBe("2 Nov 2026 – 8 Nov 2026");
  await userEvent.click(page.getByRole("button", { name: "Previous", exact: true }));
  await expect.poll(title).toBe("26 Oct 2026 – 1 Nov 2026");
  await userEvent.click(page.getByRole("button", { name: "Previous", exact: true }));
  await expect.poll(title).toBe("19 Oct 2026 – 25 Oct 2026");
  await userEvent.click(page.getByRole("button", { name: "Today", exact: true }));
  await expect.poll(title).toBe("26 Oct 2026 – 1 Nov 2026");
  await userEvent.click(page.getByRole("radio", { name: "Day", exact: true }));
  await expect.poll(dayCount).toBe(1);
  expect(title()).toBe("28 Oct 2026");
  expect(container.querySelector("[data-time-grid-hours]")?.textContent).toContain("09:00");
  expect(container.textContent).toContain("GMT");
  expect(container.textContent).toContain("All-day");
  const hours = container.querySelector<HTMLElement>("[data-time-grid-hours]")!;
  expect(hours.getBoundingClientRect().width).toBe(64);
  expect(hours.children[9]?.getBoundingClientRect().left).toBeGreaterThanOrEqual(0);
  expect(hours.children[9]?.getBoundingClientRect().right).toBeLessThanOrEqual(65);
  expect(hours.children[9]?.getBoundingClientRect().top).toBeGreaterThan(100);
  expect(hours.children[9]?.getBoundingClientRect().top).toBeLessThan(400);
  expect(container.querySelector('[data-time-grid-event="deploy"]')?.textContent).toContain(
    "Deploy window",
  );
  expect(
    container
      .querySelector('[data-time-grid-all-day="conference"]')
      ?.getAttribute("data-starts-before"),
  ).toBe("true");
  await userEvent.click(page.getByRole("button", { name: "Next", exact: true }));
  await expect.poll(title).toBe("29 Oct 2026");
  await userEvent.click(page.getByRole("button", { name: "Today", exact: true }));
  await expect.poll(title).toBe("28 Oct 2026");
  await userEvent.click(page.getByRole("radio", { name: "Week", exact: true }));
  await expect.poll(dayCount).toBe(7);
});

it("leaves a bare strip at the end of each day and lays overlapping events on top of each other", () => {
  const stacked: [HTMLElement, HTMLElement][] = [];
  for (const day of container.querySelectorAll<HTMLElement>("[data-time-grid-day]")) {
    const events = [...day.querySelectorAll<HTMLElement>("[data-time-grid-event]")];
    const dayBox = day.getBoundingClientRect();
    for (const event of events) {
      const box = event.getBoundingClientRect();
      // Bare grid to click or drag on, whatever the day holds.
      expect(dayBox.right - box.right).toBeGreaterThanOrEqual(10);
      for (const other of events) {
        const next = other.getBoundingClientRect();
        if (other !== event && next.left > box.left && next.left < box.right)
          if (next.top < box.bottom && next.bottom > box.top) stacked.push([event, other]);
      }
    }
  }
  expect(stacked.length).toBeGreaterThan(0);
  // The event further along lies over the one before it, whose start still shows.
  for (const [under, over] of stacked) {
    expect(Number(getComputedStyle(over).zIndex)).toBeGreaterThan(
      Number(getComputedStyle(under).zIndex),
    );
    expect(over.getBoundingClientRect().left - under.getBoundingClientRect().left).toBeGreaterThan(
      20,
    );
    // Only the one on top is lifted off the other.
    expect(getComputedStyle(over).boxShadow).not.toBe("none");
  }
  const alone = container.querySelector<HTMLElement>('[data-time-grid-event="planning"]')!;
  expect(getComputedStyle(alone).boxShadow).toBe("none");
});

it("keeps the hour axis and headers reachable at a narrow width", async () => {
  await page.viewport(390, 844);
  viewport().scrollLeft = 350;
  expect(viewport().scrollWidth).toBeGreaterThan(viewport().clientWidth);
  const header = container.querySelector<HTMLElement>("[data-time-grid-header]")!;
  expect(header.getBoundingClientRect().top).toBeGreaterThanOrEqual(
    viewport().getBoundingClientRect().top,
  );
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(390);
});

const event = (id = "planning"): HTMLElement =>
  container.querySelector<HTMLElement>(`[data-time-grid-event="${id}"]`)!;
const preview = (): HTMLElement | null =>
  container.querySelector<HTMLElement>("[data-time-grid-preview]");
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const centre = (node: HTMLElement) => {
  const box = node.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
};
function fire(type: string, target: EventTarget, point: { x: number; y: number }) {
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      isPrimary: true,
      pointerId: 1,
      pointerType: "mouse",
      button: 0,
      buttons: type === "pointerup" ? 0 : 1,
      clientX: point.x,
      clientY: point.y,
    }),
  );
}
async function hold(node: HTMLElement): Promise<{ x: number; y: number }> {
  const point = centre(node);
  fire("pointerdown", node, point);
  await wait(350);
  await expect.poll(preview).not.toBeNull();
  return point;
}

it("moves by pointer to another time and day, previews the time and retains focus", async () => {
  const node = event();
  const before = node.getBoundingClientRect();
  const start = await hold(node);
  const width = container
    .querySelector<HTMLElement>("[data-time-grid-day]")!
    .getBoundingClientRect().width;
  const destination = { x: start.x + width, y: start.y + 27 };
  fire("pointermove", document, destination);
  await expect.poll(() => preview()?.textContent).toContain("10:30");
  fire("pointerup", document, destination);
  await expect.poll(preview).toBeNull();
  await expect
    .poll(() => event().closest("[data-time-grid-day]")?.getAttribute("data-time-grid-day"))
    .toBe("2026-10-27");
  expect(event().getBoundingClientRect().top - before.top).toBeCloseTo(27, 0);
  await expect.poll(() => document.activeElement).toBe(event());
});

it("resizes from a bottom handle immediately", async () => {
  const node = event();
  const before = node.getBoundingClientRect().height;
  const handle = node.querySelector<HTMLElement>(
    '[data-time-grid-resize-handle][data-edge="end"]',
  )!;
  const start = centre(handle);
  fire("pointerdown", handle, start);
  const destination = { x: start.x, y: start.y + 27 };
  fire("pointermove", document, destination);
  await expect.poll(preview).not.toBeNull();
  fire("pointerup", document, destination);
  await expect.poll(preview).toBeNull();
  expect(event().getBoundingClientRect().height - before).toBeCloseTo(27, 0);
});

it("cancels with Escape without applying the preview", async () => {
  const before = event().style.top;
  const start = await hold(event());
  fire("pointermove", document, { x: start.x, y: start.y + 54 });
  await expect.poll(() => preview()?.textContent).toContain("11:00");
  document.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
  );
  await expect.poll(preview).toBeNull();
  fire("pointerup", document, start);
  expect(event().style.top).toBe(before);
  expect(container.querySelector('[role="status"]')?.textContent).toContain("cancelled");
});

it("holds the preview at the top while the pointer is above the hours and they scroll", async () => {
  const start = await hold(event());
  const sticky = container.querySelector("[data-time-grid-sticky]")!.getBoundingClientRect();
  const above = { x: start.x, y: sticky.top + 4 };
  fire("pointermove", document, above);
  await expect.poll(() => viewport().scrollTop).toBe(0);
  await expect.poll(() => preview()?.textContent).toContain("00:00");
  fire("pointerup", document, above);
  await expect.poll(preview).toBeNull();
  await expect.poll(() => Number.parseFloat(event().style.top)).toBeLessThan(5);
});

it("leaves an event where it was when it is let go off the day columns", async () => {
  const before = event().getBoundingClientRect();
  const start = await hold(event());
  fire("pointermove", document, { x: start.x, y: start.y + 54 });
  await expect.poll(() => preview()?.textContent).toContain("11:00");
  const hours = centre(container.querySelector<HTMLElement>("[data-time-grid-hours]")!);
  const off = { x: hours.x, y: start.y };
  fire("pointermove", document, off);
  await expect.poll(preview).toBeNull();
  expect(getComputedStyle(event()).filter).toBe("grayscale(1)");
  fire("pointerup", document, off);
  await wait(50);
  expect(event().getBoundingClientRect().top).toBeCloseTo(before.top, 0);
  expect(event().getBoundingClientRect().left).toBeCloseTo(before.left, 0);
  expect(container.querySelector('[role="status"]')?.textContent).toContain("cancelled");

  const handle = event().querySelector<HTMLElement>(
    '[data-time-grid-resize-handle][data-edge="end"]',
  )!;
  const edge = centre(handle);
  fire("pointerdown", handle, edge);
  fire("pointermove", document, { x: edge.x, y: edge.y + 27 });
  await expect.poll(preview).not.toBeNull();
  fire("pointermove", document, { x: hours.x, y: edge.y + 27 });
  await expect.poll(preview).toBeNull();
  fire("pointerup", document, { x: hours.x, y: edge.y + 27 });
  await wait(50);
  expect(event().getBoundingClientRect().height).toBeCloseTo(before.height, 0);
});

it("moves by keyboard with snap and day arrows", async () => {
  event().focus();
  await userEvent.keyboard("{Enter}{ArrowDown}{ArrowRight}");
  await expect.poll(preview).not.toBeNull();
  expect(preview()?.textContent).toContain("10:15");
  await userEvent.keyboard("{Enter}");
  await expect.poll(preview).toBeNull();
  expect(event().textContent).toContain("10:15");
  expect(event().closest("[data-time-grid-day]")?.getAttribute("data-time-grid-day")).toBe(
    "2026-10-27",
  );
  await expect.poll(() => document.activeElement).toBe(event());
});

it("renders and behaves read-only without editing", async () => {
  unmount?.();
  await expect.poll(() => container.children.length).toBe(0);
  const fiber = Effect.runFork(
    Layer.launch(
      BrowserHost.mount(
        TimeGrid,
        {
          events: sampleCalendarEvents,
          now: sampleCalendarNow,
          timeZone: sampleCalendarTimeZone,
        },
        container,
      ),
    ),
  );
  unmount = () => {
    Effect.runFork(Fiber.interrupt(fiber));
  };
  await expect.poll(() => event()).toBeTruthy();
  expect(container.querySelector("[data-editable]")).toBeNull();
  expect(container.querySelector("[data-time-grid-resize-handle]")).toBeNull();
  event().focus();
  await userEvent.keyboard("{Enter}{ArrowDown}{Enter}");
  const start = centre(event());
  fire("pointerdown", event(), start);
  await wait(350);
  fire("pointermove", document, { x: start.x, y: start.y + 27 });
  fire("pointerup", document, { x: start.x, y: start.y + 27 });
  expect(preview()).toBeNull();
});

it("moves all-day bars horizontally and resizes their ends by whole days", async () => {
  const bar = (): HTMLElement =>
    container.querySelector<HTMLElement>('[data-time-grid-all-day="conference"]')!;
  const before = bar().getBoundingClientRect();
  const width = container
    .querySelector<HTMLElement>("[data-time-grid-day]")!
    .getBoundingClientRect().width;
  const start = await hold(bar());
  const destination = { x: start.x + width, y: start.y };
  fire("pointermove", document, destination);
  await expect.poll(() => preview()?.getAttribute("aria-label")).toContain("Oct 27");
  fire("pointerup", document, destination);
  await expect.poll(preview).toBeNull();
  expect(bar().getBoundingClientRect().left - before.left).toBeCloseTo(width, 0);
  expect(bar().getBoundingClientRect().width).toBeCloseTo(before.width, 0);
  const handle = bar().querySelector<HTMLElement>(
    '[data-time-grid-resize-handle][data-edge="end"]',
  )!;
  const edge = centre(handle);
  fire("pointerdown", handle, edge);
  const resized = { x: edge.x + width, y: edge.y };
  fire("pointermove", document, resized);
  await expect.poll(preview).not.toBeNull();
  fire("pointerup", document, resized);
  await expect.poll(preview).toBeNull();
  expect(bar().getBoundingClientRect().width - before.width).toBeCloseTo(width, 0);
  expect(container.querySelector('[data-time-grid-event="conference"]')).toBeNull();
});

it("resizes the top edge by keyboard and omits clipped handles", async () => {
  const before = event().getBoundingClientRect();
  event().focus();
  await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
  await expect.poll(() => preview()?.textContent).toContain("10:15");
  await userEvent.keyboard("{Enter}");
  await expect.poll(preview).toBeNull();
  expect(event().getBoundingClientRect().top - before.top).toBeCloseTo(13.5, 0);
  expect(before.height - event().getBoundingClientRect().height).toBeCloseTo(13.5, 0);
  const pieces = container.querySelectorAll<HTMLElement>('[data-time-grid-event="on-call"]');
  expect(pieces[0]?.querySelector('[data-edge="end"]')).toBeNull();
  expect(pieces[1]?.querySelector('[data-edge="start"]')).toBeNull();
});

it("scrolls the viewport at the edge and updates the preview under a stationary pointer", async () => {
  const initial = viewport().scrollTop;
  const start = await hold(event());
  const box = viewport().getBoundingClientRect();
  fire("pointermove", document, { x: start.x, y: box.bottom - 2 });
  await expect.poll(() => viewport().scrollTop).toBeGreaterThan(initial + 20);
  const first = preview()?.style.top;
  await expect.poll(() => preview()?.style.top).not.toBe(first);
  document.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
  );
  await expect.poll(preview).toBeNull();
});
