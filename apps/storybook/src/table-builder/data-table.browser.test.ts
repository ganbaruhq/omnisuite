import { composeStories } from "@storybook/react-vite";
import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import * as stories from "./data-table.stories";
import "../styles.css";

const { Default, Loading, Empty, NoMatches } = composeStories(stories);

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

const headers = () => [...container.querySelectorAll("thead th")].map((th) => th.textContent);
const lastAction = () => page.getByRole("status", { name: "Last action" });
const row = (name: string) => page.getByRole("row", { name: new RegExp(name) });

it("hides a column below its narrowest screen", async () => {
  root?.render(createElement(Default));
  await expect.element(row("Ada Lovelace")).toBeVisible();
  expect(headers()).toEqual(["Name", "Email", "Role", "Status", "Seats", "Joined", "Actions"]);

  await page.viewport(800, 900);
  await expect.poll(headers).toEqual(["Name", "Email", "Role", "Status", "Seats", "Actions"]);

  await page.viewport(400, 900);
  await expect.poll(headers).toEqual(["Name", "Status", "Actions"]);
});

it("opens a row on click", async () => {
  root?.render(createElement(Default));
  await userEvent.click(row("Grace Hopper").getByText("Engineer"));
  await expect.element(lastAction()).toHaveTextContent("Opened Grace Hopper");
});

it("opens the focused row on Enter", async () => {
  root?.render(createElement(Default));
  await expect.element(row("Ada Lovelace")).toBeVisible();
  await userEvent.tab();
  await expect.element(row("Ada Lovelace")).toHaveFocus();
  await userEvent.tab();
  await userEvent.tab();
  await expect.element(row("Grace Hopper")).toHaveFocus();
  await userEvent.keyboard("{Enter}");
  await expect.element(lastAction()).toHaveTextContent("Opened Grace Hopper");
});

it("leaves the row closed when its actions menu is used", async () => {
  root?.render(createElement(Default));
  await userEvent.click(row("Ada Lovelace").getByRole("button", { name: "Actions" }));
  await userEvent.click(page.getByRole("menuitem", { name: "Remove" }));
  await expect.element(lastAction()).toHaveTextContent("Removed Ada Lovelace");

  row("Grace Hopper").getByRole("button", { name: "Actions" }).element().focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByRole("menuitem", { name: "Remove" })).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(lastAction()).toHaveTextContent("Removed Ada Lovelace");
});

it("shows skeleton rows while loading", async () => {
  root?.render(createElement(Loading));
  await expect.element(page.getByRole("table")).toHaveAttribute("aria-busy", "true");
  expect(container.querySelectorAll("tbody tr")).toHaveLength(5);
  expect(container.querySelectorAll("tbody [data-slot=skeleton]").length).toBeGreaterThan(0);
});

it("shows the page's empty content when there are no rows", async () => {
  root?.render(createElement(Empty));
  await expect.element(page.getByText("No members yet")).toBeVisible();
  expect(container.querySelectorAll("tbody tr")).toHaveLength(0);

  root?.render(createElement(NoMatches));
  await expect.element(page.getByText("No members match your filters")).toBeVisible();
  await expect.element(page.getByRole("button", { name: "Clear filters" })).toBeVisible();
});
