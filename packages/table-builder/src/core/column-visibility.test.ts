import { describe, expect, it } from "vite-plus/test";
import { applyColumnChoices, columnChoices, columnsStorageKey } from "./column-visibility.ts";
import type { ColumnDef } from "./columns.ts";

const columns: readonly ColumnDef<never>[] = [
  { id: "name", label: "Name", hideable: false },
  { id: "email", label: "Email" },
  { id: "seats", label: "Seats", defaultHidden: true },
];

describe("columnChoices", () => {
  it("keeps only the columns that differ from their declared default", () => {
    expect(columnChoices(columns, { name: true, email: true, seats: false })).toEqual({});
    expect(columnChoices(columns, { name: true, email: false, seats: true })).toEqual({
      email: false,
      seats: true,
    });
  });

  it("treats a column missing from the visibility as at its default", () => {
    expect(columnChoices(columns, { email: false })).toEqual({ email: false });
  });

  it("never records a column the viewer can't hide", () => {
    expect(columnChoices(columns, { name: false })).toEqual({});
  });
});

describe("applyColumnChoices", () => {
  it("shows every column at its declared default without choices", () => {
    expect(applyColumnChoices(columns, {})).toEqual({ name: true, email: true, seats: false });
  });

  it("applies the viewer's choices over the defaults", () => {
    expect(applyColumnChoices(columns, { email: false, seats: true })).toEqual({
      name: true,
      email: false,
      seats: true,
    });
  });

  it("shows a column added since the choices were saved at its default", () => {
    const added = [...columns, { id: "joined", label: "Joined", defaultHidden: true }];
    expect(applyColumnChoices(added, { email: false })).toEqual({
      name: true,
      email: false,
      seats: false,
      joined: false,
    });
  });

  it("ignores choices for a removed column", () => {
    expect(applyColumnChoices(columns, { role: false, email: false })).toEqual({
      name: true,
      email: false,
      seats: false,
    });
  });

  it("keeps a column the viewer can't hide shown, and drops values that aren't booleans", () => {
    expect(applyColumnChoices(columns, { name: false, email: "no", seats: 1 })).toEqual({
      name: true,
      email: true,
      seats: false,
    });
  });
});

it("stores a table's choices under its id", () => {
  expect(columnsStorageKey("members")).toBe("table-builder:members:columns");
});
