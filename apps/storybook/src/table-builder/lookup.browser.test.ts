import { composeStories } from "@storybook/react-vite";
import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import * as stories from "./lookup.stories";
import "../styles.css";

const { Default, FromLink, FailingSources } = composeStories(stories);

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

const bar = () => page.getByRole("group", { name: "Filter notifications" });
const addButton = () => page.getByRole("button", { name: /^Filter/ });
// Read off the element: an open popover hides the rest of the page from the accessibility tree.
const output = (label: string) => container.querySelector(`[aria-label="${label}"]`)?.textContent;
const url = () => output("URL search");
const searches = () => output("Searches");
const chip = (label: string) => page.getByRole("button", { name: new RegExp(`^${label}: `) });
const search = () => page.getByRole("combobox", { name: "Recipient" });
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function render(story: Parameters<typeof createElement>[0]) {
  root?.render(createElement(story));
  await expect.element(bar()).toBeVisible();
}

async function openRecipient() {
  await userEvent.click(addButton());
  await userEvent.click(page.getByRole("option", { name: "Recipient" }));
  await expect.element(search()).toHaveFocus();
}

it("asks for more text below the minimum length and searches nothing", async () => {
  await render(Default);
  await openRecipient();
  await expect.element(page.getByText("Type at least 2 characters.")).toBeVisible();
  await userEvent.keyboard("a");
  await expect.element(page.getByText("Type at least 2 characters.")).toBeVisible();
  await sleep(500);
  expect(searches()).toBe("(none)");
});

it("searches once typing pauses, not on every key", async () => {
  await render(Default);
  await openRecipient();
  await userEvent.keyboard("ada");
  // Still inside the debounce: nothing has been asked yet.
  await expect.element(page.getByText("Searching…")).toBeVisible();
  expect(searches()).toBe("(none)");
  const result = page.getByRole("option", { name: /Ada Lovelace/ });
  await expect.element(result).toBeVisible();
  await expect.element(result.getByText("ada@example.com")).toBeVisible();
  expect(searches()).toBe("ada");
});

it("applies a pick, closes, and keeps the URL value-only", async () => {
  await render(Default);
  await openRecipient();
  await userEvent.keyboard("grace");
  await userEvent.click(page.getByRole("option", { name: /Grace Hopper/ }));
  await expect.element(search()).not.toBeInTheDocument();
  await expect.element(chip("Recipient")).toHaveTextContent("Grace Hopper");
  await expect.poll(url).toBe(`?filters={"recipient":"u-1002"}`);
});

it("tells the viewer when the search has more, no or failed results", async () => {
  await render(Default);
  await openRecipient();
  await userEvent.keyboard("ex");
  await expect
    .element(page.getByText("Showing the first results. Type more to narrow."))
    .toBeVisible();
  await userEvent.keyboard("{Control>}a{/Control}zzz");
  await expect.element(page.getByText("No matches for “zzz”.")).toBeVisible();
  await userEvent.keyboard("{Control>}a{/Control}fail");
  await expect.element(page.getByText("Search failed. Try again.")).toBeVisible();
});

it("offers a pasted id as its own row, labelled by the page once it loads", async () => {
  await render(Default);
  await openRecipient();
  await userEvent.keyboard("u-1007");
  const typed = page.getByRole("option", { name: "Use “u-1007”" });
  await expect.element(typed).toBeVisible();
  await userEvent.click(typed);
  await expect.element(chip("Recipient")).toHaveTextContent("Loading…");
  await expect.element(chip("Recipient")).toHaveTextContent("Donald Knuth");
  await expect.poll(url).toBe(`?filters={"recipient":"u-1007"}`);
});

it("shows linked values raw until the page's labels and list load", async () => {
  await render(FromLink);
  await expect.element(chip("Recipient")).toHaveTextContent("Loading…");
  await expect.element(chip("Workflow")).toHaveTextContent("wf-2 +1");
  await expect.element(chip("Recipient")).toHaveTextContent("Grace Hopper");
  await expect.element(chip("Workflow")).toHaveTextContent("Password reset +1");
  await userEvent.click(chip("Workflow"));
  // A loaded list always has a search box, and keeps a value it doesn't know.
  await expect.element(page.getByRole("combobox", { name: "Workflow" })).toHaveFocus();
  const list = page.getByRole("listbox", { name: "Workflow" });
  await expect.element(list.getByRole("option", { name: "wf-legacy" })).toBeVisible();
  await expect
    .element(list.getByRole("option", { name: "wf-legacy" }))
    .toHaveAttribute("aria-checked", "true");
  await userEvent.click(list.getByRole("option", { name: "Welcome email" }));
  await expect
    .poll(url)
    .toBe(`?filters={"recipient":"u-1002","workflow":["wf-1","wf-2","wf-legacy"]}`);
});

it("says when the loaded list failed", async () => {
  await render(FailingSources);
  await userEvent.click(addButton());
  await userEvent.click(page.getByRole("option", { name: "Workflow" }));
  await expect.element(page.getByText("Couldn't load the list.")).toBeVisible();
});

it("shows a bare value with the full value in a tooltip", async () => {
  await render(FailingSources);
  await expect.element(chip("Recipient")).toHaveTextContent("u-1003-with-a-long-suffix");
  await userEvent.hover(chip("Recipient"));
  await expect.element(page.getByRole("tooltip")).toHaveTextContent("u-1003-with-a-long-suffix");
});

it("remembers a picked label while the table is mounted, and forgets it on unmount", async () => {
  await render(FailingSources);
  await userEvent.click(chip("Recipient"));
  await expect.element(search()).toHaveFocus();
  await userEvent.keyboard("alan");
  await userEvent.click(page.getByRole("option", { name: /Alan Turing/ }));
  // The page's label failed, so the chip shows the one remembered from the pick.
  await expect.element(chip("Recipient")).toHaveTextContent("Alan Turing");
  await expect.poll(url).toBe(`?filters={"recipient":"u-1003"}`);
  await userEvent.click(page.getByRole("button", { name: "Unmount the table" }));
  await expect.element(bar()).not.toBeInTheDocument();
  await userEvent.click(page.getByRole("button", { name: "Mount the table" }));
  await expect.element(chip("Recipient")).toHaveTextContent("u-1003");
});
