import { composeStories } from "@storybook/react-vite";
import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import * as stories from "./table-columns.stories";
import "../styles.css";

const { Default, Hidden, Moved, OlderUsage, WithoutId } = composeStories(stories);
const PREFIX = "table-builder:storybook-table-columns:";

let root: Root | undefined;
let container: HTMLElement;
const mount = () => {
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
};
const unmount = () => {
  root?.unmount();
  container.remove();
};
beforeEach(async () => {
  localStorage.clear();
  await page.viewport(1280, 900);
  mount();
});
afterEach(unmount);

async function show(story: typeof Default) {
  root?.render(createElement(story));
  await expect.element(page.getByRole("table")).toBeVisible();
}
const headers = () => [...container.querySelectorAll("thead th")].map((th) => th.textContent);
const button = () => page.getByRole("button", { name: "Columns" });
const box = (element: Element) => element.getBoundingClientRect();

it("gives a table with an id its own Columns row, between the toolbar and the table", async () => {
  await show(Default);
  expect(button().elements()).toHaveLength(1);
  const menu = box(button().element());
  const table = box(container.querySelector("table")!);
  expect(menu.top).toBeGreaterThanOrEqual(box(page.getByText("Toolbar").element()).bottom);
  expect(menu.bottom).toBeLessThanOrEqual(table.top);
  expect(Math.abs(menu.right - table.right)).toBeLessThan(1);
});

it("saves the default table's choices under the existing keys", async () => {
  localStorage.setItem(`${PREFIX}columns`, '{"role":false}');
  localStorage.setItem(`${PREFIX}order`, '["status","name","email","role"]');
  await show(Default);
  await expect.poll(headers).toEqual(["Status", "Name", "Email"]);
  await userEvent.click(button());
  await userEvent.click(page.getByRole("checkbox", { name: "Email" }));
  await userEvent.click(page.getByRole("button", { name: "Pin Name" }));
  await userEvent.click(page.getByRole("button", { name: "Wrap text in Name" }));
  await expect.poll(headers).toEqual(["Name", "Status"]);
  const saved = (key: string): unknown => JSON.parse(localStorage.getItem(PREFIX + key) ?? "null");
  expect(saved("columns")).toEqual({ email: false, role: false });
  expect(saved("pins")).toEqual(["name"]);
  expect(saved("wraps")).toEqual({ name: true });

  unmount();
  mount();
  await show(Default);
  await expect.poll(headers).toEqual(["Name", "Status"]);
});

it("lets the page place the button outside the table", async () => {
  await show(Moved);
  expect(button().elements()).toHaveLength(1);
  const root = container.querySelector("[data-slot=data-table]")!;
  expect(root.contains(button().element())).toBe(false);
  expect(container.querySelectorAll("th[data-pinned]")).toHaveLength(1);
  await userEvent.click(button());
  await userEvent.click(page.getByRole("checkbox", { name: "Email" }));
  await expect.poll(headers).toEqual(["Name", "Role", "Status"]);
});

it("shows no button when hidden or without an id, and ignores saved choices", async () => {
  localStorage.setItem(`${PREFIX}columns`, '{"role":false}');
  for (const story of [Hidden, WithoutId]) {
    await show(story);
    expect(button().elements()).toHaveLength(0);
    expect(headers()).toEqual(["Name", "Email", "Role", "Status"]);
  }
});

it("keeps one button on a page that manages its columns itself", async () => {
  await show(OlderUsage);
  expect(button().elements()).toHaveLength(1);
  await userEvent.click(button());
  await userEvent.click(page.getByRole("menuitemcheckbox", { name: "Role" }));
  await expect.poll(headers).toEqual(["Name", "Email", "Status"]);
});
