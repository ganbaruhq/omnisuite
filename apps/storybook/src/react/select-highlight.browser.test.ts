import { composeStories } from "@storybook/react-vite";
import { createElement, type ComponentType } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@omnisuite/ui/components/select";
import * as stories from "./select.stories";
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
const teamGroup = (label: string, members: typeof teams) =>
  createElement(
    SelectGroup,
    null,
    createElement(SelectLabel, null, label),
    members.map((team) =>
      createElement(SelectItem, { key: team.value, value: team.value }, team.label),
    ),
  );
// A list taller than its popup, in two labelled groups.
const LongList = () =>
  createElement(
    Select,
    { items: teams, defaultValue: "team-01" },
    createElement(
      SelectTrigger,
      { className: "w-64", "aria-label": "Owner" },
      createElement(SelectValue),
    ),
    createElement(
      SelectContent,
      { className: "max-h-56" },
      teamGroup("Product", teams.slice(0, 10)),
      teamGroup("Operations", teams.slice(10)),
    ),
  );

// Two groups one after another, then a separator and a third.
const GroupedList = () =>
  createElement(
    Select,
    { items: teams, defaultValue: "team-01" },
    createElement(
      SelectTrigger,
      { className: "w-64", "aria-label": "Owner" },
      createElement(SelectValue),
    ),
    createElement(
      SelectContent,
      null,
      teamGroup("Product", teams.slice(0, 2)),
      teamGroup("Design", teams.slice(2, 3)),
      createElement(SelectSeparator),
      teamGroup("Operations", teams.slice(3, 4)),
    ),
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
const trigger = () => page.getByRole("combobox", { name: "Owner" });
const highlighted = (name: string) => option(name).hasAttribute("data-highlighted");

const popupOf = (list: Element) => {
  const popup = list.closest('[data-slot="select-content"]');
  if (!popup) throw new Error("The list is not in a popup");
  return popup;
};

// The option the select highlights once it settles; never a disabled one here.
async function highlightedOption(list: Element) {
  await expect.poll(() => list.querySelector('[role="option"][data-highlighted]')).not.toBeNull();
  return list.querySelector('[role="option"][data-highlighted]')!;
}

// Opened by the pointer: a select rendered already open ignores the pointer until it reopens.
async function open(story: ComponentType = Default) {
  root?.render(createElement(story));
  await userEvent.click(trigger());
  // The highlight lives in the list (the listbox), which scrolls inside the popup.
  const list = await page.getByRole("listbox").findElement();
  await settled(popupOf(list));
  return list;
}

it("follows the option under the pointer and the arrow keys, which keep data-highlighted", async () => {
  const list = await open();
  expect(getComputedStyle(list).position).not.toBe("static");
  const highlight = highlightOf(list);
  expect(highlight.getAttribute("aria-hidden")).toBe("true");
  expect(highlight.hasAttribute("role")).toBe(false);

  await userEvent.hover(option("Engineering"));
  await expectSettledOn(highlight, option("Engineering"));
  expect(highlighted("Engineering")).toBe(true);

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

it("opens already on the highlighted option, without gliding there, every time", async () => {
  const transitions = recordHighlightTransitions();
  root?.render(createElement(Default));
  await expect.element(trigger()).toBeVisible();
  (trigger().element() as HTMLElement).focus();
  await userEvent.keyboard("{ArrowDown}");
  let list = await page.getByRole("listbox").findElement();
  await expect.poll(() => highlighted("Design")).toBe(true);
  await nextFrames();
  expectOn(highlightOf(list), option("Design"));

  await settled(popupOf(list));
  await userEvent.keyboard("{ArrowDown}");
  await expectSettledOn(highlightOf(list), option("Engineering"));
  await userEvent.keyboard("{Escape}");
  await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");
  // The closed popup can stay mounted; it is gone once its exit animation ends.
  await expect.poll(() => list.isConnected && list.checkVisibility()).toBe(false);
  transitions.properties.length = 0;

  await userEvent.keyboard("{ArrowDown}");
  list = await page.getByRole("listbox").findElement();
  await expect.poll(() => highlighted("Design")).toBe(true);
  await nextFrames();
  expectOn(highlightOf(list), option("Design"));
  transitions.stop();
  expect(movingProperties(transitions.properties)).toEqual([]);
});

it("never sits on a disabled option, even one that carries data-highlighted", async () => {
  const list = await open();
  const highlight = highlightOf(list);
  await userEvent.hover(option("Engineering"));
  await expectSettledOn(highlight, option("Engineering"));

  // The pointer goes through a disabled option and the arrow keys skip it, so the highlight
  // stays with the option the select keeps highlighted.
  await userEvent.hover(option("Archived"), { force: true });
  await nextFrames();
  expect(highlighted("Archived")).toBe(false);
  await expectSettledOn(highlight, await highlightedOption(list));
  await userEvent.hover(option("Engineering"));
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(() => highlighted("Engineering")).toBe(false);
  expect(highlighted("Archived")).toBe(false);
  const current = await highlightedOption(list);
  await expectSettledOn(highlight, current);

  // An option that becomes disabled while highlighted keeps the attribute; the highlight leaves.
  current.setAttribute("data-disabled", "");
  await expectHidden(highlight);
  expect(current.hasAttribute("data-highlighted")).toBe(true);
});

it("moves without gliding under reduced motion, keeping the fade", async () => {
  await emulateReducedMotion();
  const list = await open();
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
  const list = await open();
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

it("stays on its option while the list scrolls, in groups 2px apart", async () => {
  const list = await open(LongList);
  const scroller = popupOf(list) as HTMLElement;
  const highlight = highlightOf(list);
  const [first, second] = [option("Team 02"), option("Team 03")];
  expect(second.getBoundingClientRect().top - first.getBoundingClientRect().bottom).toBe(2);

  await userEvent.hover(first);
  await expectSettledOn(highlight, first);
  scroller.scrollTop += 40;
  await nextFrames();
  expectOn(highlight, first);

  await userEvent.keyboard("{End}");
  await expectSettledOn(highlight, option("Team 30"));
});

it("spaces only options 2px apart, leaving groups, separators and labels as they were", async () => {
  const list = await open(GroupedList);
  const groups = [...list.querySelectorAll('[data-slot="select-group"]')];
  const labels = [...list.querySelectorAll('[data-slot="select-group-label"]')];
  const separator = list.querySelector('[data-slot="select-separator"]');
  if (groups.length !== 3 || labels.length !== 3 || !separator) throw new Error("Not grouped");
  expect(gapsBetween(labels[0]!, option("Team 01"), option("Team 02"))).toEqual([0, 2]);
  expect(gapsBetween(groups[0]!, groups[1]!, separator, groups[2]!)).toEqual([8, 4, 4]);
});
