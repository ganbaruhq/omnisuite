import { composeStories } from "@storybook/react-vite";
import { createElement, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@omnisuite/ui/components/command";
import * as stories from "./command.stories";
import {
  emulateReducedMotion,
  expectHidden,
  expectOn,
  expectSettledOn,
  gapsBetween,
  isShown,
  movingProperties,
  nextFrames,
  recordHighlightTransitions,
  recordTransitions,
} from "./list-highlight.helpers";
import "../styles.css";

const { Default } = composeStories(stories);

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

// Option names include their shortcut ("New collection⌘N").
const item = (name: string) => page.getByRole("option", { name, exact: false }).element();
const input = () => page.getByRole("combobox", { name: "Search commands" });
const isSelected = (name: string) => item(name).getAttribute("data-selected") === "true";

async function render(element: ReactElement) {
  root?.render(element);
  const list = await page.getByRole("listbox").findElement();
  const highlight = list.querySelector<HTMLElement>('[data-slot="list-highlight"]');
  if (!highlight) throw new Error("The command list has no ListHighlight");
  return highlight;
}

it("covers its item inside an ancestor scaled differently across and down", async () => {
  const highlight = await render(
    createElement(
      "div",
      { style: { transform: "scale(1, 0.5)", transformOrigin: "0 0" } },
      createElement(Default),
    ),
  );
  await userEvent.hover(item("Open collection"));
  await expect.poll(() => isSelected("Open collection")).toBe(true);
  await expectSettledOn(highlight, item("Open collection"));
});

it("opens on the selected item without gliding there, and follows the pointer and arrow keys", async () => {
  const transitions = recordHighlightTransitions();
  const highlight = await render(createElement(Default));
  expect(highlight.getAttribute("aria-hidden")).toBe("true");
  await expect.poll(() => isSelected("New collection")).toBe(true);
  await nextFrames();
  expectOn(highlight, item("New collection"));
  transitions.stop();
  expect(movingProperties(transitions.properties)).toEqual([]);

  await userEvent.hover(item("Open collection"));
  await expect.poll(() => isSelected("Open collection")).toBe(true);
  await expectSettledOn(highlight, item("Open collection"));

  await userEvent.click(input());
  const glide = recordTransitions(highlight);
  await userEvent.keyboard("{ArrowUp}");
  await expect.poll(() => isSelected("New collection")).toBe(true);
  await expectSettledOn(highlight, item("New collection"));
  glide.stop();
  expect(movingProperties(glide.properties)).toContain("translate");

  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(() => isSelected("Open collection")).toBe(true);
  await expectSettledOn(highlight, item("Open collection"));
});

it("moves to the newly selected item as filtering changes the list, and hides when nothing matches", async () => {
  const highlight = await render(createElement(Default));
  await expectSettledOn(highlight, item("New collection"));

  await userEvent.fill(input(), "open");
  await expect.poll(() => isSelected("Open collection")).toBe(true);
  await expectSettledOn(highlight, item("Open collection"));

  await userEvent.fill(input(), "new");
  await expect.poll(() => isSelected("New collection")).toBe(true);
  await expectSettledOn(highlight, item("New collection"));

  await userEvent.fill(input(), "collection");
  await expect.poll(() => isSelected("New collection")).toBe(true);
  await expectSettledOn(highlight, item("New collection"));

  await userEvent.fill(input(), "no such command");
  await expect.element(page.getByText("No results found.")).toBeVisible();
  await expectHidden(highlight);

  await userEvent.fill(input(), "");
  await expectSettledOn(highlight, item("New collection"));
});

it("never sits on a disabled item, which still carries data-selected", async () => {
  const highlight = await render(createElement(Default));
  await userEvent.hover(item("Open collection"));
  await expectSettledOn(highlight, item("Open collection"));

  // cmdk selects disabled items neither by pointer (they take none) nor by keys.
  await userEvent.hover(item("Delete collection"), { force: true });
  await userEvent.click(input());
  await userEvent.keyboard("{ArrowDown}");
  expect(item("Delete collection").getAttribute("data-selected")).toBe("false");
  await expectSettledOn(highlight, item("Open collection"));
});

it("hides when the selected item is disabled", async () => {
  const highlight = await render(
    createElement(
      Command,
      { className: "w-80", value: "Delete collection" },
      createElement(CommandInput, { "aria-label": "Search commands" }),
      createElement(
        CommandList,
        null,
        createElement(CommandItem, null, "Open collection"),
        createElement(CommandItem, { disabled: true }, "Delete collection"),
      ),
    ),
  );
  await expect.poll(() => isSelected("Delete collection")).toBe(true);
  await nextFrames();
  expect(isShown(highlight)).toBe(false);
});

it("moves without gliding under reduced motion, keeping the fade", async () => {
  await emulateReducedMotion();
  const highlight = await render(createElement(Default));
  await expectSettledOn(highlight, item("New collection"));
  await userEvent.click(input());

  const move = recordTransitions(highlight);
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(() => isSelected("Open collection")).toBe(true);
  await nextFrames();
  expectOn(highlight, item("Open collection"));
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

it("draws rows 2px apart and paints the highlight, not the item", async () => {
  const highlight = await render(createElement(Default));
  const first = item("New collection");
  const second = item("Open collection");
  expect(second.getBoundingClientRect().top - first.getBoundingClientRect().bottom).toBe(2);

  await expectSettledOn(highlight, first);
  expect(getComputedStyle(first).backgroundColor).toBe("rgba(0, 0, 0, 0)");
  expect(getComputedStyle(highlight).backgroundColor).toBe(colorOf("bg-accent", "backgroundColor"));
  // Only the selected row takes the selected text colour (cmdk marks the rest "false").
  const shortcut = (row: Element) => row.querySelector('[data-slot="command-shortcut"]');
  expect(getComputedStyle(shortcut(first)!).color).toBe(colorOf("text-foreground", "color"));
  await userEvent.hover(second);
  await expectSettledOn(highlight, second);
  expect(getComputedStyle(shortcut(first)!).color).toBe(colorOf("text-muted-foreground", "color"));
});

const LongCommand = () =>
  createElement(
    Command,
    { className: "w-80" },
    createElement(CommandInput, { "aria-label": "Search commands" }),
    createElement(
      CommandList,
      { className: "max-h-48" },
      createElement(
        CommandGroup,
        { heading: "Collections" },
        Array.from({ length: 30 }, (_, index) =>
          createElement(
            CommandItem,
            { key: index },
            `Collection ${String(index + 1).padStart(2, "0")}`,
          ),
        ),
      ),
    ),
  );

it("stays on its row while the list scrolls", async () => {
  const highlight = await render(createElement(LongCommand));
  const list = page.getByRole("listbox").element();
  await expectSettledOn(highlight, item("Collection 01"));

  await userEvent.click(input());
  await userEvent.keyboard("{ArrowDown}");
  await expectSettledOn(highlight, item("Collection 02"));
  list.scrollTop = 120;
  await nextFrames();
  expectOn(highlight, item("Collection 02"));

  await userEvent.keyboard("{End}");
  await expectSettledOn(highlight, item("Collection 30"));
  expect(list.scrollTop).toBeGreaterThan(120);
  const row = item("Collection 30").getBoundingClientRect();
  const box = list.getBoundingClientRect();
  expect(row.bottom).toBeLessThanOrEqual(box.bottom + 0.5);
});

it("spaces only items 2px apart, leaving separators and group headings as they were", async () => {
  await render(
    createElement(
      Command,
      null,
      createElement(
        CommandList,
        null,
        createElement(
          CommandGroup,
          { heading: "Collections" },
          createElement(CommandItem, null, "New collection"),
          createElement(CommandItem, null, "Open collection"),
        ),
        createElement(CommandSeparator),
        createElement(
          CommandGroup,
          { heading: "Help" },
          createElement(CommandItem, null, "Keyboard shortcuts"),
        ),
      ),
    ),
  );
  const groups = [...document.querySelectorAll('[data-slot="command-group"]')];
  const headings = [...document.querySelectorAll("[cmdk-group-heading]")];
  const separator = document.querySelector('[data-slot="command-separator"]');
  if (groups.length !== 2 || headings.length !== 2 || !separator) throw new Error("Not grouped");
  expect(
    gapsBetween(headings[0]!, item("New collection"), item("Open collection")),
  ).toEqual([0, 2]);
  expect(gapsBetween(groups[0]!, separator, groups[1]!)).toEqual([4, 4]);
  expect(gapsBetween(headings[1]!, item("Keyboard shortcuts"))).toEqual([0]);
});
