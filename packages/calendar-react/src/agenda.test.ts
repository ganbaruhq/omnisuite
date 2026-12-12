import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import { Agenda, agendaRange, type AgendaProps } from "./index.ts";

const week = {
  view: "week",
  anchor: "2027-01-01",
  today: "2027-01-01",
  timeZone: "Asia/Ho_Chi_Minh",
} as const;
const event = { id: "1", title: "Class", start: "2026-12-31T17:00Z", end: "2026-12-31T18:00Z" };
const render = (options: Partial<AgendaProps> = {}) =>
  renderToStaticMarkup(createElement(Agenda, { ...week, events: [event], ...options }));

describe("Agenda", () => {
  it("shares its inclusive week with the caller across the new year", () => {
    expect(agendaRange(week)).toEqual({ from: "2026-12-28", to: "2027-01-03" });
    expect(agendaRange({ ...week, weekStart: 7 })).toEqual({
      from: "2026-12-27",
      to: "2027-01-02",
    });
    const html = render({ emptyDay: "Free", locale: "vi-VN", todayLabel: "Hôm nay" });
    expect(html.match(/data-agenda-day=/g)).toHaveLength(7);
    expect(html.match(/Free/g)).toHaveLength(6);
    expect(html).toContain('data-agenda-day="2027-01-01" aria-current="date"');
    expect(html).toContain("Hôm nay");
    expect(html.match(/data-slot="badge"/g)).toHaveLength(1);
    expect(html).toContain('data-slot="badge-dot"');
    expect(html).toMatch(
      /data-slot="badge"[^>]*data-color="success"[^>]*data-size="sm"[^>]*>.*Hôm nay<\/span>/,
    );
    expect(html).toContain("00:00 – 01:00");
  });

  it("orders entries, clips midnight ends and passes the original event to the renderer", () => {
    const html = render({
      events: [
        { ...event, id: "2", title: "Later", start: "2027-01-01T13:00Z", end: "2027-01-01T17:00Z" },
        event,
      ],
      renderEvent: (item) => (item === event ? "First" : item.title),
    });
    expect(html.match(/data-agenda-day=/g)).toHaveLength(1);
    expect(html).toMatch(/First.*Later/);
  });

  it("distinguishes empty periods from invalid timestamps", () => {
    expect(render({ empty: "Free", events: [] })).toBe("Free");
    expect(render({ events: [{ ...event, start: "invalid" }] })).toContain('role="alert"');
  });
});
