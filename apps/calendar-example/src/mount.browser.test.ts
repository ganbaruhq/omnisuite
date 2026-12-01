import { expect, it } from "vite-plus/test";
import { flatTimeline } from "@omnisuite/calendar-sample-data/sample-timeline";
import { createWindowQueries } from "@omnisuite/calendar-sample-data/window-queries";
import type { SampleEvent } from "./front-desk";
import { mountBoard } from "./mount";
import "./logged-failures";

it("disposes pending observations and DOM when the board is unmounted", async () => {
  const signals: AbortSignal[] = [];
  const queries = createWindowQueries((_window, signal) => {
    signals.push(signal);
    return new Promise<readonly SampleEvent[]>(() => {});
  });
  const container = document.body.appendChild(document.createElement("div"));
  const unmount = mountBoard(container, { input: flatTimeline, queries });
  try {
    await expect.poll(() => container.querySelectorAll("[data-timeline-root]").length).toBe(1);
    await expect.poll(() => signals.some((signal) => !signal.aborted)).toBe(true);
  } finally {
    unmount();
  }
  await expect.poll(() => signals.every((signal) => signal.aborted)).toBe(true);
  await expect.poll(() => container.childElementCount).toBe(0);
  container.remove();
});
