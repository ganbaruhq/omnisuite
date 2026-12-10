import { describe, expect, it } from "vite-plus/test";
import { matchers } from "./match.ts";

describe("matchers.like", () => {
  it("finds the text anywhere in the cell, ignoring case", () => {
    expect(matchers.like("Ada Lovelace", "LOVE")).toBe(true);
    expect(matchers.like("Ada Lovelace", "grace")).toBe(false);
  });

  it("reads a number as its digits", () => {
    expect(matchers.like(2024, "02")).toBe(true);
  });

  it("matches every row while the field is unset, and no empty cell once it is set", () => {
    expect(matchers.like(null, undefined)).toBe(true);
    expect(matchers.like(null, "ada")).toBe(false);
    expect(matchers.like({ name: "ada" }, "ada")).toBe(false);
  });
});

describe("matchers.eq", () => {
  it("matches the whole value, case included", () => {
    expect(matchers.eq("tx-12", "tx-12")).toBe(true);
    expect(matchers.eq("tx-123", "tx-12")).toBe(false);
    expect(matchers.eq("TX-12", "tx-12")).toBe(false);
  });

  it("compares a number cell with the typed digits", () => {
    expect(matchers.eq(42, "42")).toBe(true);
  });

  it("matches every row while the field is unset", () => {
    expect(matchers.eq(undefined, undefined)).toBe(true);
    expect(matchers.eq(undefined, "42")).toBe(false);
  });
});

describe("matchers.in", () => {
  it("matches a cell that is one of the picked values", () => {
    expect(matchers.in("active", ["active", "invited"])).toBe(true);
    expect(matchers.in("suspended", ["active", "invited"])).toBe(false);
  });

  it("matches a list cell that holds any of them", () => {
    expect(matchers.in(["sales", "admin"], ["admin"])).toBe(true);
    expect(matchers.in(["sales"], ["admin"])).toBe(false);
  });

  it("matches every row while nothing is picked", () => {
    expect(matchers.in("suspended", undefined)).toBe(true);
    expect(matchers.in("suspended", [])).toBe(true);
  });
});

describe("matchers.between", () => {
  const range = {
    from: new Date("2025-01-01T00:00:00.000Z"),
    to: new Date("2025-01-31T23:59:59.999Z"),
  };

  it("matches an instant inside the range, both ends included", () => {
    expect(matchers.between(new Date("2025-01-15T12:00:00Z"), range)).toBe(true);
    expect(matchers.between(range.from, range)).toBe(true);
    expect(matchers.between(range.to, range)).toBe(true);
    expect(matchers.between(new Date("2024-12-31T23:59:59.999Z"), range)).toBe(false);
    expect(matchers.between(new Date("2025-02-01T00:00:00.000Z"), range)).toBe(false);
  });

  it("reads an ISO string or epoch milliseconds", () => {
    expect(matchers.between("2025-01-15T12:00:00Z", range)).toBe(true);
    expect(matchers.between(Date.parse("2025-03-01T00:00:00Z"), range)).toBe(false);
  });

  it("has no upper bound when the range has no `to`, as a preset resolves", () => {
    const preset = { from: range.from };
    expect(matchers.between(new Date("2030-01-01T00:00:00Z"), preset)).toBe(true);
    expect(matchers.between(new Date("2024-12-31T00:00:00Z"), preset)).toBe(false);
  });

  it("matches every row while the field is unset, and no unreadable cell once it is set", () => {
    expect(matchers.between(null, undefined)).toBe(true);
    expect(matchers.between(null, range)).toBe(false);
    expect(matchers.between("not a date", range)).toBe(false);
  });
});
