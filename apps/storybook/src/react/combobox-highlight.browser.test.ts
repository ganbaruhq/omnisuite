import { composeStories } from "@storybook/react-vite";
import { createElement, type ComponentType } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxList,
} from "@omnisuite/ui/components/combobox";
import * as stories from "./combobox.stories";
import {
  emulateReducedMotion,
  expectHidden,
  expectOn,
  expectSettledOn,
  gapsBetween,
  highlightOf,
  isShown,
  movingProperties,
  nextFrames,
  recordHighlightTransitions,
  recordTransitions,
  settled,
} from "./list-highlight.helpers";
import "../styles.css";

const { Default } = composeStories(stories);

const teams = Array.from({ length: 30 }, (_, index) => {
  const label = `Team ${String(index + 1).padStart(2, "0")}`;
  return { value: label.toLowerCase().replace(" ", "-"), label };
});
// A list taller than its popup, left to the combobox's defaults.
const LongList = () =>
  createElement(
    Combobox,
    { items: teams },
    createElement(ComboboxInput, { "aria-label": "Team", className: "w-64" }),
    createElement(
      ComboboxContent,
      null,
      createElement(ComboboxEmpty, null, "No results found."),
      createElement(ComboboxList),
    ),
  );

// The Default story's owners, with the first-match highlight turned off.
const NoAutoHighlight = () =>
  createElement(
    Combobox,
    {
      items: [
        { value: "design", label: "Design" },
        { value: "engineering", label: "Engineering" },
      ],
      autoHighlight: false,
    },
    createElement(ComboboxInput, { "aria-label": "Owner", className: "w-64" }),
    createElement(
      ComboboxContent,
      null,
      createElement(ComboboxEmpty, null, "No results found."),
      createElement(ComboboxList),
    ),
  );

// Two labelled groups with a separator between them.
const GroupedList = () =>
  createElement(
    Combobox,
    {
      items: [
        { type: "group" as const, label: "Product", items: teams.slice(0, 2) },
        { type: "separator" as const },
        { type: "group" as const, label: "Operations", items: teams.slice(2, 3) },
      ],
    },
    createElement(ComboboxInput, { "aria-label": "Owner", className: "w-64" }),
    createElement(ComboboxContent, null, createElement(ComboboxList)),
  );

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

const option = (name: string) => page.getByRole("option", { name }).element();
const highlighted = (name: string) => option(name).hasAttribute("data-highlighted");
const input = (story: ComponentType) =>
  page.getByRole("combobox", { name: story === LongList ? "Team" : "Owner" });

// The list hosts the highlight and scrolls; the popup around it also holds the input.
const findList = () => document.querySelector<HTMLElement>('[data-slot="combobox-list"]');
async function listOpen() {
  await expect.poll(findList).not.toBeNull();
  const list = findList()!;
  const popup = list.closest('[data-slot="combobox-content"]');
  if (popup) await settled(popup);
  return list;
}

// Focus the input and press ArrowDown: the list opens and the arrow keys move from there.
async function open(story: ComponentType) {
  root?.render(createElement(story));
  await expect.element(input(story)).toBeVisible();
  await userEvent.click(input(story));
  await userEvent.keyboard("{ArrowDown}");
  return listOpen();
}

it("follows the option under the pointer and the arrow keys, which keep data-highlighted", async () => {
  const list = await open(Default);
  expect(getComputedStyle(list).position).not.toBe("static");
  const highlight = highlightOf(list);
  expect(highlight.getAttribute("aria-hidden")).toBe("true");
  expect(highlight.hasAttribute("role")).toBe(false);

  await userEvent.hover(option("Engineering"));
  await expect.poll(() => highlighted("Engineering")).toBe(true);
  await expectSettledOn(highlight, option("Engineering"));

  const glide = recordTransitions(highlight);
  await userEvent.keyboard("{ArrowUp}");
  await expect.poll(() => highlighted("Design")).toBe(true);
  await expectSettledOn(highlight, option("Design"));
  glide.stop();
  expect(movingProperties(glide.properties)).toContain("translate");

  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(() => highlighted("Engineering")).toBe(true);
  await expectSettledOn(highlight, option("Engineering"));
});

it("opens already on the highlighted option, without gliding there", async () => {
  const transitions = recordHighlightTransitions();
  const list = await open(Default);
  const target = list.querySelector('[role="option"][data-highlighted]');
  expect(target).not.toBeNull();
  await nextFrames();
  expectOn(highlightOf(list), target!);
  transitions.stop();
  expect(movingProperties(transitions.properties)).toEqual([]);
});

it("moves to the first match as typing filters the list, without being asked to", async () => {
  root?.render(createElement(LongList));
  await userEvent.click(input(LongList));
  await userEvent.keyboard("Team 2");
  const list = await listOpen();
  const highlight = highlightOf(list);
  await expect.poll(() => highlighted("Team 20")).toBe(true);
  await expectSettledOn(highlight, option("Team 20"));

  await userEvent.keyboard("5");
  await expect.poll(() => highlighted("Team 25")).toBe(true);
  await expectSettledOn(highlight, option("Team 25"));

  // Nothing matches: no row, no highlight.
  await userEvent.keyboard("x");
  await expect.poll(() => list.querySelector('[role="option"]')).toBeNull();
  await expectHidden(highlight);

  await userEvent.keyboard("{Backspace}{Backspace}");
  await expect.poll(() => highlighted("Team 20")).toBe(true);
  await expectSettledOn(highlight, option("Team 20"));
});

it("moves to the first match when filtering removes its option", async () => {
  const list = await open(Default);
  const highlight = highlightOf(list);
  await userEvent.hover(option("Engineering"));
  await expectSettledOn(highlight, option("Engineering"));

  await userEvent.keyboard("{Control>}a{/Control}Des");
  await expect.poll(() => highlighted("Design")).toBe(true);
  await expectSettledOn(highlight, option("Design"));
});

it("hides when filtering removes its option, with autoHighlight turned off", async () => {
  const list = await open(NoAutoHighlight);
  const highlight = highlightOf(list);
  await userEvent.hover(option("Engineering"));
  await expectSettledOn(highlight, option("Engineering"));

  // Without autoHighlight the combobox clears the highlight with its option.
  await userEvent.keyboard("{Control>}a{/Control}Des");
  await expect.poll(() => document.querySelector('[role="option"][data-highlighted]')).toBeNull();
  await expectHidden(highlight);
});

it("stays on its option while the list scrolls", async () => {
  const list = await open(LongList);
  const highlight = highlightOf(list);
  expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
  await userEvent.hover(option("Team 03"));
  await expectSettledOn(highlight, option("Team 03"));

  list.scrollTop = 60;
  await nextFrames();
  expectOn(highlight, option("Team 03"));

  // The arrow keys scroll the highlighted option into view; the highlight goes with it.
  await userEvent.keyboard("{ArrowDown>10/}");
  await expect.poll(() => highlighted("Team 13")).toBe(true);
  await expectSettledOn(highlight, option("Team 13"));
  expect(list.scrollTop).toBeGreaterThan(60);
});

it("never sits on a disabled option, even one that carries data-highlighted", async () => {
  const list = await open(Default);
  const highlight = highlightOf(list);
  await userEvent.hover(option("Engineering"));
  await expectSettledOn(highlight, option("Engineering"));

  // The pointer goes through a disabled option and the arrow keys skip it.
  await userEvent.hover(option("Archived"), { force: true });
  await nextFrames();
  expect(highlighted("Archived")).toBe(false);
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(() => highlighted("Engineering")).toBe(false);
  expect(highlighted("Archived")).toBe(false);
  const current = list.querySelector('[role="option"][data-highlighted]');
  expect(current).not.toBeNull();
  await expectSettledOn(highlight, current!);

  // An option that becomes disabled while highlighted keeps the attribute; the highlight leaves.
  current!.setAttribute("data-disabled", "");
  await expectHidden(highlight);
  expect(current!.hasAttribute("data-highlighted")).toBe(true);
});

it("moves without gliding under reduced motion, keeping the fade", async () => {
  await emulateReducedMotion();
  const list = await open(Default);
  const highlight = highlightOf(list);
  await userEvent.hover(option("Design"));
  await expectSettledOn(highlight, option("Design"));

  const move = recordTransitions(highlight);
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(() => highlighted("Engineering")).toBe(true);
  await nextFrames();
  expectOn(highlight, option("Engineering"));
  move.stop();
  expect(movingProperties(move.properties)).toEqual([]);
  expect(getComputedStyle(highlight).transitionProperty).toBe("opacity");
});

const colorOf = (className: string, property: "color" | "backgroundColor") => {
  const probe = document.body.appendChild(document.createElement("span"));
  probe.className = className;
  const value = getComputedStyle(probe)[property];
  probe.remove();
  return value;
};

it("draws options 2px apart and paints the highlight, not the option", async () => {
  const list = await open(Default);
  const design = option("Design");
  expect(
    option("Engineering").getBoundingClientRect().top - design.getBoundingClientRect().bottom,
  ).toBe(2);

  await userEvent.hover(design);
  const highlight = highlightOf(list);
  await expectSettledOn(highlight, design);
  expect(getComputedStyle(design).backgroundColor).toBe("rgba(0, 0, 0, 0)");
  expect(getComputedStyle(design).color).toBe(colorOf("text-accent-foreground", "color"));
  expect(getComputedStyle(highlight).backgroundColor).toBe(colorOf("bg-accent", "backgroundColor"));
  expect(isShown(highlight)).toBe(true);
});

it("spaces only options 2px apart, leaving separators and group labels as they were", async () => {
  const list = await open(GroupedList);
  const [product, operations] = list.querySelectorAll('[data-slot="combobox-group-label"]');
  const separator = list.querySelector('[data-slot="combobox-separator"]');
  if (!product || !operations || !separator) throw new Error("Not grouped");
  expect(gapsBetween(product, option("Team 01"), option("Team 02"), separator, operations)).toEqual(
    [0, 2, 4, 4],
  );
  expect(gapsBetween(operations, option("Team 03"))).toEqual([0]);
});
