import { composeStories } from "@storybook/react-vite";
import { createElement, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { DataTable, useColumnSizing, type DataTableColumn } from "@omnisuite/table-builder/react";
import * as stories from "./column-sizing.stories";
import "../styles.css";

const { Default, Declared, Unsaved, WithoutOrdering } = composeStories(stories);
const WIDTHS = "table-builder:storybook-column-sizing:widths";
const WRAPS = "table-builder:storybook-column-sizing:wraps";
const FIT = "table-builder:storybook-column-sizing:fit";
const FITS = "table-builder:storybook-column-sizing:fits";
const RESIZING = "table-builder:storybook-column-sizing:resizing";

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
  localStorage.setItem(RESIZING, "true");
  // Most tests are about the declared widths, so turn the default fit off.
  localStorage.setItem(FIT, "false");
  await page.viewport(1280, 900);
  mount();
});
afterEach(unmount);

async function show(story: typeof Default) {
  root?.render(createElement(story));
  await expect.element(page.getByRole("table")).toBeVisible();
}
async function reload(story: typeof Default) {
  unmount();
  mount();
  await show(story);
}

const saved = (key: string): unknown => JSON.parse(localStorage.getItem(key) ?? "null");
const head = (label: string) =>
  [...container.querySelectorAll("thead th")].find((th) => th.textContent === label)!;
const width = (label: string) => Math.round(head(label).getBoundingClientRect().width);
/** A cell of the first row, by its column's label. */
const cell = (label: string) => {
  const index = [...container.querySelectorAll("thead th")].indexOf(head(label));
  return container.querySelectorAll("tbody tr:first-child td")[index] as HTMLElement;
};
const handle = (label: string) => page.getByRole("separator", { name: `Resize ${label}` });
const isCut = (element: Element) => element.scrollWidth > element.clientWidth;

function pointer(type: string, target: Element, x: number) {
  const { top, height } = target.getBoundingClientRect();
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerId: 1,
      isPrimary: true,
      button: type === "pointermove" ? -1 : 0,
      clientX: x,
      clientY: top + height / 2,
    }),
  );
}
/**
 * Presses a column's handle and drags it by `distance`, leaving it pressed. The pointer goes 3px
 * further: the drag only starts there.
 */
async function drag(label: string, distance: number) {
  const target = handle(label).element();
  // A made-up pointer can't be captured; the events go straight to the handle anyway.
  target.setPointerCapture = () => {};
  const { right } = target.getBoundingClientRect();
  pointer("pointerdown", target, right);
  const end = right + distance + Math.sign(distance) * 3;
  pointer("pointermove", target, right + (end - right) / 2);
  await new Promise(requestAnimationFrame);
  pointer("pointermove", target, end);
  return () => pointer("pointerup", target, end);
}
async function openMenu() {
  await userEvent.click(page.getByRole("button", { name: "Columns" }));
}

it("resizes a column with a real pointer, without sorting", async () => {
  await show(Default);
  const before = width("Name");
  await userEvent.dragAndDrop(handle("Name"), handle("Email"), { steps: 8 });
  await expect.poll(() => width("Name")).toBeGreaterThan(before + 50);
  expect(saved(WIDTHS)).toEqual({ name: width("Name") });
  expect(head("Name").getAttribute("aria-sort")).toBeNull();
  await userEvent.click(page.getByRole("button", { name: "Name" }));
  await expect.poll(() => head("Name").getAttribute("aria-sort")).toBe("ascending");
});

it("follows the pointer while dragging and saves on release", async () => {
  await show(Default);
  const before = width("Role");
  const { right } = head("Role").getBoundingClientRect();
  const release = await drag("Role", 60);
  await expect.poll(() => width("Role")).toBe(before + 60);
  expect(Math.abs(head("Role").getBoundingClientRect().right - right - 60)).toBeLessThan(1.5);
  expect(localStorage.getItem(WIDTHS)).toBeNull();
  release();
  await expect.poll(() => saved(WIDTHS)).toEqual({ role: before + 60 });
  await expect.poll(() => width("Role")).toBe(before + 60);
  // Wider than the room left: the table scrolls, and the other columns keep their widths.
  const table = container.querySelector("table")!.parentElement!;
  expect(table.scrollWidth).toBeGreaterThan(table.clientWidth);
  expect(width("Notes")).toBe(220);
});

it("shows one line per edge: the column border, thicker over the header while in use", async () => {
  await show(Default);
  const style = (pseudo: string) => getComputedStyle(handle("Role").element(), pseudo);
  expect(style("::before").opacity).toBe("0");
  expect(style("::after").opacity).toBe("0");
  await openMenu();
  await userEvent.click(page.getByRole("switch", { name: "Column borders" }));
  await userEvent.keyboard("{Escape}");
  await expect
    .poll(() => container.querySelector("table")!.hasAttribute("data-column-borders"))
    .toBe(true);
  expect(style("::after").opacity).toBe("0");

  await userEvent.hover(handle("Role"));
  await expect.poll(() => style("::after").opacity).toBe("1");
  // The border is the header's last pixel, and the line's middle is the middle of that pixel.
  const { right } = handle("Role").element().getBoundingClientRect();
  const middle =
    right - parseFloat(style("::after").right) - parseFloat(style("::after").width) / 2;
  expect(middle).toBeCloseTo(head("Role").getBoundingClientRect().right - 0.5, 1);
});

it("shows a bar on each side of the line only during a drag", async () => {
  await show(Default);
  const target = handle("Role").element();
  const bars = () => getComputedStyle(target, "::before");
  await userEvent.hover(handle("Role"));
  expect(bars().opacity).toBe("0");
  const release = await drag("Role", 30);
  await expect.poll(() => bars().opacity).toBe("1");
  expect([bars().borderLeftWidth, bars().borderRightWidth]).toEqual(["2px", "2px"]);
  const line = getComputedStyle(target, "::after");
  const middle = (style: CSSStyleDeclaration) =>
    parseFloat(style.right) + parseFloat(style.width) / 2;
  expect(middle(bars())).toBeCloseTo(middle(line), 1);
  expect(target.hasAttribute("title")).toBe(false);
  release();
  await expect.poll(() => bars().opacity).toBe("0");
  expect(target.hasAttribute("title")).toBe(true);
});

it("doesn't take a drag for part of a double-click", async () => {
  await show(Default);
  const target = handle("Notes").element();
  const doubleClick = () => target.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
  const click = async () => (await drag("Notes", 0))();
  const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

  // Two quick drags.
  (await drag("Notes", 30))();
  await expect.poll(() => width("Notes")).toBe(250);
  (await drag("Notes", 30))();
  await expect.poll(() => width("Notes")).toBe(280);
  doubleClick();
  await settle();
  expect(width("Notes")).toBe(280);

  // A drag and a click, in either order.
  await click();
  doubleClick();
  await settle();
  expect(width("Notes")).toBe(280);
  (await drag("Notes", 20))();
  await expect.poll(() => width("Notes")).toBe(300);
  doubleClick();
  await settle();
  expect(width("Notes")).toBe(300);

  await click();
  await click();
  doubleClick();
  await expect.poll(() => width("Notes")).toBe(400);
});

it("shows the line from either side of a border, also between sticky headers", async () => {
  await show(Default);
  // As a table with a sticky header does; the pinned headers stack themselves.
  container.querySelectorAll<HTMLElement>("thead th").forEach((th, index) => {
    if (th.hasAttribute("data-pinned")) return;
    const zIndex = String(29 - index);
    Object.assign(th.style, { position: "sticky", top: "0", zIndex, background: "white" });
  });
  const line = (label: string) => getComputedStyle(handle(label).element(), "::after").opacity;
  // Email is pinned, like Name; Role is not, like Notes.
  for (const [label, next] of [
    ["Name", "Email"],
    ["Notes", "Role"],
  ] as const) {
    const { width: across, height } = head(next).getBoundingClientRect();
    const y = height / 2;
    const over = (element: Element, x: number) =>
      userEvent.hover(page.elementLocator(element), { position: { x, y }, force: true });
    await over(head(next), across / 2);
    await expect.poll(() => line(label)).toBe("0");
    await over(head(next), 13);
    await expect.poll(() => line(label)).toBe("1");
    // Still in use as the pointer moves on.
    await over(head(next), 12);
    await over(head(next), 11);
    await new Promise((resolve) => setTimeout(resolve, 250));
    expect(line(label)).toBe("1");
    await over(head(next), across / 2);
    await expect.poll(() => line(label)).toBe("0");
    await over(head(label), head(label).getBoundingClientRect().width - 16);
    await expect.poll(() => line(label)).toBe("1");
  }
});

it("moves no other column's edges when one is resized", async () => {
  await show(Default);
  const labels = ["Name", "Email", "Notes", "Role", "Status"];
  const left = (label: string) => Math.round(head(label).getBoundingClientRect().left);
  const widths = () => labels.map(width);
  const table = () => container.querySelector("table")!.getBoundingClientRect().width;
  const full = table();
  const before = widths();

  // Role, the last resizable column, takes the space given up.
  const role = left("Role");
  const release = await drag("Name", -20);
  await expect.poll(() => width("Name")).toBe(before[0]! - 20);
  const dragged = widths();
  expect(dragged).toEqual([before[0]! - 20, before[1], before[2], before[3]! + 20, before[4]]);
  release();
  await expect.poll(() => saved(WIDTHS)).toEqual({ name: before[0]! - 20 });
  await new Promise(requestAnimationFrame);
  expect(widths()).toEqual(dragged);
  expect(left("Role")).toBe(role - 20);
  expect(table()).toBe(full);

  (handle("Notes").element() as HTMLElement).focus();
  await userEvent.keyboard("{ArrowLeft}");
  await expect.poll(() => width("Notes")).toBe(before[2]! - 10);
  const settled = [dragged[0], dragged[1], dragged[2]! - 10, dragged[3]! + 10, dragged[4]];
  expect(widths()).toEqual(settled);
  await reload(Default);
  await expect.poll(widths).toEqual(settled);

  // Role itself: the column after it takes the space.
  (await drag("Role", -30))();
  await expect.poll(() => width("Role")).toBe(settled[3]! - 30);
  expect(widths().slice(0, 3)).toEqual(settled.slice(0, 3));
  expect(table()).toBe(full);
});

it("renders no row while a column is dragged, nor when the others already have widths", async () => {
  let renders = 0;
  const columns: DataTableColumn<{ a: string }>[] = ["a", "b", "c"].map((id) => ({
    id,
    label: id.toUpperCase(),
    cell: () => {
      renders += 1;
      return "A value of some length";
    },
  }));
  const rows = [{ a: "1" }, { a: "2" }];
  localStorage.setItem("table-builder:renders:resizing", "true");
  localStorage.setItem("table-builder:renders:fit", "false");
  function Counted() {
    const columnSizing = useColumnSizing({ columns, tableId: "renders" });
    // A new handler on each render, as pages often pass.
    return createElement(DataTable<{ a: string }>, {
      columns,
      rows,
      columnSizing,
      onRowClick: () => {},
      empty: null,
    });
  }
  root?.render(createElement(Counted));
  await expect.element(page.getByRole("table")).toBeVisible();
  const first = width("A");
  const mounted = renders;
  const release = await drag("A", -150);
  await expect.poll(() => width("A")).toBe(first - 150);
  expect(renders).toBe(mounted);
  release();
  await expect
    .poll(() => container.querySelector("table")!.hasAttribute("data-column-drag"))
    .toBe(false);
  expect(width("A")).toBe(first - 150);

  const settled = renders;
  (await drag("A", 40))();
  await expect.poll(() => width("A")).toBe(first - 110);
  await expect
    .poll(() => container.querySelector("table")!.hasAttribute("data-column-drag"))
    .toBe(false);
  expect(renders).toBe(settled);
  expect(width("A")).toBe(first - 110);
});

it("keeps both widths when a second drag ends before the first is rendered", async () => {
  await show(Default);
  const notes = await drag("Notes", 40);
  await new Promise(requestAnimationFrame);
  notes();
  const role = await drag("Role", 30);
  role();
  expect(Object.keys(saved(WIDTHS) as object).sort()).toEqual(["notes", "role"]);
  // Again without a frame in between.
  const target = handle("Notes").element();
  const { right } = target.getBoundingClientRect();
  pointer("pointerdown", target, right);
  pointer("pointermove", target, right + 23);
  pointer("pointerup", target, right + 23);
  const other = handle("Role").element();
  const edge = other.getBoundingClientRect().right;
  pointer("pointerdown", other, edge);
  pointer("pointermove", other, edge + 13);
  pointer("pointerup", other, edge + 13);
  await expect
    .poll(() => container.querySelector("table")!.hasAttribute("data-column-drag"))
    .toBe(false);
  expect(saved(WIDTHS)).toEqual({ notes: 280, role: width("Role") });
  expect(width("Notes")).toBe(280);
});

it("starts a drag from the border as it is, and moves once per frame", async () => {
  await show(Default);
  const target = handle("Role").element();
  target.setPointerCapture = () => {};
  const before = width("Role");
  const { right } = target.getBoundingClientRect();
  pointer("pointerdown", target, right);
  pointer("pointermove", target, right + 2);
  pointer("pointermove", target, right + 4);
  pointer("pointermove", target, right + 9);
  expect(width("Role")).toBe(before);
  await new Promise(requestAnimationFrame);
  expect(width("Role")).toBe(before + 6);
  // A release doesn't wait for the frame.
  pointer("pointermove", target, right + 23);
  pointer("pointerup", target, right + 23);
  expect(width("Role")).toBe(before + 20);
  await expect.poll(() => saved(WIDTHS)).toEqual({ role: before + 20 });
});

it("doesn't jump when a column starts below its minimum width", async () => {
  localStorage.setItem("table-builder:storybook-column-sizing:held", '{"email":40}');
  await show(Default);
  await expect.poll(() => width("Email")).toBe(40);
  const release = await drag("Email", 6);
  await expect.poll(() => width("Email")).toBe(46);
  pointer("pointermove", handle("Email").element(), 0);
  await expect.poll(() => width("Email")).toBe(40);
  release();
  await expect.poll(() => width("Email")).toBe(40);
  expect(localStorage.getItem(WIDTHS)).toBeNull();
});

it.each([
  ["a column fills the table", '{"name":300,"email":300,"notes":400}'],
  ["every column has a width", '{"name":300,"email":300,"notes":400,"role":200}'],
])("keeps the scroll position while a column gets narrower and %s", async (_, widths) => {
  localStorage.setItem(WIDTHS, widths);
  await show(Default);
  await expect.poll(() => width("Notes")).toBe(400);
  const scroller = container.querySelector<HTMLElement>("[data-slot=table-container]")!;
  scroller.style.width = "600px";
  scroller.scrollLeft = 9999;
  const { scrollLeft } = scroller;
  expect(scrollLeft).toBeGreaterThan(100);
  const { right } = head("Notes").getBoundingClientRect();
  const release = await drag("Notes", -90);
  await expect.poll(() => width("Notes")).toBe(310);
  expect(scroller.scrollLeft).toBe(scrollLeft);
  expect(Math.abs(head("Notes").getBoundingClientRect().right - right + 90)).toBeLessThan(1.5);
  release();
  await expect.poll(() => scroller.scrollLeft).toBeLessThan(scrollLeft);
  expect(width("Notes")).toBe(310);
});

it("cancels a drag on Escape", async () => {
  await show(Default);
  const before = width("Name");
  const release = await drag("Name", 80);
  await expect.poll(() => width("Name")).toBe(before + 80);
  (handle("Name").element() as HTMLElement).focus();
  await userEvent.keyboard("{Escape}");
  release();
  await expect.poll(() => width("Name")).toBe(before);
  expect(localStorage.getItem(WIDTHS)).toBeNull();
});

it("keeps the declared limits, and fits a column to its content on double-click", async () => {
  await show(Default);
  expect(width("Notes")).toBe(220);
  (await drag("Notes", 600))();
  await expect.poll(() => width("Notes")).toBe(400);
  (await drag("Notes", -600))();
  await expect.poll(() => width("Notes")).toBe(100);
  (await drag("Role", 30))();
  await expect.poll(() => Object.keys(saved(WIDTHS) as object)).toEqual(["notes", "role"]);

  // Its text is longer than the column may get.
  await userEvent.dblClick(handle("Notes"));
  await expect.poll(() => width("Notes")).toBe(400);

  (await drag("Email", -400))();
  await expect.poll(() => width("Email")).toBe(64);
  await userEvent.dblClick(handle("Email"));
  await expect.poll(() => width("Email")).toBeGreaterThan(100);
  const values = [...container.querySelectorAll("[data-slot=inline-copy-text] > span")];
  expect(values.some(isCut)).toBe(false);
  const fitted = width("Email");
  expect(saved(WIDTHS)).toMatchObject({ email: fitted });

  // From a column that is too wide, the fit is the same.
  (await drag("Email", 200))();
  await expect.poll(() => width("Email")).toBe(fitted + 200);
  await userEvent.dblClick(handle("Email"));
  await expect.poll(() => width("Email")).toBe(fitted);
  expect(container.querySelector("table")!.style.width).toBe("");
});

it("fits every column to its content from the menu, and goes back", async () => {
  localStorage.setItem(WIDTHS, '{"name":300,"email":80}');
  await show(Default);
  await expect.poll(() => width("Email")).toBe(80);
  const labels = ["Name", "Email", "Notes", "Role", "Status"];
  const before = labels.map(width);
  await openMenu();
  const toggle = page.getByRole("switch", { name: "Fit to content" });
  await expect.element(toggle).not.toBeChecked();
  await userEvent.click(toggle);
  await expect.poll(() => width("Email")).toBeGreaterThan(100);
  expect(width("Name")).toBeLessThan(200);
  // Within its declared limit.
  expect(width("Notes")).toBe(400);
  for (const label of ["Name", "Email", "Role"]) expect(isCut(cell(label))).toBe(false);
  expect(localStorage.getItem(FIT)).toBeNull();
  const fitted = labels.map(width);

  await reload(Default);
  await expect.poll(() => labels.map(width)).toEqual(fitted);
  await openMenu();
  await userEvent.click(toggle);
  await expect.poll(() => labels.map(width)).toEqual(before);
  expect(saved(FIT)).toBe(false);
});

it("turns the fit off for a resized column only", async () => {
  localStorage.setItem(WIDTHS, '{"email":80}');
  localStorage.removeItem(FIT);
  await show(Default);
  await expect.poll(() => width("Notes")).toBe(400);
  const email = width("Email");
  const name = width("Name");
  expect(email).toBeGreaterThan(100);
  (await drag("Name", 40))();
  await expect.poll(() => width("Name")).toBe(name + 40);
  await expect.poll(() => saved(FITS)).toEqual({ name: false });
  expect(saved(FIT)).toBeNull();
  expect([width("Email"), width("Notes")]).toEqual([email, 400]);
});

it("fits one column from the menu, and the switch for all clears that", async () => {
  localStorage.setItem(WIDTHS, '{"email":80}');
  await show(Default);
  await expect.poll(() => width("Email")).toBe(80);
  await openMenu();
  const one = page.getByRole("button", { name: "Fit Email to content" });
  await expect.element(one).toHaveAttribute("aria-pressed", "false");
  await userEvent.click(one);
  await expect.poll(() => width("Email")).toBeGreaterThan(100);
  expect(saved(FITS)).toEqual({ email: true });
  expect(saved(FIT)).toBe(false);
  await userEvent.click(one);
  await expect.poll(() => width("Email")).toBe(80);
  expect(localStorage.getItem(FITS)).toBeNull();

  await userEvent.click(one);
  const all = page.getByRole("switch", { name: "Fit to content" });
  await userEvent.click(all);
  expect(localStorage.getItem(FITS)).toBeNull();
  await userEvent.click(all);
  await expect.poll(() => width("Email")).toBe(80);
  await expect.element(one).toHaveAttribute("aria-pressed", "false");
});

it("fits rows that arrive later, without narrowing for shorter ones", async () => {
  const columns: DataTableColumn<{ text: string }>[] = [
    { id: "text", label: "Text" },
    { id: "rest", label: "Rest" },
  ];
  function Late({ texts, loading }: { texts: string[]; loading?: boolean }) {
    return createElement(DataTable<{ text: string }>, {
      columns,
      rows: texts.map((text) => ({ text })),
      loading: loading ?? false,
      columnSizing: useColumnSizing({ columns, tableId: "late" }),
      empty: null,
    });
  }
  root?.render(createElement(Late, { texts: [], loading: true }));
  await expect.element(page.getByRole("table")).toBeVisible();
  root?.render(createElement(Late, { texts: ["Ada Lovelace"] }));
  await expect.poll(() => cell("Text").textContent).toBe("Ada Lovelace");
  const first = width("Text");
  expect(first).toBeLessThan(200);
  expect(isCut(cell("Text"))).toBe(false);
  const long = "A considerably longer value than the first";
  root?.render(createElement(Late, { texts: ["Ada Lovelace", long] }));
  await expect.poll(() => width("Text")).toBeGreaterThan(first + 50);
  const wide = width("Text");
  root?.render(createElement(Late, { texts: ["Ada", "Bob", "Eve"] }));
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(width("Text")).toBe(wide);
});

it("resizes and fits with the keyboard", async () => {
  await show(Default);
  const grip = handle("Notes");
  (grip.element() as HTMLElement).focus();
  await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowLeft}");
  await expect.poll(() => width("Notes")).toBe(230);
  await expect.element(grip).toHaveAttribute("aria-valuenow", "230");
  await expect.element(grip).toHaveAttribute("aria-valuetext", "230 pixels");
  await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}");
  await expect.poll(() => width("Notes")).toBe(280);
  await userEvent.keyboard("{Home}");
  await expect.poll(() => width("Notes")).toBe(100);
  await userEvent.keyboard("{End}");
  await expect.poll(() => width("Notes")).toBe(400);
  expect(saved(WIDTHS)).toEqual({ notes: 400 });
  await userEvent.keyboard("{Home}");
  await expect.poll(() => width("Notes")).toBe(100);
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => width("Notes")).toBe(400);
  await expect.element(grip).toHaveFocus();
});

it("names the header by its label alone, and offers no handle on a fixed column", async () => {
  await show(Default);
  await expect
    .element(page.getByRole("columnheader", { name: "Notes", exact: true }))
    .toBeVisible();
  expect(handle("Status").elements()).toHaveLength(0);
});

it("cuts text short in plain, nested and copyable cells, keeping the copy button in view", async () => {
  await show(Default);
  localStorage.setItem(WIDTHS, '{"name":70,"email":110}');
  await reload(Default);
  await expect.poll(() => width("Email")).toBe(110);
  expect(isCut(cell("Name"))).toBe(true);
  expect(getComputedStyle(cell("Name")).textOverflow).toBe("ellipsis");
  for (const text of cell("Notes").querySelectorAll("[data-slot=text]")) {
    expect(getComputedStyle(text).textOverflow).toBe("ellipsis");
  }
  expect(isCut(cell("Notes").querySelector("[data-slot=text]")!)).toBe(true);

  const email = cell("Email");
  const value = email.querySelector("[data-slot=inline-copy-text] > span")!;
  expect(isCut(value)).toBe(true);
  expect(getComputedStyle(value).textOverflow).toBe("ellipsis");
  const copy = email.querySelector("button")!.getBoundingClientRect();
  expect(copy.width).toBeGreaterThan(0);
  expect(copy.right).toBeLessThanOrEqual(email.getBoundingClientRect().right);
  expect(copy.left).toBeGreaterThanOrEqual(value.getBoundingClientRect().right);
});

it("wraps a column from the menu, keeps it across a reload and resets everything", async () => {
  await show(Default);
  const height = cell("Notes").getBoundingClientRect().height;
  await openMenu();
  const toggle = page.getByRole("button", { name: "Wrap text in Notes" });
  await expect.element(toggle).toHaveAttribute("aria-pressed", "false");
  await userEvent.click(toggle);
  await expect.element(toggle).toHaveAttribute("aria-pressed", "true");
  await expect
    .poll(() => cell("Notes").getBoundingClientRect().height)
    .toBeGreaterThan(height + 10);
  expect(width("Notes")).toBe(220);
  expect(isCut(cell("Notes"))).toBe(false);
  expect(saved(WRAPS)).toEqual({ notes: true });
  await userEvent.keyboard("{Escape}");
  (await drag("Role", 40))();
  await expect.poll(() => localStorage.getItem(WIDTHS)).not.toBeNull();
  const role = width("Role");

  await reload(Default);
  await expect.poll(() => width("Role")).toBe(role);
  expect(cell("Notes").getBoundingClientRect().height).toBeGreaterThan(height + 10);

  await openMenu();
  await userEvent.click(page.getByRole("button", { name: "Reset widths and wrapping" }));
  await expect.poll(() => cell("Notes").getBoundingClientRect().height).toBe(height);
  expect(Object.keys(localStorage)).toEqual([RESIZING]);
});

it("shows the resize handles only while the viewer has them turned on", async () => {
  localStorage.removeItem(RESIZING);
  localStorage.setItem(WIDTHS, '{"notes":300}');
  await show(Default);
  await expect.poll(() => width("Notes")).toBe(300);
  expect(page.getByRole("separator").elements()).toHaveLength(0);
  await openMenu();
  const toggle = page.getByRole("switch", { name: "Resize columns" });
  await expect.element(toggle).not.toBeChecked();
  await userEvent.click(toggle);
  await expect.poll(() => page.getByRole("separator").elements().length).toBe(4);
  expect(saved(RESIZING)).toBe(true);

  await reload(Default);
  await expect.poll(() => page.getByRole("separator").elements().length).toBe(4);
  await openMenu();
  await userEvent.click(toggle);
  await expect.poll(() => page.getByRole("separator").elements().length).toBe(0);
  expect(width("Notes")).toBe(300);
});

it("keeps choices out of storage when the table turns it off", async () => {
  localStorage.clear();
  await show(Unsaved);
  await openMenu();
  await userEvent.click(page.getByRole("switch", { name: "Resize columns" }));
  await userEvent.keyboard("{Escape}");
  // Fitted by default, at the column's limit.
  const fitted = width("Notes");
  (await drag("Notes", -50))();
  await expect.poll(() => width("Notes")).toBe(fitted - 50);
  await openMenu();
  await userEvent.click(page.getByRole("button", { name: "Wrap text in Name" }));
  expect(localStorage.length).toBe(0);
  await reload(Unsaved);
  await expect.poll(() => width("Notes")).toBe(fitted);
});

it("ignores saved values that don't fit the table", async () => {
  localStorage.setItem(WIDTHS, '{"notes":"wide","removed":300,"status":500}');
  localStorage.setItem(WRAPS, "[true]");
  await show(Default);
  await expect.poll(() => width("Notes")).toBe(220);
  expect(width("Status")).toBeLessThan(400);
});

it("moves the pinned offsets with a resize", async () => {
  await show(Default);
  const scroller = container.querySelector<HTMLElement>("[data-slot=table-container]")!;
  scroller.style.width = "420px";
  const release = await drag("Name", 40);
  const aligned = () => {
    scroller.scrollLeft = 60;
    return Math.abs(
      head("Email").getBoundingClientRect().left - head("Name").getBoundingClientRect().right,
    );
  };
  await expect.poll(aligned).toBeLessThan(1);
  release();
  await expect.poll(aligned).toBeLessThan(1);
  expect(cell("Email").getBoundingClientRect().left).toBe(
    head("Email").getBoundingClientRect().left,
  );
});

it("caps a saved width on a small screen without changing what is saved", async () => {
  localStorage.setItem(WIDTHS, '{"name":600}');
  await show(Default);
  await expect.poll(() => width("Name")).toBe(600);
  await page.viewport(800, 900);
  await expect.poll(() => width("Name")).toBe(480);
  // Name and Email are both pinned, so together they take what one column may.
  await page.viewport(400, 900);
  await expect.poll(() => width("Name")).toBe(120);
  await expect.element(handle("Name")).toHaveAttribute("aria-valuemax", "120");
  expect(width("Notes")).toBe(220);
  expect(saved(WIDTHS)).toEqual({ name: 600 });
  await page.viewport(1280, 900);
  await expect.poll(() => width("Name")).toBe(600);
});

it("offers wrapping without ordering", async () => {
  await show(WithoutOrdering);
  await openMenu();
  await expect.element(page.getByRole("button", { name: "Wrap text in Notes" })).toBeVisible();
  expect(page.getByRole("button", { name: /^(Pin|Move) / }).elements()).toHaveLength(0);
  await userEvent.click(page.getByRole("checkbox", { name: "Email" }));
  await expect.poll(() => container.querySelectorAll("thead th").length).toBe(4);
});

it("applies declared widths and wrapping without a viewer's layout", async () => {
  await show(Declared);
  expect(width("Notes")).toBe(220);
  expect(getComputedStyle(cell("Notes")).whiteSpace).toBe("normal");
  expect(page.getByRole("separator").elements()).toHaveLength(0);
});

it("adds nothing to a table that doesn't use the feature", async () => {
  const columns: DataTableColumn<{ name: string }>[] = [
    { id: "name", label: "Name", headerClassName: "w-20" },
  ];
  root?.render(
    createElement(DataTable<{ name: string }>, { columns, rows: [{ name: "Ada" }], empty: null }),
  );
  await expect.element(page.getByRole("table")).toBeVisible();
  expect(container.querySelector("table")!.hasAttribute("style")).toBe(false);
  for (const element of container.querySelectorAll("th, td")) {
    expect(element.getAttributeNames().sort()).toEqual(
      element.tagName === "TH" ? ["class", "data-slot", "scope"] : ["class", "data-slot"],
    );
    expect(element.innerHTML).toBe(element.textContent);
  }
});

it("gives exact widths when every column has one", async () => {
  const columns: DataTableColumn<{ a: string; b: string }>[] = [
    { id: "a", label: "A", width: 120 },
    { id: "b", label: "B", width: 90 },
  ];
  root?.render(
    createElement(DataTable<{ a: string; b: string }>, {
      columns,
      rows: [{ a: "A long value that does not fit", b: "Another long value" }],
      empty: null,
    }),
  );
  await expect.element(page.getByRole("table")).toBeVisible();
  expect([width("A"), width("B")]).toEqual([120, 90]);
});

it("measures virtual rows again when a width or a wrap choice changes", async () => {
  const columns: DataTableColumn<{ text: string }>[] = [
    { id: "text", label: "Text", width: 120 },
    { id: "rest", label: "Rest" },
  ];
  const heights: number[] = [];
  // Measures a row only when it is handed one, unlike a virtualizer that also observes it.
  const measureRow = (row: HTMLTableRowElement | null) => {
    if (row) heights.push(row.getBoundingClientRect().height);
  };
  let layout: ReturnType<typeof useColumnSizing> | undefined;
  function Virtual() {
    const [rows] = useState([{ text: "Several words that need more than one line to show" }]);
    layout = useColumnSizing({ columns, columnsStorage: false });
    return createElement(DataTable<{ text: string }>, {
      columns,
      rows,
      // Fitting measures the rows once more.
      columnSizing: { ...layout, fit: false, fits: {} },
      empty: null,
      virtualWindow: {
        total: 1,
        start: 0,
        offset: 0,
        paddingTop: 0,
        paddingBottom: 0,
        measureRow,
      },
    });
  }
  root?.render(createElement(Virtual));
  await expect.poll(() => heights.length).toBe(1);
  layout?.onWrapChange("text", true);
  await expect.poll(() => heights.length).toBe(2);
  expect(heights[1]!).toBeGreaterThan(heights[0]! * 1.5);
  layout?.onWidthChange("text", 400);
  await expect.poll(() => heights.length).toBe(3);
  expect(heights[2]!).toBe(heights[0]!);
});
