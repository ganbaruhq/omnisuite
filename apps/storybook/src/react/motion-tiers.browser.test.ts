import { composeStories } from "@storybook/react-vite";
import { createElement, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@omnisuite/ui/components/select";
import {
  EASE_OUT_FLUID,
  MOTION_DURATION,
  MOTION_EXIT_DURATION,
} from "@omnisuite/ui/lib/ui-interaction-motion";
import * as comboboxStories from "./combobox.stories";
import * as commandStories from "./command.stories";
import * as dropdownMenuStories from "./dropdown-menu.stories";
import * as popoverStories from "./popover.stories";
import "../styles.css";

const { Default: Menu } = composeStories(dropdownMenuStories);
const { Default: Combobox } = composeStories(comboboxStories);
const { Palette } = composeStories(commandStories);
const { Default: Popover } = composeStories(popoverStories);

let probe: HTMLElement;
let root: Root | undefined;
let container: HTMLElement;
type Motion = { readonly target: Element; readonly duration: string };
let motions: Motion[] = [];
const record = (event: Event) => {
  if (!(event.target instanceof HTMLElement)) return;
  const style = getComputedStyle(event.target);
  motions.push({
    target: event.target,
    duration: event.type === "animationstart" ? style.animationDuration : style.transitionDuration,
  });
};
beforeEach(async () => {
  await page.viewport(1280, 900);
  probe = document.body.appendChild(document.createElement("div"));
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
  motions = [];
  document.addEventListener("animationstart", record, true);
  document.addEventListener("transitionrun", record, true);
});
afterEach(() => {
  document.removeEventListener("animationstart", record, true);
  document.removeEventListener("transitionrun", record, true);
  root?.unmount();
  container.remove();
  probe.remove();
});

const seconds = (ms: number) => `${ms / 1000}s`;
const themeValue = (name: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const utility = (className: string) => {
  probe.className = className;
  const style = getComputedStyle(probe);
  return { duration: style.transitionDuration, easing: style.transitionTimingFunction };
};

it.for([
  { tier: "fast", enter: 80, exit: 60, utilities: ["duration-fast", "duration-fast-exit"] },
  {
    tier: "moderate",
    enter: 160,
    exit: 120,
    utilities: ["duration-moderate", "duration-moderate-exit"],
  },
  { tier: "slow", enter: 240, exit: 160, utilities: ["duration-slow", "duration-slow-exit"] },
] as const)(
  "the $tier motion tier is the same in the theme, Tailwind and JS",
  ({ tier, enter, exit, utilities: [enterUtility, exitUtility] }) => {
    expect(themeValue(`--transition-duration-${tier}`)).toBe(`${enter}ms`);
    expect(themeValue(`--transition-duration-${tier}-exit`)).toBe(`${exit}ms`);
    expect(utility(enterUtility).duration).toBe(seconds(enter));
    expect(utility(exitUtility).duration).toBe(seconds(exit));
    expect(MOTION_DURATION[tier]).toBe(enter);
    expect(MOTION_EXIT_DURATION[tier]).toBe(exit);
  },
);

it.for([
  { tier: "fast", exit: 60 },
  { tier: "moderate", exit: 120 },
  { tier: "slow", exit: 160 },
] as const)("anything on the $tier tier closes one tier faster by itself", ({ tier, exit }) => {
  // Popups mark their exit with data-closed (UI SDK) or data-ending-style (dialogs).
  for (const closing of ["data-closed", "data-ending-style"]) {
    probe.setAttribute(closing, "");
    expect(utility(`duration-${tier}`).duration, closing).toBe(seconds(exit));
    probe.removeAttribute(closing);
  }
  // The form `cn` merges switches too.
  probe.setAttribute("data-closed", "");
  expect(utility("duration-(--transition-duration-fast)").duration).toBe(
    seconds(MOTION_EXIT_DURATION.fast),
  );
  probe.removeAttribute("data-closed");
});

it("the fluid ease-out is the same in the theme, Tailwind and JS", () => {
  const curve = "cubic-bezier(0.16, 1, 0.3, 1)";
  expect(themeValue("--ease-out-fluid")).toBe(curve);
  expect(utility("ease-out-fluid").easing).toBe(curve);
  expect(EASE_OUT_FLUID).toBe(curve);
});

const items = [
  { value: "design", label: "Design" },
  { value: "engineering", label: "Engineering" },
];
// A select aligned with its trigger does not animate, so the popup below is anchored under it.
const AnchoredSelect = () =>
  createElement(
    Select,
    { items, defaultValue: "design" },
    createElement(
      SelectTrigger,
      { "aria-label": "Owner", className: "w-64" },
      createElement(SelectValue),
    ),
    createElement(
      SelectContent,
      { alignItemWithTrigger: false },
      items.map((item) =>
        createElement(SelectItem, { key: item.value, value: item.value }, item.label),
      ),
    ),
  );

// The duration of the first animation or transition the popup starts, once it has settled.
const popupMotion = async (popup: string) => {
  const find = () => motions.find((motion) => motion.target.matches(popup));
  await expect.poll(find).toBeDefined();
  const motion = find();
  await Promise.allSettled(motion?.target.getAnimations().map((each) => each.finished) ?? []);
  motions = [];
  return motion?.duration;
};

it.for([
  {
    name: "dropdown menu",
    popup: '[role="menu"]',
    render: (): ReactElement => createElement(Menu),
    open: () => userEvent.click(page.getByRole("button", { name: "Actions" })),
  },
  {
    name: "select",
    popup: '[data-slot="select-content"]',
    render: (): ReactElement => createElement(AnchoredSelect),
    open: () => userEvent.click(page.getByRole("combobox", { name: "Owner" })),
  },
  {
    name: "combobox",
    popup: '[data-slot="combobox-content"]',
    render: (): ReactElement => createElement(Combobox),
    open: async () => {
      await userEvent.click(page.getByRole("combobox", { name: "Owner" }));
      await userEvent.keyboard("{ArrowDown}");
    },
  },
  {
    name: "command palette",
    popup: '[role="dialog"]',
    render: (): ReactElement => createElement(Palette),
    open: () => userEvent.click(page.getByRole("button", { name: "Open command palette" })),
  },
])("the $name popup enters in 80ms and exits in 60ms", async ({ popup, render, open }) => {
  root?.render(render());
  await open();
  expect(await popupMotion(popup)).toBe("0.08s");
  await userEvent.keyboard("{Escape}");
  expect(await popupMotion(popup)).toBe("0.06s");
});

it("a popover stays faded out until it is removed", async () => {
  const popup = '[data-slot="popover-content"]';
  root?.render(createElement(Popover));
  await userEvent.click(page.getByRole("button", { name: "About filters" }));
  await popupMotion(popup);
  // The popup's opacity on each frame it is drawn while closing.
  const opacities: number[] = [];
  let removed = false;
  const sample = () => {
    const element = document.querySelector(popup);
    removed = element === null;
    if (element?.matches("[data-closed]") && element.getBoundingClientRect().width > 0)
      opacities.push(Number(getComputedStyle(element).opacity));
    if (!removed) requestAnimationFrame(sample);
  };
  requestAnimationFrame(sample);
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => removed).toBe(true);
  expect(opacities.length).toBeGreaterThan(0);
  expect(opacities).toEqual(opacities.toSorted((a, b) => b - a));
});
