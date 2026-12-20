import { composeStories } from "@storybook/react-vite";
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import * as stories from "./inline-copy-text.stories";
import "../styles.css";

const { Default, Formatted } = composeStories(stories);

it("reveals the copy button on hover and keyboard focus and copies the full value", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  const root = createRoot(host);
  const write = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
  try {
    root.render(createElement(Formatted));
    const button = page.getByRole("button", { name: "Copy permission code" });
    await expect.element(button).toHaveStyle({ opacity: "0" });
    await page.getByText("room_read…").hover();
    await expect.element(button).toHaveStyle({ opacity: "1" });
    await button.click();
    expect(write).toHaveBeenCalledWith("room_read_all");
    root.render(createElement(Default));
    const plain = page.getByRole("button", { name: "Copy", exact: true });
    await expect.element(plain).toBeInTheDocument();
    await userEvent.tab();
    await expect.element(plain).toHaveFocus();
    await expect.element(plain).toHaveStyle({ opacity: "1" });
    await userEvent.keyboard("{Enter}");
    expect(write).toHaveBeenLastCalledWith("org-iam-admin");
  } finally {
    write.mockRestore();
    root.unmount();
    host.remove();
  }
});
