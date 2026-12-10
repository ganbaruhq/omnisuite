import { composeStories } from "@storybook/react-vite";
import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { defineTable, type FilterAdapter } from "@omnisuite/table-builder/core";
import { useTableState } from "@omnisuite/table-builder/react";
import { useFakeUrl } from "./fake-url";
import { MEMBERS, type Member } from "./fixtures";
import * as stories from "./browser-filter.stories";
import "../styles.css";

const { Browser, Mixed } = composeStories(stories);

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
  vi.restoreAllMocks();
});

const names = () =>
  [...container.querySelectorAll("tbody tr")].map((row) => row.querySelector("td")?.textContent);
const request = () => container.querySelector('[aria-label="Request"]')?.textContent;
const addButton = () => page.getByRole("button", { name: /^Filter/ });
const chip = (label: string) => page.getByRole("button", { name: new RegExp(`^${label}: `) });

async function typeFilter(field: string, text: string) {
  await userEvent.click(addButton());
  await userEvent.click(page.getByRole("option", { name: field }));
  await userEvent.keyboard(`${text}{Enter}`);
  await expect.element(chip(field)).toBeVisible();
}

async function pickOption(field: string, option: string) {
  await userEvent.click(addButton());
  await userEvent.click(page.getByRole("option", { name: field }));
  await userEvent.click(
    page.getByRole("listbox", { name: field }).getByRole("option", { name: option }),
  );
  await userEvent.keyboard("{Escape}");
  await expect.element(chip(field)).toBeVisible();
}

it("filters the loaded rows in the browser as each chip is set", async () => {
  root?.render(createElement(Browser));
  await expect
    .poll(names)
    .toEqual(["Ada Lovelace", "Grace Hopper", "Alan Turing", "Katherine Johnson"]);

  await typeFilter("Name", "A");
  await expect
    .poll(names)
    .toEqual(["Ada Lovelace", "Grace Hopper", "Alan Turing", "Katherine Johnson"]);
  await pickOption("Status", "Active");
  await expect.poll(names).toEqual(["Ada Lovelace", "Grace Hopper"]);
  await typeFilter("Email", "grace@example.com");
  await expect.poll(names).toEqual(["Grace Hopper"]);
});

it("shows the empty content when no loaded row matches", async () => {
  root?.render(createElement(Browser));
  await typeFilter("Name", "nobody");
  await expect.element(page.getByText("No members match these filters.")).toBeVisible();
  expect(names()).toEqual([]);
});

it("sends the server field in the request and matches the browser field in its rows", async () => {
  root?.render(createElement(Mixed));
  await expect.poll(request).toBe("{}");

  await pickOption("Status", "Active");
  await expect.poll(request).toBe(JSON.stringify({ status_in: ["active"] }, null, 2));
  await expect.poll(names).toEqual(["Ada Lovelace", "Grace Hopper"]);

  await typeFilter("Name", "grace");
  await expect.poll(names).toEqual(["Grace Hopper"]);
  // The browser field never reaches the request.
  expect(request()).toBe(JSON.stringify({ status_in: ["active"] }, null, 2));
});

it("gives no warning when the adapter handles every field", async () => {
  const warn = vi.spyOn(console, "warn");
  root?.render(createElement(Mixed));
  await expect.poll(names).toHaveLength(4);
  expect(warn).not.toHaveBeenCalled();
});

const unhandled = defineTable({
  tableId: "unhandled-warning-test",
  columns: [],
  filters: [
    { kind: "text", name: "name", label: "Name" },
    { kind: "text", name: "email", label: "Email" },
    { kind: "text", name: "role", label: "Role" },
  ],
});

const partialAdapter: FilterAdapter<typeof unhandled, Member> = {
  request: ({ filters }) => ({ role: filters.role }),
  match: (member, filters) => member.name.includes(filters.name ?? ""),
};

function Unhandled({ rows }: { readonly rows: readonly Member[] }) {
  const table = useTableState(unhandled, useFakeUrl(), { adapter: partialAdapter });
  return createElement("output", { "aria-label": "Rows" }, table.match.rows(rows).length);
}

it("warns in development about a field neither request nor match reads, once rows load", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  root?.render(createElement(Unhandled, { rows: [] }));
  await expect.element(page.getByRole("status", { name: "Rows" })).toHaveTextContent("0");
  // `match` has no row to read the fields with yet.
  expect(warn).not.toHaveBeenCalled();

  root?.render(createElement(Unhandled, { rows: MEMBERS }));
  await expect.element(page.getByRole("status", { name: "Rows" })).toHaveTextContent("4");
  await expect.poll(() => warn.mock.calls.length).toBe(1);
  expect(warn).toHaveBeenCalledWith(
    '[table-builder] Filter field "email" is read by neither the adapter\'s request nor its match, so it filters nothing.',
  );
});
