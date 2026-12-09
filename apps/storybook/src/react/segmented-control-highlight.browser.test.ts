import { composeStories } from "@storybook/react-vite";
import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { SegmentedRadio, SegmentedRadioGroup } from "@omnisuite/ui/components/segmented-control";
import * as stories from "./segmented-control.stories";
import {
  emulateReducedMotion,
  highlightOf,
  isShown,
  movingProperties,
  nextFrames,
  recordTransitions,
} from "./list-highlight.helpers";
import "../styles.css";

const { Default, Sizes, Navigation } = composeStories(stories);

let root: Root | undefined;
let container: HTMLElement;
beforeEach(async () => {
  await page.viewport(1280, 900);
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
});
afterEach(async () => {
  await emulateReducedMotion(false);
  root?.unmount();
  container.remove();
});

// Segments are a fraction of a pixel tall and wide, and the indicator takes their layout size in
// whole pixels, as it always has: it covers a segment to within a pixel.
const box = (element: Element) => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return [left, top, width, height];
};
const covers = (highlight: Element, item: Element) =>
  isShown(highlight) && box(highlight).every((value, i) => Math.abs(value - box(item)[i]!) <= 1);
const expectOn = (highlight: Element, item: Element) =>
  expect(
    covers(highlight, item),
    `covers ${box(item).join(" ")}: ${box(highlight).join(" ")}`,
  ).toBe(true);
const expectSettledOn = (highlight: Element, item: Element) =>
  expect.poll(() => covers(highlight, item), { timeout: 2000 }).toBe(true);

const radio = (name: string) => page.getByRole("radio", { name });
const group = () => page.getByRole("radiogroup", { name: "Calendar view" }).element();

async function renderDefault() {
  root?.render(createElement(Default));
  await expect.element(radio("Month")).toBeChecked();
  return highlightOf(group());
}

it("keeps its public slot: the indicator is still the segmented control's", async () => {
  const highlight = await renderDefault();
  expect(highlight.getAttribute("data-slot")).toBe("segmented-control-indicator");
});

it("sits under the checked segment from the first frame", async () => {
  const highlight = await renderDefault();
  expectOn(highlight, radio("Month").element());
});

it("slides under the segment a click checks", async () => {
  const highlight = await renderDefault();
  const transitions = recordTransitions(highlight);
  await userEvent.click(radio("Week"));
  await expect.element(radio("Week")).toBeChecked();
  await expectSettledOn(highlight, radio("Week").element());
  transitions.stop();
  expect(transitions.properties).toContain("translate");
  // The segment hands its own pill over to the highlight.
  expect(getComputedStyle(radio("Week").element()).backgroundColor).toBe("rgba(0, 0, 0, 0)");
});

it("follows the segment the arrow keys check", async () => {
  const highlight = await renderDefault();
  await userEvent.click(radio("Month"));
  await userEvent.keyboard("{ArrowRight}");
  await expect.element(radio("Week")).toBeChecked();
  await expectSettledOn(highlight, radio("Week").element());
  await userEvent.keyboard("{ArrowRight}");
  await expect.element(radio("List")).toBeChecked();
  await expectSettledOn(highlight, radio("List").element());
  await userEvent.keyboard("{ArrowLeft}");
  await expect.element(radio("Week")).toBeChecked();
  await expectSettledOn(highlight, radio("Week").element());
});

it("keeps the slide it had: 200ms ease-in-out, no fade", async () => {
  const highlight = await renderDefault();
  const style = getComputedStyle(highlight);
  expect(style.transitionProperty).toBe("width, height, translate");
  expect(style.transitionDuration).toBe("0.2s");
  // Tailwind's ease-in-out.
  expect(style.transitionTimingFunction).toBe("cubic-bezier(0.4, 0, 0.2, 1)");
});

it("marks the current page of a navigation", async () => {
  root?.render(createElement(Navigation));
  const nav = page.getByRole("navigation", { name: "Workspace sections" });
  await expect.element(nav).toBeVisible();
  const current = page.getByRole("link", { name: "Overview" });
  await expectSettledOn(highlightOf(nav.element()), current.element());
});

it("follows each control size", async () => {
  root?.render(createElement(Sizes));
  await expect.poll(() => container.querySelectorAll('[role="radiogroup"]').length).toBe(5);
  for (const each of container.querySelectorAll('[role="radiogroup"]')) {
    await expectSettledOn(highlightOf(each), each.querySelector("[data-checked]")!);
  }
});

it("still marks the checked segment after a touch", async () => {
  const highlight = await renderDefault();
  await expectSettledOn(highlight, radio("Month").element());
  // A mouse moving afterwards would show it again, so watch it the whole time.
  let hidden = false;
  const watch = new MutationObserver(() => (hidden ||= !isShown(highlight)));
  watch.observe(highlight, { attributes: true, attributeFilter: ["data-visible"] });
  radio("Week")
    .element()
    .dispatchEvent(new PointerEvent("pointerdown", { pointerType: "touch", bubbles: true }));
  await nextFrames();
  watch.disconnect();
  expect(hidden, "hid after the touch").toBe(false);
  expectOn(highlight, radio("Month").element());
  // A key counts as a mouse again, for the lists rendered after this test.
  await userEvent.keyboard("{Shift}");
});

it("still marks a checked segment that is disabled", async () => {
  root?.render(
    createElement(
      SegmentedRadioGroup,
      { defaultValue: "week", "aria-label": "Calendar view" },
      createElement(SegmentedRadio, { value: "month" }, "Month"),
      createElement(SegmentedRadio, { value: "week", disabled: true }, "Week"),
    ),
  );
  await expect.element(radio("Week")).toBeChecked();
  await expectSettledOn(highlightOf(group()), radio("Week").element());
});

it("moves without sliding under reduced motion", async () => {
  await emulateReducedMotion();
  const highlight = await renderDefault();
  const transitions = recordTransitions(highlight);
  await userEvent.click(radio("Week"));
  await expect.element(radio("Week")).toBeChecked();
  await nextFrames();
  expectOn(highlight, radio("Week").element());
  transitions.stop();
  expect(movingProperties(transitions.properties)).toEqual([]);
  expect(isShown(highlight)).toBe(true);
});
