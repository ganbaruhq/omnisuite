import { expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { mountBoard } from "./mount";
import { everyBedProps, frontDeskProps } from "./props";
import "./logged-failures";
// The board scrolls inside its own height, which the stylesheet gives it.
import "./styles.css";

const mounted = async () => {
  const container = document.body.appendChild(document.createElement("div"));
  const unmount = mountBoard(container, everyBedProps(300));
  const viewport = () => container.querySelector<HTMLElement>("[data-timeline-viewport]")!;
  await expect.poll(() => container.querySelectorAll("[data-timeline-event]").length).not.toBe(0);
  const rows = () =>
    [...container.querySelectorAll("[data-timeline-row]")].map((row) =>
      row.getAttribute("aria-label"),
    );
  const slots = () => container.querySelectorAll("[data-timeline-slot]").length;
  return {
    viewport,
    rows,
    slots,
    close: () => {
      unmount();
      container.remove();
    },
  };
};

it("draws only the rows near what the viewer sees, wherever the viewer scrolls", async () => {
  const board = await mounted();
  try {
    expect(board.rows()[0]).toBe("Bed 1");
    expect(board.rows().length).toBeLessThan(60);
    // The rows that are not drawn still take their height.
    expect(board.viewport().scrollHeight).toBeGreaterThan(300 * 30);

    board.viewport().scrollTop = board.viewport().scrollHeight;
    await expect.poll(() => board.rows().at(-1)).toBe("Bed 300");
    expect(board.rows()).not.toContain("Bed 1");
    expect(board.rows().length).toBeLessThan(60);
  } finally {
    board.close();
  }
});

it("adds the window beyond an end of the range when the viewer scrolls to it", async () => {
  const board = await mounted();
  try {
    // The board opens at its start, so the window before is added, and what was shown stays put.
    await expect.poll(() => board.viewport().scrollLeft).toBeGreaterThan(160);
    const before = board.slots();
    const shownAt = board.viewport().scrollLeft;

    board.viewport().scrollLeft = board.viewport().scrollWidth;
    await expect.poll(() => board.slots()).toBe(before + 7);
    // Growing at the end moves nothing the viewer sees.
    expect(board.viewport().scrollLeft).toBeGreaterThan(shownAt);

    const left = board.viewport().scrollLeft;
    board.viewport().scrollLeft = 0;
    await expect.poll(() => board.slots()).toBe(before + 14);
    // Growing at the start scrolls by the window added, so the same days stay in view.
    await expect.poll(() => board.viewport().scrollLeft).toBeGreaterThan(160);
    expect(board.viewport().scrollLeft).toBeLessThan(left);
  } finally {
    board.close();
  }
});

it("hides what a failed window says where it scrolls under the sticky room column", async () => {
  await page.viewport(700, 800);
  const container = document.body.appendChild(document.createElement("div"));
  const unmount = mountBoard(container, { ...frontDeskProps(), endless: true });
  const viewport = () => container.querySelector<HTMLElement>("[data-timeline-viewport]")!;
  const failure = () =>
    container.querySelector<HTMLElement>('[role="status"][data-status="failed"]');
  try {
    await expect.poll(() => container.querySelectorAll("[data-timeline-event]").length).not.toBe(0);
    // The window after the first one fails: scroll to it.
    viewport().scrollLeft = viewport().scrollWidth;
    await expect.poll(failure).not.toBeNull();
    const column = container.querySelector<HTMLElement>("[data-timeline-row] > :first-child")!;
    expect(getComputedStyle(column).position).toBe("sticky");
    // Nothing shows through the column: it is opaque, with no blur of what is under it.
    expect(getComputedStyle(column).backgroundColor).not.toMatch(/\/|rgba\(.*,\s*0?\.\d+\)/);
    expect(getComputedStyle(column).backdropFilter).toBe("none");
    // Nor between two of its cells: each covers the line under its row.
    expect(getComputedStyle(column).boxShadow).toMatch(/0px 1px 0px 0px$/);
    // The words scroll with their window, as the events do.
    expect(getComputedStyle(failure()!).position).not.toBe("sticky");
  } finally {
    unmount();
    container.remove();
  }
});
