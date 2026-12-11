import { composeStories } from "@storybook/react-vite";
import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import * as stories from "./pager.stories";
import "../styles.css";

const {
  Cursor,
  CursorEmpty,
  CursorLoading,
  CursorOnePage,
  Pages,
  PagesEmpty,
  PagesFromLink,
  PagesLoading,
  PagesOnePage,
  Vietnamese,
} = composeStories(stories);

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

const pager = () => page.getByRole("navigation", { name: "Pagination" });
const button = (name: string) => pager().getByRole("button", { name, exact: true });
const sizePicker = () => pager().getByRole("combobox", { name: "Rows per page" });
const spinner = () => pager().getByRole("status", { name: "Loading…" });
const url = () => container.querySelector('[aria-label="URL search"]')?.textContent;
const history = () => page.getByRole("status", { name: "History" });
const firstRow = () => page.getByRole("row").nth(1);

async function render(story: Parameters<typeof createElement>[0]) {
  root?.render(createElement(story));
  await expect.element(pager()).toBeVisible();
}

async function expectEnabled(enabled: Record<string, boolean>) {
  for (const [name, on] of Object.entries(enabled)) {
    if (on) await expect.element(button(name)).toBeEnabled();
    else await expect.element(button(name)).toBeDisabled();
  }
}

it("shows the range, the page number, and moves only where it can", async () => {
  await render(Pages);
  await expect.element(pager()).toMatchTextContent(/^1–20 of 134/);
  await expect.element(pager()).toMatchTextContent(/Page 1\/7/);
  await expect.element(sizePicker()).toHaveValue("20");
  await expectEnabled({
    "First page": false,
    "Previous page": false,
    "Next page": true,
    "Last page": true,
  });
});

it("pushes a history entry for each page move", async () => {
  await render(Pages);
  await userEvent.click(button("Next page"));
  await expect.element(pager()).toMatchTextContent(/^21–40 of 134/);
  await expect.element(spinner()).not.toBeInTheDocument();
  expect(url()).toBe("?tab=people&page=2");
  await expect.element(history()).toHaveTextContent("2 entries, last write: push");

  await userEvent.click(button("Last page"));
  await expect.element(pager()).toMatchTextContent(/^121–134 of 134/);
  await expect.element(pager()).toMatchTextContent(/Page 7\/7/);
  expect(url()).toBe("?tab=people&page=7");
  await expect.element(history()).toHaveTextContent("3 entries, last write: push");
  await expectEnabled({ "First page": true, "Previous page": true, "Next page": false });

  await userEvent.click(button("First page"));
  await expect.element(pager()).toMatchTextContent(/^1–20 of 134/);
  expect(url()).toBe("?tab=people");
  await expect.element(history()).toHaveTextContent("4 entries, last write: push");
});

it("replaces the history entry on a size change and goes back to page 1", async () => {
  await render(Pages);
  await userEvent.click(button("Next page"));
  await userEvent.click(button("Next page"));
  await expect.element(pager()).toMatchTextContent(/^41–60 of 134/);
  await expect.element(history()).toHaveTextContent("3 entries, last write: push");
  await userEvent.selectOptions(sizePicker(), "50");
  await expect.element(pager()).toMatchTextContent(/^1–50 of 134/);
  await expect.element(pager()).toMatchTextContent(/Page 1\/3/);
  expect(url()).toBe("?tab=people&size=50");
  await expect.element(history()).toHaveTextContent("3 entries, last write: replace");
  // Back at the default size, `size` leaves the URL.
  await userEvent.selectOptions(sizePicker(), "20");
  await expect.poll(url).toBe("?tab=people");
});

it("drops a size the table doesn't declare", async () => {
  await render(PagesFromLink);
  await expect.element(sizePicker()).toHaveValue("20");
  await expect.element(pager()).toMatchTextContent(/^41–60 of 134/);
  await userEvent.click(button("Next page"));
  await expect.poll(url).toBe("?page=4");
});

it("disables every move when everything fits on one page", async () => {
  await render(PagesOnePage);
  await expect.element(pager()).toMatchTextContent(/^1–7 of 7/);
  await expect.element(pager()).toMatchTextContent(/Page 1\/1/);
  await expectEnabled({
    "First page": false,
    "Previous page": false,
    "Next page": false,
    "Last page": false,
  });
});

it("still shows the bar with no rows, its buttons disabled", async () => {
  await render(PagesEmpty);
  await expect.element(pager()).toMatchTextContent(/^0 rows/);
  await expect.element(pager()).toMatchTextContent(/Page 1\/1/);
  await expect.element(page.getByText("No members yet")).toBeVisible();
  await expectEnabled({
    "First page": false,
    "Previous page": false,
    "Next page": false,
    "Last page": false,
  });
});

it("disables every control while loading, keeping the rows", async () => {
  await render(PagesLoading);
  await expect.element(spinner()).toBeVisible();
  await expect.element(firstRow()).toMatchTextContent(/Ada Lovelace 1/);
  await expect.element(pager()).toHaveAttribute("aria-busy", "true");
  await expect.element(sizePicker()).toBeDisabled();
  await expectEnabled({
    "First page": false,
    "Previous page": false,
    "Next page": false,
    "Last page": false,
  });
});

it("moves a cursor table with the API's cursors, back and forward only", async () => {
  await render(Cursor);
  await expect.element(pager()).toMatchTextContent(/^20 rows/);
  expect(pager().element().textContent).not.toMatch(/Page \d/);
  expect(button("First page").query()).toBeNull();
  expect(button("Last page").query()).toBeNull();
  await expectEnabled({ "Previous page": false, "Next page": true });

  await userEvent.click(button("Next page"));
  await expect.element(button("Previous page")).toBeEnabled();
  expect(url()).toBe(`?cursor=${btoa("offset:20")}`);
  await expect.element(history()).toHaveTextContent("2 entries, last write: push");
  await expect.element(firstRow()).toMatchTextContent(/Edsger Turing 21/);

  await userEvent.click(button("Previous page"));
  await expect.element(button("Previous page")).toBeDisabled();
  await expect.element(history()).toHaveTextContent("3 entries, last write: push");

  await userEvent.selectOptions(sizePicker(), "100");
  await expect.element(history()).toHaveTextContent("3 entries, last write: replace");
  await expect.poll(url).toBe("?size=100");
  await expect.element(pager()).toMatchTextContent(/^100 rows/);
});

it("shows a cursor table's empty, one-page and loading states", async () => {
  await render(CursorEmpty);
  await expect.element(pager()).toMatchTextContent(/^0 rows/);
  await expectEnabled({ "Previous page": false, "Next page": false });

  await render(CursorOnePage);
  await expect.element(pager()).toMatchTextContent(/^7 rows/);
  await expectEnabled({ "Previous page": false, "Next page": false });

  await render(CursorLoading);
  await expect.element(spinner()).toBeVisible();
  await expect.element(sizePicker()).toBeDisabled();
  await expectEnabled({ "Previous page": false, "Next page": false });
});

it("shows the page's text, with numbers in its locale", async () => {
  root?.render(createElement(Vietnamese));
  const nav = page.getByRole("navigation", { name: "Phân trang" });
  await expect.element(nav).toMatchTextContent(/^21–40 trên 2\.400/);
  await expect.element(nav).toMatchTextContent(/Trang 2\/120/);
  await expect.element(nav.getByRole("button", { name: "Trang đầu" })).toBeEnabled();
  await expect.element(nav.getByRole("combobox", { name: "Số dòng" })).toBeEnabled();
});
