import { composeStories } from "@storybook/react-vite";
import { createElement, type ComponentType } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { Button } from "@omnisuite/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@omnisuite/ui/components/dropdown-menu";
import * as stories from "./dropdown-menu.stories";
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

const { Default, Choices, Nested } = composeStories(stories);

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

const roles = {
  Pinned: "menuitemcheckbox",
  Name: "menuitemradio",
  "Last updated": "menuitemradio",
};
const itemLocator = (name: string) =>
  page.getByRole(roles[name as keyof typeof roles] ?? "menuitem", { name, exact: false });
const item = (name: string) => itemLocator(name).element();
const menuOf = (element: Element) => {
  const menu = element.closest('[role="menu"]');
  if (!menu) throw new Error("Not in a menu");
  return menu;
};
const trigger = () => page.getByRole("button", { name: "Actions" });

// Default starts closed; the other stories start open.
async function openByPointer(story: ComponentType) {
  root?.render(createElement(story));
  if (story === Default) await userEvent.click(trigger());
  const menu = await page.getByRole("menu").findElement();
  await settled(menu);
  return menu;
}

async function openByKeyboard(story: ComponentType) {
  root?.render(createElement(story));
  await expect.element(trigger()).toBeVisible();
  (trigger().element() as HTMLElement).focus();
  await userEvent.keyboard("{ArrowDown}");
  return page.getByRole("menu").findElement();
}

it("follows the item under the pointer and the arrow keys, which keep data-highlighted", async () => {
  const menu = await openByPointer(Choices);
  const highlight = highlightOf(menu);
  expect(highlight.getAttribute("aria-hidden")).toBe("true");
  expect(highlight.hasAttribute("role")).toBe(false);

  await userEvent.hover(item("Pinned"));
  await expectSettledOn(highlight, item("Pinned"));
  expect(item("Pinned").hasAttribute("data-highlighted")).toBe(true);

  await userEvent.hover(item("Last updated"));
  await expectSettledOn(highlight, item("Last updated"));

  const glide = recordTransitions(highlight);
  await userEvent.keyboard("{ArrowUp}");
  expect(item("Name").hasAttribute("data-highlighted")).toBe(true);
  await expectSettledOn(highlight, item("Name"));
  glide.stop();
  expect(movingProperties(glide.properties)).toContain("translate");

  await userEvent.keyboard("{ArrowDown}");
  await expectSettledOn(highlight, item("Last updated"));
  expect(item("Last updated").hasAttribute("data-highlighted")).toBe(true);
});

it("opens already on the highlighted item, without gliding there, every time", async () => {
  const transitions = recordHighlightTransitions();
  const menu = await openByKeyboard(Default);
  await expect.poll(() => item("Rename").hasAttribute("data-highlighted")).toBe(true);
  await nextFrames();
  expectOn(highlightOf(menu), item("Rename"));

  await userEvent.keyboard("{ArrowDown}{ArrowDown}");
  await expectSettledOn(highlightOf(menu), item("Delete"));
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => document.querySelector('[role="menu"]')).toBeNull();
  transitions.properties.length = 0;

  (trigger().element() as HTMLElement).focus();
  await userEvent.keyboard("{ArrowDown}");
  const reopened = await page.getByRole("menu").findElement();
  await expect.poll(() => item("Rename").hasAttribute("data-highlighted")).toBe(true);
  await nextFrames();
  expectOn(highlightOf(reopened), item("Rename"));
  transitions.stop();
  expect(movingProperties(transitions.properties)).toEqual([]);
});

it("gives a submenu its own highlight while the parent keeps its row", async () => {
  const menu = await openByPointer(Nested);
  await userEvent.hover(item("Share"));
  await expectSettledOn(highlightOf(menu), item("Share"));

  const submenu = menuOf(await itemLocator("Copy link").findElement());
  expect(submenu).not.toBe(menu);
  await settled(submenu);
  await userEvent.hover(item("Copy link"));
  await expectSettledOn(highlightOf(submenu), item("Copy link"));
  await expectSettledOn(highlightOf(menu), item("Share"));

  await userEvent.keyboard("{ArrowUp}");
  await expectSettledOn(highlightOf(submenu), item("Email"));
  await expectSettledOn(highlightOf(menu), item("Share"));
});

it("leaves disabled items, which still carry data-highlighted", async () => {
  const menu = await openByKeyboard(Default);
  const highlight = highlightOf(menu);
  await expectSettledOn(highlight, item("Rename"));

  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(() => item("Duplicate").hasAttribute("data-highlighted")).toBe(true);
  await expectHidden(highlight);

  await userEvent.keyboard("{ArrowDown}");
  await expectSettledOn(highlight, item("Delete"));
});

it("fades out when the pointer leaves the menu, one motion tier faster than it moves", async () => {
  const menu = await openByPointer(Default);
  const highlight = highlightOf(menu);
  await userEvent.hover(item("Rename"));
  await expectSettledOn(highlight, item("Rename"));
  expect(getComputedStyle(highlight).transitionDuration).toBe("0.16s");
  await userEvent.hover(trigger());
  await expectHidden(highlight);
  expect(getComputedStyle(highlight).transitionDuration).toBe("0.12s");
});

it("shows nothing once the latest pointer is a touch", async () => {
  const menu = await openByPointer(Default);
  const highlight = highlightOf(menu);
  await userEvent.hover(item("Rename"));
  await expectSettledOn(highlight, item("Rename"));
  menu.dispatchEvent(
    new PointerEvent("pointerdown", { pointerType: "touch", bubbles: true, composed: true }),
  );
  await expectHidden(highlight);
});

it("moves without gliding under reduced motion, keeping the fade", async () => {
  await emulateReducedMotion();
  const menu = await openByPointer(Choices);
  const highlight = highlightOf(menu);
  await userEvent.hover(item("Name"));
  await expectSettledOn(highlight, item("Name"));

  const move = recordTransitions(highlight);
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(() => item("Last updated").hasAttribute("data-highlighted")).toBe(true);
  await nextFrames();
  expectOn(highlight, item("Last updated"));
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
  const menu = await openByPointer(Default);
  const rename = item("Rename");
  expect(
    item("Duplicate").getBoundingClientRect().top - rename.getBoundingClientRect().bottom,
  ).toBe(2);

  await userEvent.hover(rename);
  const highlight = highlightOf(menu);
  await expectSettledOn(highlight, rename);
  expect(getComputedStyle(rename).backgroundColor).toBe("rgba(0, 0, 0, 0)");
  expect(getComputedStyle(rename).color).toBe(colorOf("text-accent-foreground", "color"));
  expect(getComputedStyle(highlight).backgroundColor).toBe(colorOf("bg-accent", "backgroundColor"));

  await userEvent.hover(item("Delete"));
  await expectSettledOn(highlight, item("Delete"));
  expect(getComputedStyle(item("Delete")).backgroundColor).toBe("rgba(0, 0, 0, 0)");
  expect(getComputedStyle(highlight).backgroundColor).toBe(
    colorOf("bg-destructive/10", "backgroundColor"),
  );
  expect(isShown(highlight)).toBe(true);
});

// Two labelled groups with a separator between them.
const GroupedMenu = () =>
  createElement(
    DropdownMenu,
    { defaultOpen: true },
    createElement(DropdownMenuTrigger, { render: createElement(Button) }, "Actions"),
    createElement(
      DropdownMenuContent,
      null,
      createElement(
        DropdownMenuGroup,
        null,
        createElement(DropdownMenuLabel, null, "Sort"),
        createElement(DropdownMenuItem, null, "By title"),
        createElement(DropdownMenuItem, null, "By date"),
      ),
      createElement(DropdownMenuSeparator),
      createElement(
        DropdownMenuGroup,
        null,
        createElement(DropdownMenuLabel, null, "View"),
        createElement(DropdownMenuItem, null, "As list"),
      ),
    ),
  );

it("spaces only rows 2px apart, leaving separators and group labels as they were", async () => {
  root?.render(createElement(GroupedMenu));
  const menu = await page.getByRole("menu").findElement();
  await settled(menu);
  const [sort, view] = menu.querySelectorAll('[data-slot="menu-group-label"]');
  const separator = menu.querySelector('[role="separator"]');
  if (!sort || !view || !separator) throw new Error("No labels or separator");
  expect(
    gapsBetween(sort, item("By title"), item("By date"), separator, view, item("As list")),
  ).toEqual([0, 2, 4, 4, 0]);
});

const LongMenu = () =>
  createElement(
    DropdownMenu,
    { defaultOpen: true },
    createElement(DropdownMenuTrigger, { render: createElement(Button) }, "Actions"),
    createElement(
      DropdownMenuContent,
      { className: "max-h-48" },
      Array.from({ length: 30 }, (_, index) =>
        createElement(
          DropdownMenuItem,
          { key: index },
          `Collection ${String(index + 1).padStart(2, "0")}`,
        ),
      ),
    ),
  );

it("stays on its row while the list scrolls and resizes", async () => {
  root?.render(createElement(LongMenu));
  const menu = await page.getByRole("menu").findElement();
  await settled(menu);
  expect(getComputedStyle(menu).position).not.toBe("static");
  const highlight = highlightOf(menu);
  await userEvent.hover(item("Collection 02"));
  await expectSettledOn(highlight, item("Collection 02"));

  menu.scrollTop = 120;
  await nextFrames();
  expectOn(highlight, item("Collection 02"));

  await userEvent.keyboard("{End}");
  await expectSettledOn(highlight, item("Collection 30"));
  expect(menu.scrollTop).toBeGreaterThan(120);

  item("Collection 30").style.minHeight = "48px";
  await expectSettledOn(highlight, item("Collection 30"));
});
