import { composeStories } from "@storybook/react-vite";
import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { toast } from "@omnisuite/ui/components/toast";
import { afterEach, beforeEach, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import * as stories from "./toast.stories";
import "../styles.css";

const { NoIcon, WithAction } = composeStories(stories);

let root: Root;
let container: HTMLElement;
beforeEach(() => {
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
});
afterEach(() => {
  toast.dismiss();
  root.unmount();
  container.remove();
});

const button = (name: string) => page.getByRole("button", { name, exact: true });
const rect = (selector: string) =>
  document.querySelector<HTMLElement>(selector)!.getBoundingClientRect();
const middle = ({ top, bottom }: DOMRect) => (top + bottom) / 2;

it.for([1280, 320])("puts the action under the text, lined up with it, at %ipx", async (width) => {
  await page.viewport(width, 700);
  root.render(createElement(WithAction));
  await button("Move").click();
  await expect.element(button("Hoàn tác")).toBeVisible();
  const action = button("Hoàn tác").element().getBoundingClientRect();
  const text = rect('[data-slot="toast-description"]');
  expect(action.top).toBeGreaterThanOrEqual(text.bottom);
  expect(Math.abs(action.left - text.left)).toBeLessThan(1);
  expect(action.width).toBeLessThan(text.width / 2);
  expect(
    Math.abs(middle(rect('[data-slot="toast-icon"]')) - middle(rect('[data-slot="toast-title"]'))),
  ).toBeLessThan(1);
});

it("starts the text at the card's padding without an icon", async () => {
  await page.viewport(1280, 900);
  root.render(createElement(NoIcon));
  await button("Show toast without icon").click();
  await expect.element(button("Undo")).toBeVisible();
  expect(document.querySelector('[data-slot="toast-icon"]')).toBeNull();
  const title = document.querySelector('[data-slot="toast-title"]')!;
  const card = title.closest(".bg-popover")!.getBoundingClientRect();
  // 16px of padding inside the 1px border.
  expect(title.getBoundingClientRect().left - card.left).toBeCloseTo(17, 0);
});

it("runs the action once while its promise is pending", async () => {
  await page.viewport(1280, 900);
  root.render(createElement(WithAction));
  await button("Archive").click();
  await expect.element(button("Undo")).toBeVisible();
  const undo = button("Undo").element() as HTMLElement;
  undo.click();
  await expect.element(button("Undo")).toBeDisabled();
  undo.click();
  const restored = () =>
    [...document.querySelectorAll('[data-slot="toast-title"]')].filter(
      (title) => title.textContent === "Collection restored",
    );
  await expect.poll(restored, { timeout: 4000 }).toHaveLength(1);
  await expect.element(button("Undo")).not.toBeInTheDocument();
  expect(restored()).toHaveLength(1);
});
