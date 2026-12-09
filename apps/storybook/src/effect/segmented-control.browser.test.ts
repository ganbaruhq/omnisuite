import { composeStories } from "@storybook/react-vite";
import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import * as reactStories from "../react/segmented-control.stories";
import * as effectStories from "./segmented-control.stories";
import "../styles.css";

const renderers = {
  React: composeStories(reactStories),
  Effect: composeStories(effectStories),
};

let root: Root | undefined;
let container: HTMLElement;
beforeEach(async () => {
  await page.viewport(1280, 900);
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
});
afterEach(() => {
  root?.unmount();
  container.remove();
});

const height = (element: Element) => element.getBoundingClientRect().height;
const paddingLeft = (element: Element) => getComputedStyle(element).paddingLeft;

it.for(["React", "Effect"] as const)(
  "%s segmented control is a control tall and picks one value as a radio group",
  async (renderer) => {
    root?.render(createElement(renderers[renderer].Default));
    const group = page.getByRole("radiogroup", { name: "Calendar view" });
    await expect.element(group).toBeVisible();
    expect(height(group.element())).toBe(32);
    const week = page.getByRole("radio", { name: "Week" });
    expect(height(week.element())).toBe(25);
    expect(paddingLeft(week.element())).toBe("6px");
    await expect.element(page.getByRole("radio", { name: "Month" })).toBeChecked();
    await userEvent.click(week);
    await expect.element(week).toBeChecked();
    await expect.element(page.getByRole("radio", { name: "Month" })).not.toBeChecked();
  },
);

it.for(["React", "Effect"] as const)(
  "%s segmented control follows the control size scale",
  async (renderer) => {
    root?.render(createElement(renderers[renderer].Sizes));
    await expect.poll(() => container.querySelectorAll('[role="radiogroup"]').length).toBe(5);
    const groups = [...container.querySelectorAll('[role="radiogroup"]')];
    expect(groups.map(height)).toEqual([24, 28, 32, 36, 40]);
    expect(groups.map((group) => paddingLeft(group.querySelector('[role="radio"]')!))).toEqual([
      "6px",
      "6px",
      "6px",
      "6px",
      "6px",
    ]);
  },
);

it("React slides one indicator under the checked segment", async () => {
  root?.render(createElement(renderers.React.Default));
  const indicator = () => container.querySelector<HTMLElement>('[data-slot="list-highlight"]');
  await expect.poll(() => indicator()?.hasAttribute("data-visible")).toBe(true);
  const week = page.getByRole("radio", { name: "Week" });
  await userEvent.click(week);
  // The highlight keeps subpixel offsets, which offsetLeft rounds.
  await expect
    .poll(() => parseFloat(indicator()?.style.getPropertyValue("--list-highlight-x") ?? ""))
    .toBeCloseTo((week.element() as HTMLElement).offsetLeft, 0);
  expect(getComputedStyle(week.element()).backgroundColor).toBe("rgba(0, 0, 0, 0)");
});

it("Effect paints the pill on the checked segment itself", async () => {
  root?.render(createElement(renderers.Effect.Default));
  const month = page.getByRole("radio", { name: "Month" });
  await expect.element(month).toBeChecked();
  expect(getComputedStyle(month.element()).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
});
