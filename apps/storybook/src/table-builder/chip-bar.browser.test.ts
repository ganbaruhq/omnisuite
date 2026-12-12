import { composeStories } from "@storybook/react-vite";
import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import * as stories from "./chip-bar.stories";
import "../styles.css";

const { Default, FromLink, Vietnamese } = composeStories(stories);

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

const bar = () => page.getByRole("group", { name: "Filter members" });
const addButton = () => page.getByRole("button", { name: /^Filter/ });
const fieldList = () => page.getByRole("listbox", { name: "Filter fields" });
// Read off the element: an open popover hides the rest of the page from the accessibility tree.
const url = () => container.querySelector('[aria-label="URL search"]')?.textContent;
const history = () => page.getByRole("status", { name: "History" });
const chip = (label: string) => page.getByRole("button", { name: new RegExp(`^${label}: `) });
const remove = (label: string) => page.getByRole("button", { name: `Remove ${label} filter` });
const reset = () => page.getByRole("button", { name: "Reset" });

async function render(story: Parameters<typeof createElement>[0]) {
  root?.render(createElement(story));
  await expect.element(bar()).toBeVisible();
}

it("shows only set fields, a defaulted one with no ×, and no Reset at the defaults", async () => {
  await render(Default);
  await expect.element(chip("Status")).toHaveTextContent("Active +1");
  expect(remove("Status").query()).toBeNull();
  expect(chip("Name").query()).toBeNull();
  expect(reset().query()).toBeNull();
  await expect.poll(url).toBe("?tab=people&page=3");
});

it("opens the add menu with F, unless the viewer is typing", async () => {
  await render(Default);
  const input = document.body.appendChild(document.createElement("input"));
  try {
    input.focus();
    await userEvent.keyboard("f");
    expect(fieldList().query()).toBeNull();
    expect(input.value).toBe("f");
  } finally {
    input.remove();
  }
  await userEvent.keyboard("f");
  await expect.element(fieldList()).toBeVisible();
  await expect
    .poll(() =>
      [...fieldList().element().querySelectorAll("[cmdk-item]")].map((i) => i.textContent),
    )
    .toEqual(["Name", "Role", "Email"]);
});

it("applies typed text on Enter, closes, and writes the URL after the debounce", async () => {
  await render(Default);
  await userEvent.click(addButton());
  await userEvent.keyboard("Na");
  await userEvent.keyboard("{Enter}");
  const editor = page.getByRole("combobox", { name: "Name" });
  await expect.element(editor).toHaveFocus();
  await userEvent.keyboard("  ada ");
  await expect.element(page.getByRole("option", { name: "Apply “ada”" })).toBeVisible();
  // Typing alone applies nothing, and a draft never reaches the URL.
  expect(chip("Name").query()).toBeNull();
  await new Promise((resolve) => setTimeout(resolve, 400));
  expect(url()).toBe("?tab=people&page=3");
  await userEvent.keyboard("{Enter}");
  await expect.element(chip("Name")).toHaveTextContent("ada");
  await expect.element(editor).not.toBeInTheDocument();
  // Applied text waits for the debounce.
  expect(url()).toBe("?tab=people&page=3");
  // Filter changes replace the entry and clear the page, keeping the page's own keys.
  await expect.poll(url).toBe(`?tab=people&filters={"name":"ada"}`);
  await expect.element(history()).toHaveTextContent("1 entry, last write: replace");
});

it("applies each option toggle at once and shows the first label then +N", async () => {
  await render(Default);
  await userEvent.click(addButton());
  await userEvent.click(page.getByRole("option", { name: "Role" }));
  const list = page.getByRole("listbox", { name: "Role" });
  await userEvent.click(list.getByRole("option", { name: "Engineer" }));
  await expect.element(chip("Role")).toHaveTextContent("Engineer");
  await expect.poll(url).toBe(`?tab=people&filters={"role":["engineer"]}`);
  await userEvent.click(list.getByRole("option", { name: "Admin" }));
  await expect.element(chip("Role")).toHaveTextContent("Admin +1");
  await expect.poll(url).toBe(`?tab=people&filters={"role":["admin","engineer"]}`);
  // Still open: a multi-select never closes on a pick.
  await expect.element(list).toBeVisible();
});

/** The open editor popover's left edge. */
const editorLeft = () =>
  document.querySelector('[data-slot="popover-content"]')?.getBoundingClientRect().left;
const left = (button: ReturnType<typeof chip>) =>
  Math.round(button.element().getBoundingClientRect().left);

it("moves the add menu's editor to the field's chip while the field is set", async () => {
  await render(Default);
  await userEvent.click(addButton());
  await userEvent.click(page.getByRole("option", { name: "Role" }));
  const list = page.getByRole("listbox", { name: "Role" });
  await userEvent.click(list.getByRole("option", { name: "Engineer" }));
  await expect.element(chip("Role")).toHaveTextContent("Engineer");
  await expect.poll(() => Math.round(editorLeft() ?? -1)).toBe(left(chip("Role")));
  // Unpicking the only value removes the chip; the editor stays open, back at the add button.
  await userEvent.click(list.getByRole("option", { name: "Engineer" }));
  await expect.element(chip("Role")).not.toBeInTheDocument();
  await expect.poll(() => Math.round(editorLeft() ?? -1)).toBe(left(addButton()));
  await expect.element(list).toBeVisible();
  // The next time, the menu opens at the button again with its field list.
  await userEvent.click(list.getByRole("option", { name: "Engineer" }));
  await expect.element(chip("Role")).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(list).not.toBeInTheDocument();
  await userEvent.click(addButton());
  await expect.element(fieldList()).toBeVisible();
  await expect.poll(() => Math.round(editorLeft() ?? -1)).toBe(left(addButton()));
});

it("adds no padding around an editor, which brings its own", async () => {
  await render(FromLink);
  for (const open of [chip("Status"), addButton()]) {
    await userEvent.click(open);
    const popup = document.querySelector('[data-slot="popover-content"]');
    expect(popup && getComputedStyle(popup).padding).toBe("0px");
    await userEvent.keyboard("{Escape}");
    await expect.poll(editorLeft).toBeUndefined();
  }
});

it("draws the line above the clear row across the whole editor", async () => {
  await render(FromLink);
  await userEvent.click(chip("Role"));
  await expect.element(page.getByRole("option", { name: "Clear filter" })).toBeVisible();
  const edges = (slot: string) => {
    const box = document.querySelector(`[data-slot="${slot}"]`)?.getBoundingClientRect();
    return [Math.round(box?.left ?? -1), Math.round(box?.right ?? -1)];
  };
  // The list clips what's past its edges, so it spans the popover too.
  await expect.poll(() => edges("command-list")).toEqual(edges("popover-content"));
  expect(edges("command-separator")).toEqual(edges("popover-content"));
});

it("has no clear row in a text field's editor: its chip's × clears it", async () => {
  await render(FromLink);
  await userEvent.click(chip("Name"));
  await expect.element(page.getByRole("combobox", { name: "Name" })).toHaveFocus();
  expect(page.getByRole("option", { name: "Clear filter" }).query()).toBeNull();
  await userEvent.keyboard("{Escape}");
  await userEvent.click(remove("Name"));
  await expect.element(chip("Name")).not.toBeInTheDocument();
  await expect.poll(url).toBe(`?filters={"role":["admin"]}`);
});

it("removes the last removable chip with Backspace in the empty search", async () => {
  await render(FromLink);
  await expect.element(chip("Name")).toHaveTextContent("ada");
  await expect.element(chip("Role")).toHaveTextContent("Admin");
  await userEvent.keyboard("f");
  await expect.element(fieldList()).toBeVisible();
  await userEvent.keyboard("{Backspace}");
  await expect.element(chip("Role")).not.toBeInTheDocument();
  await userEvent.keyboard("{Backspace}");
  await expect.element(chip("Name")).not.toBeInTheDocument();
  // The defaulted Status chip is never removed.
  await userEvent.keyboard("{Backspace}");
  await expect.element(chip("Status")).toBeVisible();
  await expect.poll(url).toBe("(empty)");
});

it("returns a defaulted field to its default, and Reset returns every field", async () => {
  await render(FromLink);
  await userEvent.click(chip("Status"));
  const list = page.getByRole("listbox", { name: "Status" });
  await userEvent.click(list.getByRole("option", { name: "Active" }));
  await userEvent.click(list.getByRole("option", { name: "Invited" }));
  await expect.element(chip("Status")).toHaveTextContent("Active +1");
  await userEvent.click(list.getByRole("option", { name: "Suspended" }));
  await expect.element(chip("Status")).toHaveTextContent("Active +2");
  await expect
    .poll(url)
    .toBe(`?filters={"name":"ada","status":["active","invited","suspended"],"role":["admin"]}`);
  await userEvent.keyboard("{Escape}");
  await userEvent.click(reset());
  await expect.poll(url).toBe("(empty)");
  await expect.element(chip("Name")).not.toBeInTheDocument();
  await expect.element(reset()).not.toBeInTheDocument();
});

it("disables the add button once every field is set", async () => {
  await render(Default);
  for (const [field, text] of [
    ["Name", "a"],
    ["Email", "a@b.c"],
  ] as const) {
    await userEvent.click(addButton());
    await userEvent.click(page.getByRole("option", { name: field }));
    await userEvent.keyboard(`${text}{Enter}`);
    await expect.element(chip(field)).toBeVisible();
  }
  await userEvent.click(addButton());
  await userEvent.click(page.getByRole("option", { name: "Role" }));
  await userEvent.click(page.getByRole("option", { name: "Sales" }));
  await userEvent.keyboard("{Escape}");
  await expect.element(addButton()).toBeDisabled();
});

it("shows the page's text in place of the English defaults", async () => {
  root?.render(createElement(Vietnamese));
  await expect.element(page.getByRole("group", { name: "Filter members" })).toBeVisible();
  await expect.element(page.getByRole("button", { name: /^Lọc/ })).toBeVisible();
  await userEvent.keyboard("f");
  await expect.element(page.getByRole("combobox", { name: "Thêm bộ lọc" })).toHaveFocus();
});
