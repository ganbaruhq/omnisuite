import { afterEach, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { mountAgendaExample } from "./agenda-example";
import "./styles.css";
import "./logged-failures";

let unmount: (() => void) | undefined;
let container: HTMLElement | undefined;
afterEach(() => {
  unmount?.();
  container?.remove();
});
const click = (name: string) => userEvent.click(page.getByRole("button", { name, exact: true }));
const pick = (name: string) => userEvent.click(page.getByRole("radio", { name, exact: true }));
const title = () => container?.querySelector("h2")?.textContent;

it("draws the agenda and navigates each period with Today", async () => {
  await page.viewport(1100, 800);
  container = document.body.appendChild(document.createElement("div"));
  unmount = mountAgendaExample(container);
  await expect.poll(title).toBe("October 2026");
  expect(container.querySelector('[data-event-id="conference"]')).toBeTruthy();
  expect(container.querySelector('[aria-current="date"]')?.textContent).toContain(
    "28 October 2026",
  );
  expect(container.querySelector('[data-event-id="on-call"]')?.textContent).toContain("from 22:00");
  await click("Next");
  await expect.poll(title).toBe("November 2026");
  await click("Previous");
  await expect.poll(title).toBe("October 2026");
  await click("Next");
  await click("Today");
  await expect.poll(title).toBe("October 2026");

  await pick("Week");
  await expect.poll(title).toBe("26 Oct – 1 Nov 2026");
  expect(container.querySelector("[data-agenda-root]")?.getAttribute("data-agenda-view")).toBe(
    "week",
  );
  expect(container.querySelector('[data-event-id="kickoff"]')).toBeNull();
  await click("Next");
  await expect.poll(title).toBe("2 Nov – 8 Nov 2026");
  await click("Today");
  await expect.poll(title).toBe("26 Oct – 1 Nov 2026");

  await pick("Year");
  await expect.poll(title).toBe("2026");
  expect(container.querySelectorAll("[data-agenda-month]").length).toBeGreaterThan(4);
  expect(container.querySelector('[data-event-id="summit"]')).toBeTruthy();
  const scroller = container.querySelector<HTMLElement>("[data-agenda-scroll]")!;
  expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight);
  await click("Next");
  await expect.poll(title).toBe("2027");
  await expect.element(page.getByRole("status")).toHaveTextContent("No events in this period.");
  await click("Today");
  await expect.poll(title).toBe("2026");
  await pick("Month");
  await expect.poll(title).toBe("October 2026");

  await page.viewport(360, 740);
  expect(container.scrollWidth).toBeLessThanOrEqual(360);
});

it("goes on into the periods before and after when Infinite scroll is on", async () => {
  await page.viewport(1100, 800);
  container = document.body.appendChild(document.createElement("div"));
  unmount = mountAgendaExample(container);
  await expect.poll(title).toBe("October 2026");
  const shown = (id: string) => container!.querySelector(`[data-event-id="${id}"]`);
  const scroller = container.querySelector<HTMLElement>("[data-agenda-scroll]")!;
  const toEnd = () => (scroller.scrollTop = scroller.scrollHeight);
  await pick("Week");
  await expect.poll(title).toBe("26 Oct – 1 Nov 2026");

  // Off, the end of the week is the end of the list.
  toEnd();
  expect(shown("offsite")).toBeNull();
  expect(shown("kickoff")).toBeNull();
  expect(container.querySelector("[data-agenda-edge]")).toBeNull();
  scroller.scrollTop = 0;

  const toggle = page.getByRole("switch", { name: "Infinite scroll" });
  await userEvent.click(toggle);
  await expect.element(toggle).toBeChecked();
  // The weeks before are drawn above, and the week the viewer was on stays where it was.
  await expect.poll(() => shown("kickoff")).not.toBeNull();
  await expect.poll(() => scroller.scrollTop).toBeGreaterThan(0);
  const conference = () =>
    shown("conference")!.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
  expect(conference()).toBeGreaterThanOrEqual(0);
  expect(conference()).toBeLessThan(80);
  expect(title()).toBe("26 Oct – 1 Nov 2026");

  // The offsite is in the week after: it is drawn before the viewer reaches the end.
  scroller.scrollTop = Math.max(0, scroller.scrollHeight - scroller.clientHeight - 100);
  await expect.poll(() => shown("offsite")).not.toBeNull();
  expect(scroller.scrollTop + scroller.clientHeight).toBeLessThan(scroller.scrollHeight);

  // It stops looking once no event is later, and the title names the period at the top.
  const edge = (side: string) => container!.querySelector(`[data-agenda-edge="${side}"]`);
  for (let reached = 0; reached < 80 && edge("end"); reached++) {
    toEnd();
    await new Promise(requestAnimationFrame);
  }
  expect(edge("end")).toBeNull();
  await expect.poll(title).not.toBe("26 Oct – 1 Nov 2026");

  // The same towards the start.
  for (let reached = 0; reached < 80 && edge("start"); reached++) {
    scroller.scrollTop = 0;
    await new Promise(requestAnimationFrame);
  }
  expect(edge("start")).toBeNull();

  // Switching it off goes back to one period: the one at the top.
  const viewed = title();
  await userEvent.click(toggle);
  await expect.poll(() => container!.querySelector("[data-agenda-edge]")).toBeNull();
  expect(title()).toBe(viewed);
});
