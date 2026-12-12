import { describe, expect, it } from "vite-plus/test";
import { defineTable } from "../../config.ts";
import { createMessageResolver } from "../../message.ts";
import { initialState } from "../../state.ts";
import { setFilter } from "../../transitions/filters.ts";
import { parseTableSearch, toTableSearch } from "../../url/search.ts";
import { KINDS } from "../registry.ts";
import { isAtDefault, sanitizeValue } from "../sanitize.ts";

const table = defineTable({
  columns: [],
  filters: [
    {
      kind: "dateRange",
      name: "time",
      label: "Time",
      presets: [
        { id: "24h", label: "Last 24 hours", hours: 24 },
        { id: "7d", label: "Last 7 days", hours: 168 },
        { id: "30d", label: "Last 30 days", hours: 720 },
      ],
      default: "30d",
      max: "today",
    },
  ],
});
const [time] = table.filters;

describe("sanitizeValue: dateRange", () => {
  it("takes a known preset, bare as the URL holds it or as {preset}", () => {
    expect(sanitizeValue(time, "7d")).toEqual({ preset: "7d" });
    expect(sanitizeValue(time, { preset: "24h" })).toEqual({ preset: "24h" });
  });

  it("takes a range of real days, from <= to, a single day included", () => {
    expect(sanitizeValue(time, { from: "2026-12-01", to: "2026-12-05" })).toEqual({
      from: "2026-12-01",
      to: "2026-12-05",
    });
    expect(sanitizeValue(time, { from: "2024-02-29", to: "2024-02-29" })).toEqual({
      from: "2024-02-29",
      to: "2024-02-29",
    });
  });

  it("keeps a future range from a link: max limits the picker only", () => {
    expect(sanitizeValue(time, { from: "2099-01-01", to: "2099-01-02" })).toEqual({
      from: "2099-01-01",
      to: "2099-01-02",
    });
  });

  it("falls back to the default for anything bad or reversed", () => {
    for (const raw of [
      undefined,
      null,
      "1y",
      { preset: "1y" },
      { from: "2026-12-05", to: "2026-12-01" },
      { from: "2026-02-31", to: "2026-03-01" },
      { from: "2026-2-1", to: "2026-03-01" },
      { from: "2026-12-01" },
      { from: "2026-12-01T00:00:00Z", to: "2026-12-02T00:00:00Z" },
      ["7d"],
      42,
    ]) {
      expect(sanitizeValue(time, raw)).toEqual({ preset: "30d" });
    }
  });
});

describe("dateRange in the URL", () => {
  it("leaves the default out", () => {
    expect(toTableSearch(table, initialState(table))).toEqual({});
    expect(isAtDefault(time, { preset: "30d" })).toBe(true);
  });

  it("writes a preset as its id and a range as days, never instants", () => {
    const preset = setFilter(table, initialState(table), "time", { preset: "7d" }).state;
    expect(toTableSearch(table, preset)).toEqual({ filters: { time: "7d" } });
    const range = setFilter(table, initialState(table), "time", {
      from: "2026-12-01",
      to: "2026-12-05",
    }).state;
    expect(toTableSearch(table, range)).toEqual({
      filters: { time: { from: "2026-12-01", to: "2026-12-05" } },
    });
  });

  it("reads both back, and a bad value as the default", () => {
    expect(parseTableSearch(table, { filters: { time: "7d" } }).filters).toEqual({
      time: { preset: "7d" },
    });
    expect(
      parseTableSearch(table, { filters: '{"time":{"from":"2026-12-01","to":"2026-12-05"}}' })
        .filters,
    ).toEqual({ time: { from: "2026-12-01", to: "2026-12-05" } });
    expect(parseTableSearch(table, { filters: { time: { from: "x" } } }).filters).toEqual({
      time: { preset: "30d" },
    });
  });
});

describe("dateRange chip label", () => {
  const label = (value: unknown, locale = "en") =>
    KINDS.dateRange.label(time, value as never, {
      ...createMessageResolver({ translator: { locale, t: () => undefined } }),
      source: () => undefined,
      recall: () => undefined,
    });

  it("shows the preset's label", () => {
    expect(label({ preset: "7d" })).toBe("Last 7 days");
  });

  it("formats a range's days in the translator's locale", () => {
    // ICU puts thin spaces around the dash.
    expect(label({ from: "2026-12-01", to: "2026-12-05" })).toMatch(/^Dec 1\s–\s5, 2026$/);
    expect(label({ from: "2026-12-01", to: "2026-12-05" }, "vi")).toMatch(/^1.*5.*12.*2026$/);
    expect(label({ from: "2026-12-01", to: "2026-12-01" })).toBe("Dec 1, 2026");
  });
});

describe("dateRange without a default or presets", () => {
  const open = defineTable({
    columns: [],
    filters: [{ kind: "dateRange", name: "day", label: "Day" }],
  });
  const [day] = open.filters;

  it("starts unset and drops a bad value instead of falling back", () => {
    expect(initialState(open).filters).toEqual({});
    expect(sanitizeValue(day, "7d")).toBeUndefined();
    expect(sanitizeValue(day, { from: "2026-12-05", to: "2026-12-01" })).toBeUndefined();
  });

  it("keeps a future range and round-trips it", () => {
    const state = parseTableSearch(open, {
      filters: { day: { from: "2030-01-01", to: "2030-01-31" } },
    });
    expect(state.filters).toEqual({ day: { from: "2030-01-01", to: "2030-01-31" } });
    expect(toTableSearch(open, state)).toEqual({
      filters: { day: { from: "2030-01-01", to: "2030-01-31" } },
    });
    expect(toTableSearch(open, setFilter(open, state, "day", undefined).state)).toEqual({});
  });
});
