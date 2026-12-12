import { describe, expect, it } from "vite-plus/test";
import { defineTable } from "./config.ts";
import { resolveDateRange } from "./date-range.ts";
import { matchers } from "./match.ts";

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
const now = new Date("2026-12-11T08:30:00.000Z");

describe("resolveDateRange: presets", () => {
  it("counts the preset's hours back from now, with no upper bound", () => {
    expect(resolveDateRange({ preset: "7d" }, time, now, "Asia/Ho_Chi_Minh")).toEqual({
      from: new Date("2026-12-04T08:30:00.000Z"),
    });
    expect(resolveDateRange({ preset: "24h" }, time, now, "UTC")).toEqual({
      from: new Date("2026-12-10T08:30:00.000Z"),
    });
  });

  it("keeps rolling: the same preset later starts later", () => {
    const later = new Date("2026-12-12T00:00:00.000Z");
    expect(resolveDateRange({ preset: "24h" }, time, later, "UTC").from).toEqual(
      new Date("2026-12-11T00:00:00.000Z"),
    );
  });
});

describe("resolveDateRange: custom ranges", () => {
  it("runs from the viewer's local start of `from` to the end of `to`", () => {
    expect(
      resolveDateRange({ from: "2026-12-01", to: "2026-12-05" }, time, now, "Asia/Ho_Chi_Minh"),
    ).toEqual({
      from: new Date("2026-11-30T17:00:00.000Z"),
      to: new Date("2026-12-05T16:59:59.999Z"),
    });
    expect(
      resolveDateRange({ from: "2026-12-01", to: "2026-12-05" }, time, now, "America/New_York"),
    ).toEqual({
      from: new Date("2026-12-01T05:00:00.000Z"),
      to: new Date("2026-12-06T04:59:59.999Z"),
    });
  });

  it("keeps whole days across a DST change: 23 hours in spring, 25 in autumn", () => {
    expect(
      resolveDateRange({ from: "2026-03-08", to: "2026-03-08" }, time, now, "America/New_York"),
    ).toEqual({
      from: new Date("2026-03-08T05:00:00.000Z"),
      to: new Date("2026-03-09T03:59:59.999Z"),
    });
    expect(
      resolveDateRange({ from: "2026-11-01", to: "2026-11-01" }, time, now, "America/New_York"),
    ).toEqual({
      from: new Date("2026-11-01T04:00:00.000Z"),
      to: new Date("2026-11-02T04:59:59.999Z"),
    });
  });

  it("starts a day whose midnight is skipped at its first instant", () => {
    // Chile moves 00:00 to 01:00 on 2026-09-06.
    expect(
      resolveDateRange({ from: "2026-09-06", to: "2026-09-06" }, time, now, "America/Santiago"),
    ).toEqual({
      from: new Date("2026-09-06T04:00:00.000Z"),
      to: new Date("2026-09-07T02:59:59.999Z"),
    });
  });

  it("plugs into the between matcher, both days whole", () => {
    const range = resolveDateRange({ from: "2026-12-01", to: "2026-12-05" }, time, now, "UTC");
    expect(matchers.between("2026-12-01T00:00:00.000Z", range)).toBe(true);
    expect(matchers.between("2026-12-05T23:59:59.999Z", range)).toBe(true);
    expect(matchers.between("2026-11-30T23:59:59.999Z", range)).toBe(false);
    expect(matchers.between("2026-12-06T00:00:00.000Z", range)).toBe(false);
  });

  it("falls back to the field's default for a value it can't use", () => {
    expect(resolveDateRange({ preset: "1y" }, time, now, "UTC")).toEqual({
      from: new Date("2026-11-11T08:30:00.000Z"),
    });
    expect(resolveDateRange({ from: "2026-12-05", to: "2026-12-01" }, time, now, "UTC")).toEqual({
      from: new Date("2026-11-11T08:30:00.000Z"),
    });
  });
});

describe("resolveDateRange: a field without a default", () => {
  const [day] = defineTable({
    columns: [],
    filters: [{ kind: "dateRange", name: "day", label: "Day" }],
  }).filters;

  it("resolves a custom range as days in the time zone", () => {
    expect(
      resolveDateRange({ from: "2030-01-01", to: "2030-01-02" }, day, now, "Asia/Ho_Chi_Minh"),
    ).toEqual({
      from: new Date("2029-12-31T17:00:00.000Z"),
      to: new Date("2030-01-02T16:59:59.999Z"),
    });
  });

  it("throws on a value it can't use, having nothing to fall back to", () => {
    expect(() => resolveDateRange({ preset: "7d" }, day, now, "UTC")).toThrow(/no default/);
  });
});
