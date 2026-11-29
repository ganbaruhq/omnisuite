import { composeStories } from "@storybook/react-vite";
import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import * as reactStories from "../react/tabs.stories";
import * as effectStories from "./tabs.stories";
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

const box = (element: Element) => {
  const style = getComputedStyle(element);
  return {
    height: element.getBoundingClientRect().height,
    paddingLeft: style.paddingLeft,
    paddingRight: style.paddingRight,
  };
};

const panelText = () => container.querySelector('[role="tabpanel"]:not([hidden])')?.textContent;

it.for(["React", "Effect"] as const)(
  "%s tabs are a control tall, pad each tab by the control padding and switch panels",
  async (renderer) => {
    root?.render(createElement(renderers[renderer].Default));
    const list = page.getByRole("tablist", { name: "Workspace" });
    await expect.element(list).toBeVisible();
    expect(box(list.element()).height).toBe(32);
    const members = page.getByRole("tab", { name: "Members" });
    expect(box(members.element())).toEqual({
      height: 25,
      paddingLeft: "10px",
      paddingRight: "10px",
    });
    await expect.poll(panelText).toContain("12 collections");
    await userEvent.click(members);
    await expect.element(members).toHaveAttribute("aria-selected", "true");
    await expect.poll(panelText).toContain("8 members");
    expect(getComputedStyle(members.element()).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
  },
);

it.for(["React", "Effect"] as const)("%s tabs follow the control size scale", async (renderer) => {
  root?.render(createElement(renderers[renderer].Sizes));
  await expect.poll(() => container.querySelectorAll('[role="tablist"]').length).toBe(5);
  const lists = [...container.querySelectorAll('[role="tablist"]')];
  expect(lists.map((list) => box(list).height)).toEqual([24, 28, 32, 36, 40]);
  expect(lists.map((list) => box(list.querySelector('[role="tab"]')!).paddingLeft)).toEqual([
    "8px",
    "8px",
    "10px",
    "12px",
    "14px",
  ]);
});
