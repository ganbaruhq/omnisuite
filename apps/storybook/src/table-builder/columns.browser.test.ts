import { composeStories } from "@storybook/react-vite";
import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { useColumnVisibility } from "@omnisuite/table-builder/react";
import * as stories from "./columns.stories";
import "../styles.css";

const { Default, Ordered, Unsaved } = composeStories(stories);
const KEY = "table-builder:storybook-members:columns";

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

/** Unmounts and mounts the story again, as a reload does. */
function reload(story: typeof Default) {
  unmount();
  mount();
  root?.render(createElement(story));
}

const headers = () => [...container.querySelectorAll("thead th")].map((th) => th.textContent);
const DEFAULT_HEADERS = ["Name", "Email", "Role", "Status", "Joined", "Actions"];

async function toggle(...labels: string[]) {
  await userEvent.click(page.getByRole("button", { name: "Columns" }));
  for (const label of labels) {
    await userEvent.click(page.getByRole("menuitemcheckbox", { name: label }));
  }
  await userEvent.keyboard("{Escape}");
}

it("lists only the columns the viewer may hide, checked when shown", async () => {
  root?.render(createElement(Default));
  await userEvent.click(page.getByRole("button", { name: "Columns" }));
  const items = page.getByRole("menuitemcheckbox");
  await expect.element(items.first()).toBeVisible();
  expect(items.elements().map((item) => item.textContent)).toEqual([
    "Email",
    "Role",
    "Status",
    "Seats",
    "Joined",
  ]);
  await expect
    .element(page.getByRole("menuitemcheckbox", { name: "Email" }))
    .toHaveAttribute("aria-checked", "true");
  await expect
    .element(page.getByRole("menuitemcheckbox", { name: "Seats" }))
    .toHaveAttribute("aria-checked", "false");
});

it("keeps the viewer's columns across a reload, storing only the differences", async () => {
  root?.render(createElement(Default));
  await expect.poll(headers).toEqual(DEFAULT_HEADERS);

  await toggle("Email", "Seats");
  await expect.poll(headers).toEqual(["Name", "Role", "Status", "Seats", "Joined", "Actions"]);
  expect(JSON.parse(localStorage.getItem(KEY) ?? "null")).toEqual({ email: false, seats: true });

  reload(Default);
  await expect.poll(headers).toEqual(["Name", "Role", "Status", "Seats", "Joined", "Actions"]);

  await toggle("Email", "Seats");
  await expect.poll(headers).toEqual(DEFAULT_HEADERS);
  expect(localStorage.getItem(KEY)).toBeNull();
});

it("still applies the screen-width rule to a column the viewer shows", async () => {
  root?.render(createElement(Default));
  await toggle("Seats");
  await page.viewport(400, 900);
  await expect.poll(headers).toEqual(["Name", "Status", "Actions"]);
});

it("forgets the columns on reload when the table turns storage off", async () => {
  root?.render(createElement(Unsaved));
  await toggle("Email");
  await expect.poll(headers).toEqual(["Name", "Role", "Status", "Joined", "Actions"]);
  expect(localStorage.length).toBe(0);

  reload(Unsaved);
  await expect.poll(headers).toEqual(DEFAULT_HEADERS);
});

it("shows the defaults when the saved entry is unreadable", async () => {
  localStorage.setItem(KEY, "{not json");
  root?.render(createElement(Default));
  await expect.poll(headers).toEqual(DEFAULT_HEADERS);
});

it("keys a table without an id by the route's pathname", async () => {
  const columns = [{ id: "email", label: "Email" }];
  let hide: (() => void) | undefined;
  function Probe() {
    const { columnVisibility, onColumnVisibilityChange } = useColumnVisibility({ columns });
    hide = () => onColumnVisibilityChange("email", false);
    return createElement("output", null, JSON.stringify(columnVisibility));
  }
  root?.render(createElement(Probe));
  await expect.element(page.getByText('{"email":true}')).toBeVisible();
  hide?.();
  await expect.element(page.getByText('{"email":false}')).toBeVisible();
  expect(localStorage.getItem(`table-builder:${location.pathname}:columns`)).toBe(
    '{"email":false}',
  );
});

it("keeps pinned headers and cells aligned after reordering, scrolling and reloading", async () => {
  root?.render(createElement(Ordered));
  await expect.poll(headers).toEqual(DEFAULT_HEADERS);
  const open = () => userEvent.click(page.getByRole("button", { name: "Columns" }));
  await open();
  await userEvent.click(page.getByRole("button", { name: "Pin Role" }));
  await userEvent.click(page.getByRole("button", { name: "Move Role" }));
  await userEvent.keyboard("{ArrowUp}");
  await expect.poll(headers).toEqual(["Role", "Name", "Email", "Status", "Joined", "Actions"]);
  await userEvent.click(page.getByRole("switch", { name: "Column borders" }));
  await userEvent.keyboard("{Escape}");
  reload(Ordered);
  await expect.poll(headers).toEqual(["Role", "Name", "Email", "Status", "Joined", "Actions"]);
  const table = container.querySelector("table")!;
  expect(table.hasAttribute("data-column-borders")).toBe(true);
  const scroller = table.parentElement!;
  scroller.style.width = "320px";
  scroller.scrollLeft = 120;
  await expect.poll(() => scroller.scrollLeft).toBeGreaterThan(0);
  const pinned = [...table.querySelectorAll("thead th[data-pinned]")];
  expect(pinned).toHaveLength(2);
  await expect
    .poll(() =>
      Math.abs(pinned[1]!.getBoundingClientRect().left - pinned[0]!.getBoundingClientRect().right),
    )
    .toBeLessThan(1);
  expect(
    Math.abs(pinned[0]!.getBoundingClientRect().left - scroller.getBoundingClientRect().left),
  ).toBeLessThan(1);
  const cells = table.querySelectorAll("tbody tr:first-child td[data-pinned]");
  expect(cells).toHaveLength(2);
  expect(cells[1]!.getBoundingClientRect().left).toBe(pinned[1]!.getBoundingClientRect().left);
  await open();
  await userEvent.click(page.getByRole("button", { name: "Reset column order" }));
  await expect.poll(headers).toEqual(DEFAULT_HEADERS);
  expect(table.querySelectorAll("thead th[data-pinned]")).toHaveLength(1);
  expect(table.hasAttribute("data-column-borders")).toBe(true);
});

it("drags a column by its handle and keeps the pinned group at the start", async () => {
  root?.render(createElement(Ordered));
  await expect.poll(headers).toEqual(DEFAULT_HEADERS);
  await userEvent.click(page.getByRole("button", { name: "Columns" }));
  const handle = (label: string) => page.getByRole("button", { name: "Move " + label });
  // Cross the pointer activation threshold before reaching the drop target.
  await userEvent.dragAndDrop(handle("Status"), handle("Name"), { steps: 12 });
  await expect.poll(headers).toEqual(["Name", "Status", "Email", "Role", "Joined", "Actions"]);
  reload(Ordered);
  await expect.poll(headers).toEqual(["Name", "Status", "Email", "Role", "Joined", "Actions"]);
});
