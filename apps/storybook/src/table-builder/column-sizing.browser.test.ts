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
/** Presses a column's handle and moves it by `distance`, leaving it pressed. */
async function drag(label: string, distance: number) {
  const target = handle(label).element();
  // A made-up pointer can't be captured; the events go straight to the handle anyway.
  target.setPointerCapture = () => {};
  const { right } = target.getBoundingClientRect();
  pointer("pointerdown", target, right);
  pointer("pointermove", target, right + distance / 2);
  await new Promise(requestAnimationFrame);
  pointer("pointermove", target, right + distance);
  return () => pointer("pointerup", target, right + distance);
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
  const table = container.querySelector("table")!;
  expect(table.getBoundingClientRect().width).toBe(
    table.parentElement!.getBoundingClientRect().width,
  );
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
  localStorage.clear();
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
  (await drag("Notes", 50))();
  await expect.poll(() => width("Notes")).toBe(270);
  await openMenu();
  await userEvent.click(page.getByRole("button", { name: "Wrap text in Name" }));
  expect(localStorage.length).toBe(0);
  await reload(Unsaved);
  await expect.poll(() => width("Notes")).toBe(220);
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
      columnSizing: layout,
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
