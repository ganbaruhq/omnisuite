import { composeStories } from "@storybook/react-vite";
import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import * as stories from "./date-range.stories";
import "../styles.css";

const { Default, FromLink } = composeStories(stories);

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

const bar = () => page.getByRole("group", { name: "Filter activity" });
// Read off the element: an open popover hides the rest of the page from the accessibility tree.
const url = () => container.querySelector('[aria-label="URL search"]')?.textContent;
const request = () =>
  JSON.parse(container.querySelector('[aria-label="Request"]')?.textContent ?? "");
const chip = () => page.getByRole("button", { name: /^Time: / });
const presets = () => page.getByRole("listbox", { name: "Presets" });
const reset = () => page.getByRole("button", { name: "Reset" });
// ICU spaces a range's dash with thin spaces.
const chipText = () => chip().element().textContent?.replace(/\s+/g, " ");
const day = (date: string) => {
  const element = document.querySelector<HTMLElement>(
    `[data-slot="calendar-day"][data-value="${date}"]`,
  );
  if (!element) throw new Error(`No day ${date} on screen`);
  return element;
};
const localDay = (offset = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");
};

async function render(story: Parameters<typeof createElement>[0]) {
  root?.render(createElement(story));
  await expect.element(bar()).toBeVisible();
}

it("always shows the defaulted chip with no ×, and leaves the default out of the URL", async () => {
  await render(Default);
  await expect.element(chip()).toHaveTextContent("Last 30 days");
  expect(page.getByRole("button", { name: "Remove Time filter" }).query()).toBeNull();
  expect(reset().query()).toBeNull();
  expect(url()).toBe("(empty)");
  // A preset becomes only a lower bound, 30 days before the request's `now`.
  const { resolved } = request();
  expect(resolved.to).toBeUndefined();
  expect(Date.now() - Date.parse(resolved.from)).toBeGreaterThanOrEqual(720 * 3_600_000);
});

it("applies a preset, closes, writes its id to the URL, and Reset returns to the default", async () => {
  await render(Default);
  await userEvent.click(chip());
  await expect.element(presets()).toBeVisible();
  // The preset list takes the keys, with no clear row.
  await expect
    .poll(() => [...presets().element().querySelectorAll("[cmdk-item]")].map((i) => i.textContent))
    .toEqual(["Last 24 hours", "Last 7 days", "Last 30 days", "Last 90 days"]);
  await userEvent.click(presets().getByRole("option", { name: "Last 7 days" }));
  await expect.element(presets()).not.toBeInTheDocument();
  await expect.element(chip()).toHaveTextContent("Last 7 days");
  await expect.poll(url).toBe(`?filters={"time":"7d"}`);
  await userEvent.click(reset());
  await expect.poll(url).toBe("(empty)");
  await expect.element(chip()).toHaveTextContent("Last 30 days");
});

it("shows a linked range's days and picks a new range on the two-month calendar", async () => {
  await render(FromLink);
  await expect.poll(chipText).toBe("Nov 2 – 8, 2026");
  await userEvent.click(chip());
  // The range ends in the second month shown.
  await expect.poll(() => document.querySelectorAll('[data-slot="calendar-grid"]').length).toBe(2);
  expect(day("2026-11-08").closest('[data-slot="calendar-grid"]')).toBe(
    document.querySelectorAll('[data-slot="calendar-grid"]')[1],
  );
  await userEvent.click(day("2026-10-05"));
  await userEvent.click(day("2026-10-10"));
  await expect.poll(url).toBe(`?filters={"time":{"from":"2026-10-05","to":"2026-10-10"}}`);
  await expect.poll(chipText).toBe("Oct 5 – 10, 2026");
  await expect.element(presets()).not.toBeInTheDocument();
  // The adapter gets the viewer's local start of the first day and end of the last.
  const { resolved } = request();
  expect(new Date(resolved.from)).toEqual(new Date(2026, 9, 5));
  expect(new Date(resolved.to)).toEqual(new Date(2026, 9, 10, 23, 59, 59, 999));
});

it("keeps days after today out of the picker", async () => {
  await render(Default);
  await userEvent.click(chip());
  await expect.element(presets()).toBeVisible();
  expect(day(localDay()).hasAttribute("data-disabled")).toBe(false);
  const tomorrow = document.querySelector<HTMLElement>(
    `[data-slot="calendar-day"][data-value="${localDay(1)}"]`,
  );
  if (tomorrow) expect(tomorrow.hasAttribute("data-disabled")).toBe(true);
});
