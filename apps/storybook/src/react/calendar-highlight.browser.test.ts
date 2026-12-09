import { composeStories } from "@storybook/react-vite";
import { createElement, type ComponentType } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import * as stories from "./calendar.stories";
import {
  emulateReducedMotion,
  expectHidden,
  expectOn,
  expectSettledOn,
  highlightOf,
  isShown,
  movingProperties,
  nextFrames,
  recordTransitions,
} from "./list-highlight.helpers";
import "../styles.css";

const { Default, Range, Booked } = composeStories(stories);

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

const day = (date: string) => {
  const element = document.querySelector<HTMLElement>(
    `[data-slot="calendar-day"][data-value="${date}"]`,
  );
  if (!element) throw new Error(`No day ${date} on screen`);
  return element;
};
const focusedDate = () =>
  document.activeElement instanceof HTMLElement ? document.activeElement.dataset.value : undefined;

// A button before the calendar to Tab in from, and to park the pointer on.
async function show(story: ComponentType) {
  root?.render(
    createElement(
      "div",
      { className: "flex flex-col items-start gap-4 p-4" },
      createElement("button", { type: "button" }, "Before"),
      createElement(story),
    ),
  );
  const calendar = await page.getByRole("grid").first().findElement();
  const calendarRoot = calendar.closest<HTMLElement>('[data-slot="calendar"]');
  if (!calendarRoot) throw new Error("No calendar root");
  const before = page.getByRole("button", { name: "Before" });
  await userEvent.hover(before);
  const highlight = highlightOf(calendarRoot);
  // The calendar's highlight keeps the public slot it had before it was a ListHighlight.
  expect(highlight.getAttribute("data-omnisuite-slot")).toBe("calendar-highlight");
  return { calendarRoot, highlight, before };
}

// Tabs from the Before button through Previous and Next onto the grid's focusable day.
async function tabIntoGrid(before: ReturnType<typeof page.getByRole>) {
  (before.element() as HTMLElement).focus();
  for (let step = 0; step < 4 && !focusedDate(); step += 1) await userEvent.keyboard("{Tab}");
  expect(focusedDate()).toBeDefined();
}

it("follows the day under the pointer, gliding between days, and leaves over other content", async () => {
  const { highlight, calendarRoot } = await show(Default);
  expect(highlight.getAttribute("aria-hidden")).toBe("true");
  expect(highlight.hasAttribute("role")).toBe(false);
  expect(isShown(highlight)).toBe(false);

  await userEvent.hover(day("2026-10-14"));
  await expectSettledOn(highlight, day("2026-10-14"));

  const glide = recordTransitions(highlight);
  await userEvent.hover(day("2026-10-15"));
  await expectSettledOn(highlight, day("2026-10-15"));
  glide.stop();
  expect(movingProperties(glide.properties)).toContain("translate");

  const heading = calendarRoot.querySelector('[data-slot="calendar-heading"]');
  if (!heading) throw new Error("No heading");
  await userEvent.hover(heading);
  await expectHidden(highlight);
});

it("follows keyboard focus after Tab and arrows, across into the second month", async () => {
  const { highlight, before } = await show(Range);
  await tabIntoGrid(before);
  const start = focusedDate();
  if (!start) throw new Error("No focused day");
  await expectSettledOn(highlight, day(start));

  await userEvent.keyboard("{ArrowDown}");
  expect(focusedDate()).toBe("2026-10-31");
  await expectSettledOn(highlight, day("2026-10-31"));

  const grids = document.querySelectorAll('[data-slot="calendar-grid"]');
  await userEvent.keyboard("{ArrowRight}");
  expect(focusedDate()).toBe("2026-11-01");
  expect(grids[1]?.contains(day("2026-11-01"))).toBe(true);
  await expectSettledOn(highlight, day("2026-11-01"));
});

it("falls back to the focused day when the pointer leaves, and hides without one", async () => {
  const { highlight, before } = await show(Range);
  await tabIntoGrid(before);
  const start = focusedDate();
  if (!start) throw new Error("No focused day");
  await expectSettledOn(highlight, day(start));

  await userEvent.hover(day("2026-11-12"));
  await expectSettledOn(highlight, day("2026-11-12"));
  await userEvent.hover(before);
  await expectSettledOn(highlight, day(start));

  (before.element() as HTMLElement).focus();
  await expectHidden(highlight);
});

it("stays on the focused day while focus moves to the month buttons", async () => {
  const { highlight, before, calendarRoot } = await show(Range);
  await tabIntoGrid(before);
  const start = focusedDate();
  if (!start) throw new Error("No focused day");
  await expectSettledOn(highlight, day(start));

  // Shift+Tab goes back to Next, inside the calendar but not a day: the day stays marked.
  await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
  expect(document.activeElement).toBe(calendarRoot.querySelector('[data-slot="calendar-next"]'));
  await nextFrames();
  expectOn(highlight, day(start));
});

it("jumps instead of gliding when the months turn with PageDown", async () => {
  const { highlight, before, calendarRoot } = await show(Default);
  await tabIntoGrid(before);
  expect(focusedDate()).toBe("2026-10-16");
  await expectSettledOn(highlight, day("2026-10-16"));
  // The pointer rests on the calendar, off the days, while the keys turn the months.
  const heading = calendarRoot.querySelector('[data-slot="calendar-heading"]');
  if (!heading) throw new Error("No heading");
  await userEvent.hover(heading);
  await expectHidden(highlight);

  const turn = recordTransitions(highlight);
  await userEvent.keyboard("{PageDown}");
  await expect.poll(focusedDate).toBe("2026-11-16");
  await nextFrames();
  expectOn(highlight, day("2026-11-16"));
  turn.stop();
  expect(movingProperties(turn.properties)).toEqual([]);

  await userEvent.keyboard("{ArrowDown}{ArrowDown}");
  await expectSettledOn(highlight, day("2026-11-30"));

  // November's last week is December's first: React keeps those days, Nov 30 among them.
  const kept = day("2026-11-30");
  const turnAgain = recordTransitions(highlight);
  await userEvent.keyboard("{PageDown}");
  await expect.poll(focusedDate).toBe("2026-12-30");
  expect(kept.isConnected).toBe(true);
  await nextFrames();
  expectOn(highlight, day("2026-12-30"));
  turnAgain.stop();
  expect(movingProperties(turnAgain.properties)).toEqual([]);

  await userEvent.keyboard("{ArrowLeft}");
  await expectSettledOn(highlight, day("2026-12-29"));
});

it("jumps instead of gliding to the first day hovered after Next", async () => {
  const { highlight, calendarRoot } = await show(Range);
  await userEvent.hover(day("2026-10-30"));
  await expectSettledOn(highlight, day("2026-10-30"));

  const next = calendarRoot.querySelector('[data-slot="calendar-next"]');
  if (!next) throw new Error("No Next button");
  await userEvent.click(next);
  await expectHidden(highlight);
  await expect.poll(() => document.querySelector('[data-value="2026-12-01"]')).not.toBeNull();

  const turn = recordTransitions(highlight);
  await userEvent.hover(day("2026-12-02"));
  await expectSettledOn(highlight, day("2026-12-02"));
  turn.stop();
  expect(movingProperties(turn.properties)).toEqual([]);
});

it("shows nothing on disabled days, by pointer or by keyboard", async () => {
  const { highlight, before } = await show(Booked);
  await userEvent.hover(day("2026-10-09"));
  await expectSettledOn(highlight, day("2026-10-09"));
  await userEvent.hover(day("2026-10-08"));
  await expectHidden(highlight);
  await userEvent.hover(day("2026-10-09"));
  await expectSettledOn(highlight, day("2026-10-09"));

  await userEvent.hover(before);
  await tabIntoGrid(before);
  expect(focusedDate()).toBe("2026-10-16");
  await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}");
  expect(focusedDate()).toBe("2026-10-20");
  expect(day("2026-10-20").hasAttribute("data-disabled")).toBe(true);
  await expectHidden(highlight);
});

it("shows nothing once the latest pointer is a touch", async () => {
  const { highlight } = await show(Default);
  await userEvent.hover(day("2026-10-14"));
  await expectSettledOn(highlight, day("2026-10-14"));
  day("2026-10-14").dispatchEvent(
    new PointerEvent("pointerdown", { pointerType: "touch", bubbles: true, composed: true }),
  );
  await expectHidden(highlight);
  day("2026-10-15").dispatchEvent(
    new PointerEvent("pointerover", { pointerType: "touch", bubbles: true, composed: true }),
  );
  await nextFrames();
  expect(isShown(highlight)).toBe(false);
});

it("moves without gliding under reduced motion, keeping the fade", async () => {
  await emulateReducedMotion();
  const { highlight, before } = await show(Default);
  await tabIntoGrid(before);
  await expectSettledOn(highlight, day("2026-10-16"));

  const move = recordTransitions(highlight);
  await userEvent.keyboard("{ArrowRight}");
  await nextFrames();
  expectOn(highlight, day("2026-10-17"));
  move.stop();
  expect(movingProperties(move.properties)).toEqual([]);
  expect(getComputedStyle(highlight).transitionProperty).toBe("opacity");
});

const colorOf = (className: string) => {
  const probe = document.body.appendChild(document.createElement("span"));
  probe.className = className;
  const value = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return value;
};

it("keeps the calendar's timing: 200ms on the fluid ease-out, fading out as fast as in", async () => {
  const { highlight, before } = await show(Range);
  await userEvent.hover(day("2026-10-26"));
  await expectSettledOn(highlight, day("2026-10-26"));
  const timing = () => {
    const style = getComputedStyle(highlight);
    return [style.transitionDuration, style.transitionTimingFunction];
  };
  expect(timing()).toEqual(["0.2s", "cubic-bezier(0.16, 1, 0.3, 1)"]);
  await userEvent.hover(before);
  await expectHidden(highlight);
  expect(timing()).toEqual(["0.2s", "cubic-bezier(0.16, 1, 0.3, 1)"]);
});

it("keeps the calendar's tint, under the day's number and over the range band", async () => {
  const { highlight } = await show(Range);
  await userEvent.hover(day("2026-10-26"));
  await expectSettledOn(highlight, day("2026-10-26"));
  expect(getComputedStyle(highlight).backgroundColor).toBe(colorOf("bg-foreground/6"));
  expect(getComputedStyle(highlight).zIndex).toBe("1");
  const label = day("2026-10-26").firstElementChild;
  if (!label) throw new Error("No day label");
  expect(getComputedStyle(label).zIndex).toBe("2");
});
