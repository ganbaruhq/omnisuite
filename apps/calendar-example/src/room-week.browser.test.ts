import { afterEach, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { mountRoomWeekExample } from "./room-week-example";
import "./styles.css";
import "./logged-failures";

let unmount: (() => void) | undefined;
let container: HTMLElement | undefined;
afterEach(() => {
  unmount?.();
  container?.remove();
});
const click = (name: string) => userEvent.click(page.getByRole("button", { name, exact: true }));
const days = () =>
  [...container!.querySelectorAll<HTMLElement>("[data-timeline-slot]")].map((day) =>
    day.textContent?.trim(),
  );
const events = (id: string) =>
  container!.querySelectorAll<HTMLElement>(`[data-week-event][data-event-id="${id}"]`);

it("draws a week of rooms that fills the width, each stay once over its days", async () => {
  await page.viewport(1100, 800);
  container = document.body.appendChild(document.createElement("div"));
  unmount = mountRoomWeekExample(container);
  await expect.poll(() => events("emma").length).toBe(1);

  expect(days()).toEqual(["Mon26", "Tue27", "Wed28", "Thu29", "Fri30", "Sat31", "Sun1"]);
  expect(container.querySelector('[aria-current="date"]')?.textContent).toContain("28");
  // Nothing to scroll sideways, and every day of a row lies under its day of the axis.
  const viewport = container.querySelector<HTMLElement>("[data-timeline-viewport]")!;
  expect(viewport.scrollWidth).toBe(viewport.clientWidth);
  const slots = [...container.querySelectorAll("[data-timeline-slot]")];
  for (const row of container.querySelectorAll("[data-week-days]")) {
    const drawn = [...row.querySelectorAll("[data-week-day]")];
    expect(drawn).toHaveLength(7);
    drawn.forEach((day, index) => {
      const box = day.getBoundingClientRect();
      const slot = slots[index]!.getBoundingClientRect();
      expect(Math.abs(box.left - slot.left)).toBeLessThan(1);
      expect(Math.abs(box.width - slot.width)).toBeLessThan(1);
    });
  }
  // One bar from the edge of its first day to the edge of its last, with one title.
  const emma = events("emma")[0]!;
  const span = Number(emma.dataset.days);
  expect(span).toBeGreaterThan(1);
  const day = slots[0]!.getBoundingClientRect().width;
  const ends = (emma.dataset.startsBefore === undefined ? 4 : 0) + 4;
  expect(Math.abs(emma.getBoundingClientRect().width - (span * day - ends))).toBeLessThan(2);
  expect(emma.textContent).toBe("Emma Laurent");

  await click("Next");
  await expect.poll(() => days()[0]).toBe("Mon2");
  await click("Today");
  await expect.poll(() => days()[0]).toBe("Mon26");
});
