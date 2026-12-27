import { composeStories } from "@storybook/react-vite";
import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import * as stories from "./capacity-timeline.stories";
import "../styles.css";

const { DragAndDrop, OverLimit } = composeStories(stories);

let root: Root;
let container: HTMLElement;
beforeEach(async () => {
  await page.viewport(1280, 900);
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
});
afterEach(() => {
  root.unmount();
  container.remove();
});

const event = (name: string) => page.getByRole("button", { name, exact: false });
const rowOf = (name: string) =>
  event(name).element().closest<HTMLElement>("[data-resource-id]")!.dataset.resourceId;
const row = (id: string) => container.querySelector<HTMLElement>(`[data-resource-id="${id}"]`)!;
const preview = () => container.querySelector("[data-capacity-preview]");
const hour = () => container.querySelector("[data-capacity-axis]")!.clientWidth / 10;

const pointer = (type: string, target: EventTarget, x: number, y: number, kind = "mouse") =>
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      isPrimary: true,
      pointerId: 1,
      pointerType: kind,
      button: 0,
      clientX: x,
      clientY: y,
    }),
  );

/** Presses on an event and moves `hours` along the axis, to the middle of a row. */
async function drag(name: string, hours: number, target: string) {
  await expect.element(event(name)).toBeVisible();
  const element = event(name).element();
  const from = element.getBoundingClientRect();
  const x = from.left + 20;
  const to = { x: x + hours * hour(), y: row(target).getBoundingClientRect().top + 20 };
  pointer("pointerdown", element, x, from.top + 10);
  pointer("pointermove", document, x + 10, from.top + 10);
  pointer("pointermove", document, to.x, to.y);
  await expect.poll(preview).not.toBeNull();
  return to;
}

it("drags an event to another account and time, and keeps the focus on it", async () => {
  root.render(createElement(DragAndDrop));
  const to = await drag("Speaking Club", 4, "online");
  expect(rowOf("Speaking Club")).toBe("main");
  pointer("pointerup", document, to.x, to.y);
  await expect.element(event("Speaking Club 13:00–15:00")).toHaveFocus();
  expect(rowOf("Speaking Club")).toBe("online");
  expect(preview()).toBeNull();
  await expect
    .element(page.getByRole("status"))
    .toHaveTextContent("Moved Speaking Club: Zoom – Online classes, 13:00–15:00.");
});

it("snaps the preview to a step and a lane, and its neighbours make room", async () => {
  root.render(createElement(DragAndDrop));
  const box = () => preview()!.getBoundingClientRect();
  const lanes = () => preview()!.closest("ul")!.parentElement!.getBoundingClientRect();
  const to = await drag("Open day", 1, "online");
  const first = box();
  // In a lane, 4px from the edge or the next event, wherever in the row the pointer is.
  expect((first.top - lanes().top - 4) % 32).toBeCloseTo(0, 0);
  pointer("pointermove", document, to.x + 3, to.y + 9);
  await new Promise(requestAnimationFrame);
  expect([box().left, box().top]).toEqual([first.left, first.top]);
  pointer("pointermove", document, to.x + hour() / 4, to.y);
  await expect.poll(() => Math.round(box().left - first.left)).toBe(Math.round(hour() / 4));
  // Nothing else is drawn where the event would land.
  const others = [...row("online").querySelectorAll("[data-event-id]")].map((item) =>
    item.getBoundingClientRect(),
  );
  const { left, right, top, bottom } = box();
  expect(
    others.filter(
      (other) =>
        other.left < right && other.right > left && other.top < bottom && other.bottom > top,
    ),
  ).toEqual([]);
  pointer("pointerup", document, to.x + hour() / 4, to.y);
  await expect.poll(preview).toBeNull();
  const landed = event("Open day").element().getBoundingClientRect();
  expect([Math.round(landed.left), Math.round(landed.top)]).toEqual([
    Math.round(left),
    Math.round(top),
  ]);
});

it("previews in red a drop that would be over the limit", async () => {
  root.render(createElement(DragAndDrop));
  const to = await drag("Open day", 4.5, "backup");
  expect(preview()!.hasAttribute("data-over-limit")).toBe(true);
  expect(preview()!.closest("[data-capacity-overflow]")).not.toBeNull();
  pointer("pointerup", document, to.x, to.y);
  await expect.poll(() => rowOf("Open day")).toBe("backup");
  expect(row("backup").textContent).toContain("2 over limit");
});

it("cancels with Escape, and when released beside the board", async () => {
  root.render(createElement(DragAndDrop));
  const to = await drag("Speaking Club", 4, "online");
  await userEvent.keyboard("{Escape}");
  await expect.poll(preview).toBeNull();
  pointer("pointerup", document, to.x, to.y);
  await drag("Speaking Club", 4, "online");
  pointer("pointermove", document, 1, to.y);
  await expect.poll(preview).toBeNull();
  pointer("pointerup", document, 1, to.y);
  await expect.element(page.getByRole("status")).toHaveTextContent("Move cancelled.");
  await expect.element(event("Speaking Club 09:00–11:00")).toBeVisible();
  expect(rowOf("Speaking Club")).toBe("main");
});

it("leaves a finger that moves at once to scroll", async () => {
  root.render(createElement(DragAndDrop));
  await expect.element(event("Speaking Club")).toBeVisible();
  const element = event("Speaking Club").element();
  const { left, top } = element.getBoundingClientRect();
  pointer("pointerdown", element, left + 20, top + 10, "touch");
  pointer("pointermove", document, left + 60, top + 10, "touch");
  await new Promise((resolve) => setTimeout(resolve, 350));
  expect(preview()).toBeNull();
  pointer("pointerup", document, left + 60, top + 10, "touch");
});

it("moves an event with the keyboard", async () => {
  root.render(createElement(DragAndDrop));
  await expect.element(event("Speaking Club")).toBeVisible();
  event("Speaking Club").element().focus();
  await userEvent.keyboard("{Enter}{ArrowRight}{ArrowRight}{ArrowDown}");
  await expect
    .element(page.getByRole("status"))
    .toHaveTextContent("Speaking Club: Zoom – Online classes, 09:30–11:30.");
  await userEvent.keyboard("{Enter}");
  await expect.element(event("Speaking Club 09:30–11:30")).toHaveFocus();
  expect(rowOf("Speaking Club")).toBe("online");
  await userEvent.keyboard(" {ArrowUp}{Escape}");
  expect(rowOf("Speaking Club")).toBe("online");
});

it("stays read-only without a move handler", async () => {
  root.render(createElement(OverLimit));
  await expect.element(page.getByText("Speaking Club", { exact: false })).toBeVisible();
  expect(container.querySelector("button")).toBeNull();
});
