import { composeStories } from "@storybook/react-vite";
import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import * as stories from "./sort.stories";
import "../styles.css";

const { Default, FromLink } = composeStories(stories);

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

const table = () => page.getByRole("table", { name: "Members" });
const header = (name: string) => {
  const cell = [...table().element().querySelectorAll("th")].find((th) => th.textContent === name);
  if (cell === undefined) throw new Error(`No ${name} header`);
  return cell;
};
const sortButton = (name: string) => page.getByRole("button", { name, exact: true });
const url = () => container.querySelector('[aria-label="URL search"]')?.textContent;
const request = () => container.querySelector('[aria-label="Request"]')?.textContent;
const history = () => page.getByRole("status", { name: "History" });
const ariaSort = (name: string) => header(name).getAttribute("aria-sort");
const firstNames = () =>
  [...table().element().querySelectorAll("tbody tr")].map(
    (row) => row.querySelector("td")?.textContent,
  );

async function render(story: Parameters<typeof createElement>[0]) {
  root?.render(createElement(story));
  await expect.element(table()).toBeVisible();
}

it("marks the default sort's column, and only sortable headers are buttons", async () => {
  await render(Default);
  expect(ariaSort("Joined")).toBe("descending");
  expect(ariaSort("Name")).toBeNull();
  await expect.element(sortButton("Name")).toBeVisible();
  expect(header("Email").querySelector("button")).toBeNull();
  expect(header("Joined").querySelector("svg")).not.toBeNull();
  expect(header("Name").querySelector("svg")).toBeNull();
  expect(firstNames()[0]).toBe("Katherine Johnson");
});

it("cycles a header asc → desc → the default, writing the URL", async () => {
  await render(Default);
  await userEvent.click(sortButton("Name"));
  await expect.poll(() => ariaSort("Name")).toBe("ascending");
  expect(ariaSort("Joined")).toBeNull();
  await expect.poll(url).toBe("?tab=people&sort=name");
  expect(firstNames()[0]).toBe("Ada Lovelace");

  await userEvent.click(sortButton("Name"));
  await expect.poll(() => ariaSort("Name")).toBe("descending");
  await expect.poll(url).toBe("?tab=people&sort=-name");
  expect(firstNames()[0]).toBe("Katherine Johnson");

  await userEvent.click(sortButton("Name"));
  await expect.poll(() => ariaSort("Name")).toBeNull();
  expect(ariaSort("Joined")).toBe("descending");
  await expect.poll(url).toBe("?tab=people");
});

it("replaces the history entry and drops the page", async () => {
  await render(Default);
  expect(url()).toBe("?tab=people&page=3");
  expect(request()).toContain('"page": 3,');
  await userEvent.click(sortButton("Joined"));
  await expect.poll(url).toBe("?tab=people&sort=joined");
  await expect.element(history()).toHaveTextContent("1 entry, last write: replace");
  expect(request()).toContain('"page": 1,');
});

it("applies a linked sort, dropping ids that aren't sortable", async () => {
  await render(FromLink);
  expect(ariaSort("Name")).toBe("descending");
  expect(ariaSort("Email")).toBeNull();
  expect(firstNames()[0]).toBe("Katherine Johnson");
  await userEvent.click(sortButton("Name"));
  await expect.poll(() => ariaSort("Joined")).toBe("descending");
  await expect.poll(url).toBe("(empty)");
});
