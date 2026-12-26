import { describe, expect, it } from "vite-plus/test";
import {
  applyColumnWidths,
  applyColumnFits,
  applyColumnWraps,
  columnFitChoices,
  clampColumnWidth,
  columnSizingStorageKeys,
  columnWidthChoices,
  columnWidthLimits,
  columnWrapChoices,
  heldColumnWidths,
} from "./column-sizing.ts";
import type { ColumnDef } from "./columns.ts";

const columns: readonly ColumnDef<never>[] = [
  { id: "name", label: "Name" },
  { id: "notes", label: "Notes", width: 200, minWidth: 100, maxWidth: 300, wrap: true },
  { id: "actions", label: "Actions", width: 80, resizable: false },
];

describe("column width limits", () => {
  it("falls back to 64 and 1000 pixels", () => {
    expect(columnWidthLimits({})).toEqual({ min: 64, max: 1000 });
    expect(columnWidthLimits({ minWidth: 1200 })).toEqual({ min: 1200, max: 1200 });
    expect(columnWidthLimits({ maxWidth: 40 })).toEqual({ min: 40, max: 40 });
  });

  it("lets minWidth win over a smaller maxWidth", () => {
    expect(columnWidthLimits({ minWidth: 200, maxWidth: 100 })).toEqual({ min: 200, max: 200 });
  });

  it("rounds a width and keeps it within the limits", () => {
    expect(clampColumnWidth(columns[1]!, 150.4)).toBe(150);
    expect(clampColumnWidth(columns[1]!, 20)).toBe(100);
    expect(clampColumnWidth(columns[1]!, 900)).toBe(300);
  });
});

describe("applyColumnWidths", () => {
  it("gives only the declared widths without choices", () => {
    expect(applyColumnWidths(columns, {})).toEqual({ notes: 200, actions: 80 });
  });

  it("applies the viewer's widths within each column's limits", () => {
    expect(applyColumnWidths(columns, { name: 120, notes: 5000 })).toEqual({
      name: 120,
      notes: 300,
      actions: 80,
    });
  });

  it("ignores removed columns, columns that can't be resized and invalid values", () => {
    expect(applyColumnWidths(columns, { removed: 100, actions: 300 })).toEqual({
      notes: 200,
      actions: 80,
    });
    for (const junk of ["120", null, true, 0, -5, NaN, Infinity, {}]) {
      expect(applyColumnWidths(columns, { name: junk, notes: junk })).toEqual({
        notes: 200,
        actions: 80,
      });
    }
  });

  it("doesn't take an inherited property for a choice", () => {
    expect(applyColumnWraps([{ id: "constructor" }], {})).toEqual({ constructor: false });
    expect(applyColumnWidths([{ id: "constructor" }], {})).toEqual({});
  });
});

it("holds any drawn width of a known column, whatever its limits", () => {
  const held = { name: 40.5, notes: 900, actions: 44, removed: 90 };
  expect(heldColumnWidths(columns, held)).toEqual({ name: 40.5, notes: 900, actions: 44 });
  expect(heldColumnWidths(columns, { name: "120", notes: 0, actions: NaN })).toEqual({});
});

it("saves only the widths that differ from the declared ones", () => {
  expect(columnWidthChoices(columns, { name: 120, notes: 200, actions: 80, removed: 90 })).toEqual({
    name: 120,
  });
});

describe("column wrapping", () => {
  it("applies valid choices over the declared wrapping", () => {
    expect(applyColumnWraps(columns, {})).toEqual({ name: false, notes: true, actions: false });
    expect(applyColumnWraps(columns, { name: true, notes: "no", removed: true })).toEqual({
      name: true,
      notes: true,
      actions: false,
    });
  });

  it("saves only the choices that differ from the declared wrapping", () => {
    expect(
      columnWrapChoices(columns, { name: true, notes: true, actions: false, removed: true }),
    ).toEqual({ name: true });
    expect(columnWrapChoices(columns, { notes: false })).toEqual({ notes: false });
  });
});

it("lets a column differ from the switch for all, and stores only those", () => {
  const columns = [{ id: "name" }, { id: "email" }];
  expect(applyColumnFits(columns, { email: false, name: "no" }, true)).toEqual({
    name: true,
    email: false,
  });
  expect(columnFitChoices(columns, { name: true, email: false, removed: false }, true)).toEqual({
    email: false,
  });
  expect(columnFitChoices(columns, { name: true }, false)).toEqual({ name: true });
});

it("stores a table's layout under its id", () => {
  expect(columnSizingStorageKeys("members")).toEqual({
    widths: "table-builder:members:widths",
    held: "table-builder:members:held",
    wraps: "table-builder:members:wraps",
    fit: "table-builder:members:fit",
    fits: "table-builder:members:fits",
    resizing: "table-builder:members:resizing",
  });
});
