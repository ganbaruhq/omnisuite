import { composeStories } from "@storybook/react-vite";
import { createElement, type ComponentType } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import * as stories from "./infinite.stories";
import "../styles.css";

const { PageSize, PageSizeFromLink, Cursor, CursorFromLink } = composeStories(stories);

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

const url = () => container.querySelector('[aria-label="URL search"]')?.textContent;
const history = () => container.querySelector('[aria-label="History"]')?.textContent;
const requests = () => container.querySelector('[aria-label="Requests"]')?.textContent;
/** The `#` column of every loaded row, skeletons left out. */
const numbers = () =>
  [...container.querySelectorAll("tbody:not([aria-hidden]) tr")].map((row) =>
    Number(row.querySelector("td")?.textContent),
  );
const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, index) => from + index);
const loadMore = () => page.getByRole("button", { name: "Load more" });
const loadEarlier = () => page.getByRole("button", { name: "Load earlier rows" });
const footer = () => container.querySelector('[data-slot="infinite-footer"]');
/** The footer's button, whatever its label while it loads. */
const footerButton = () => footer()?.querySelector("button") ?? null;
const shown = () => page.getByText(/^Showing /);
const failing = () => page.getByRole("checkbox", { name: "The API fails every load" });

async function render(story: ComponentType<{ readonly latency?: number }>) {
  root?.render(createElement(story, { latency: 30 }));
  await expect.element(shown()).toBeVisible();
}

it("appends the next batch as the end scrolls into view, without changing the URL on prefetch", async () => {
  await render(PageSize);
  await expect.element(shown()).toHaveTextContent("Showing 20 of 134");
  expect(numbers()).toEqual(range(1, 20));
  expect(loadEarlier().query()).toBeNull();
  footer()?.scrollIntoView();
  await expect.element(shown()).toHaveTextContent("Showing 40 of 134");
  expect(numbers()).toEqual(range(1, 40));
  expect(url()).toBe("(empty)");
  expect(history()).toBe("1 entry, last write: none");
  expect(requests()).toBe("page 1, page 2");
});

it("follows a cursor list's next cursor, with no total", async () => {
  await render(Cursor);
  await expect.element(shown()).toHaveTextContent("Showing 20");
  footer()?.scrollIntoView();
  await expect.element(shown()).toHaveTextContent("Showing 40");
  expect(numbers()).toEqual(range(1, 40));
  expect(url()).toBe("(empty)");
  expect(requests()).toBe("cursor (first), cursor o20");
});

it("opened mid-list, loads earlier rows above and moves the URL's page back by replacing", async () => {
  await render(PageSizeFromLink);
  expect(numbers()).toEqual(range(61, 80));
  await userEvent.click(loadEarlier());
  await expect.poll(numbers).toEqual(range(41, 80));
  expect(url()).toBe("?tab=open&page=3");
  expect(history()).toBe("1 entry, last write: replace");
  for (const page of [2, 1]) {
    await userEvent.click(loadEarlier());
    await expect.poll(numbers).toEqual(range(page * 20 - 19, 80));
  }
  expect(url()).toBe("?tab=open");
  expect(history()).toBe("1 entry, last write: replace");
  await expect.element(loadEarlier()).not.toBeInTheDocument();
  expect(requests()).toBe("page 4, page 3, page 2, page 1");
});

it("opened at a cursor, loads earlier rows from the API's previous cursor", async () => {
  await render(CursorFromLink);
  await expect.element(shown()).toHaveTextContent("Showing 20");
  expect(numbers()).toEqual(range(61, 80));
  await userEvent.click(loadEarlier());
  await expect.poll(numbers).toEqual(range(41, 80));
  expect(url()).toBe("?tab=open&cursor=o40");
  await userEvent.click(loadEarlier());
  await userEvent.click(loadEarlier());
  await expect.poll(numbers).toEqual(range(1, 80));
  // The list's start: the URL leaves the cursor out.
  expect(url()).toBe("?tab=open");
  expect(history()).toBe("1 entry, last write: replace");
  await expect.element(loadEarlier()).not.toBeInTheDocument();
});

it("keeps the rows after a failed batch, and Load more retries it", async () => {
  await render(PageSize);
  await userEvent.click(failing());
  await userEvent.click(loadMore());
  await expect.element(page.getByRole("alert")).toHaveTextContent("Couldn't load the rows.");
  expect(numbers()).toEqual(range(1, 20));
  await userEvent.click(failing());
  await userEvent.click(loadMore());
  await expect.element(shown()).toHaveTextContent("Showing 40 of 134");
  expect(numbers()).toEqual(range(1, 40));
  expect(page.getByRole("alert").query()).toBeNull();
  expect(url()).toBe("(empty)");
});

it("offers Load more as the retry when the first batch fails", async () => {
  await render(PageSize);
  await userEvent.click(failing());
  await userEvent.click(page.getByRole("button", { name: /^Filter/ }));
  await userEvent.click(page.getByRole("option", { name: "Title" }));
  await userEvent.keyboard("login{Enter}");
  await expect.element(page.getByRole("alert")).toHaveTextContent("Couldn't load the rows.");
  expect(numbers()).toEqual([]);
  expect(page.getByText("No tickets match these filters.").query()).toBeNull();
  await userEvent.click(failing());
  await userEvent.click(loadMore());
  await expect.element(shown()).toHaveTextContent("Showing 20 of 27");
  expect(page.getByRole("alert").query()).toBeNull();
});

it("starts again at the first page when a filter changes", async () => {
  await render(PageSizeFromLink);
  await userEvent.click(page.getByRole("button", { name: /^Filter/ }));
  await userEvent.click(page.getByRole("option", { name: "Title" }));
  await userEvent.keyboard("login{Enter}");
  await expect.element(shown()).toHaveTextContent("Showing 20 of 27");
  expect(numbers()).toEqual(range(0, 19).map((index) => index * 5 + 1));
  await expect.element(loadEarlier()).not.toBeInTheDocument();
  await expect.poll(url).toBe(`?tab=open&title=login`);
  expect(history()).toBe("1 entry, last write: replace");
});

it("with no rows, shows only the empty slot", async () => {
  await render(PageSize);
  await userEvent.click(page.getByRole("button", { name: /^Filter/ }));
  await userEvent.click(page.getByRole("option", { name: "Title" }));
  await userEvent.keyboard("nothing{Enter}");
  await expect.element(page.getByText("No tickets match these filters.")).toBeVisible();
  expect(shown().query()).toBeNull();
  expect(loadMore().query()).toBeNull();
});

it("reaches the end of the list from the keyboard alone", async () => {
  await render(PageSize);
  // Focus scrolls the button into view, so the sentinel may already be loading the next batch.
  for (let tab = 0; tab < 10 && document.activeElement !== footerButton(); tab++) {
    await userEvent.tab();
  }
  expect(document.activeElement).toBe(footerButton());
  for (let press = 0; press < 20 && footerButton() !== null; press++) {
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => footerButton()?.getAttribute("aria-busy") ?? null).toBeNull();
  }
  await expect.element(shown()).toHaveTextContent("Showing 134 of 134");
  await expect.element(page.getByText("End of list")).toHaveFocus();
  expect(numbers()).toEqual(range(1, 134));
});

for (const [mode, story, query] of [
  ["page", PageSize, "?page=2"],
  ["cursor", Cursor, "?cursor=o20"],
] as const) {
  it(`syncs the visible ${mode} in both directions without dropping batches`, async () => {
    await render(story);
    footer()?.scrollIntoView();
    await expect.poll(numbers).toEqual(range(1, 40));
    const rows = container.querySelectorAll("tbody tr");
    rows[20]?.scrollIntoView({ block: "start" });
    await expect.poll(url).toBe(query);
    expect(history()).toBe("1 entry, last write: replace");
    rows[0]?.scrollIntoView({ block: "start" });
    await expect.poll(url).toBe("(empty)");
    expect(numbers()).toEqual(range(1, 40));
    expect(requests()).toBe(mode === "page" ? "page 1, page 2" : "cursor (first), cursor o20");
  });
}
