import { InlineCopyText } from "@omnisuite/ui/components/inline-copy-text";
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import "../styles.css";

it("keeps the copy action visible without hover", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  const root = createRoot(host);
  try {
    root.render(createElement(InlineCopyText, { children: "org-iam-admin" }));
    await expect.element(page.getByRole("button", { name: "Copy" })).toHaveStyle({ opacity: "1" });
  } finally {
    root.unmount();
    host.remove();
  }
});
