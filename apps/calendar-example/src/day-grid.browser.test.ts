import { expect, it } from "vite-plus/test";
import { mountDayGridExample } from "./day-grid-example";
import "./styles.css";
import "./logged-failures";

it("renders the month, navigates, and switches between week grid and list", async () => {
  const container = document.body.appendChild(document.createElement("div"));
  const unmount = mountDayGridExample(container);
  const title = () => container.querySelector("h2")?.textContent;
  const button = (label: string) => {
    const match = Array.from(container.querySelectorAll("button")).find(
      (element) =>
        element.getAttribute("aria-label") === label || element.textContent?.trim() === label,
    );
    if (!match) throw new Error(`Missing button: ${label}`);
    match.click();
  };
  try {
    await expect.poll(title).toBe("October 2026");
    expect(container.textContent).toContain("Product conference");
    expect(container.querySelectorAll('[role="gridcell"]')).toHaveLength(35);
    expect(container.querySelector('[aria-current="date"]')?.getAttribute("data-date")).toBe(
      "2026-10-28",
    );
    button("Next");
    await expect.poll(title).toBe("November 2026");
    expect(container.textContent).toContain("+3 more");
    button("Previous");
    await expect.poll(title).toBe("October 2026");
    button("Previous");
    await expect.poll(title).toBe("September 2026");
    button("Today");
    await expect.poll(title).toBe("October 2026");
    button("Week");
    await expect.poll(title).toBe("26 Oct 2026 – 1 Nov 2026");
    expect(container.querySelectorAll('[role="gridcell"]')).toHaveLength(7);
    expect(container.textContent).toContain("On-call handover");
    button("Next");
    await expect.poll(title).toBe("2 Nov 2026 – 8 Nov 2026");
    button("Today");
    await expect.poll(title).toBe("26 Oct 2026 – 1 Nov 2026");
    button("List");
    await expect.poll(() => container.querySelector("[data-day-grid-list]") !== null).toBe(true);
    expect(container.querySelector('[role="grid"]')).toBeNull();
    expect(container.textContent).toContain("Monday");
    expect(container.textContent).toContain("all-day");
    expect(container.textContent).toContain("09:00");
    button("Next");
    await expect.poll(title).toBe("2 Nov 2026 – 8 Nov 2026");
    button("Next");
    await expect.poll(title).toBe("9 Nov 2026 – 15 Nov 2026");
    button("Next");
    await expect.poll(() => container.textContent).toContain("No events this week.");
    button("Month");
    await expect
      .poll(() => container.querySelector('[data-day-grid-view="month"]') !== null)
      .toBe(true);
  } finally {
    unmount();
    await expect.poll(() => container.childElementCount).toBe(0);
    container.remove();
  }
});
