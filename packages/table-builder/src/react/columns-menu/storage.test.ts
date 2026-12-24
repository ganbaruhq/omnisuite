import { describe, expect, it } from "vite-plus/test";
import type { ColumnDef } from "../../core/columns.ts";
import {
  isFlag,
  isRecord,
  loadColumnVisibility,
  saveColumnVisibility,
  readPreference,
  writePreference,
} from "./storage.ts";

const KEY = "table-builder:members:columns";

const columns: readonly ColumnDef<never>[] = [
  { id: "name", label: "Name", hideable: false },
  { id: "email", label: "Email" },
  { id: "role", label: "Role" },
  { id: "seats", label: "Seats", defaultHidden: true },
];

function memoryStorage(entries: Record<string, string> = {}) {
  const items = new Map(Object.entries(entries));
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
    items,
  };
}

const failing = {
  getItem: (): string | null => {
    throw new DOMException("denied", "SecurityError");
  },
  setItem: () => {
    throw new DOMException("full", "QuotaExceededError");
  },
  removeItem: () => {
    throw new DOMException("denied", "SecurityError");
  },
};

describe("saveColumnVisibility", () => {
  it("stores only the columns that differ from their declared default", () => {
    const storage = memoryStorage();
    saveColumnVisibility(storage, KEY, columns, {
      name: true,
      email: false,
      role: true,
      seats: true,
    });
    expect(JSON.parse(storage.items.get(KEY) ?? "null")).toEqual({ email: false, seats: true });
  });

  it("removes the entry once every column is back at its default", () => {
    const storage = memoryStorage({ [KEY]: '{"email":false}' });
    saveColumnVisibility(storage, KEY, columns, { name: true, email: true, role: true });
    expect(storage.items.has(KEY)).toBe(false);
  });

  it("drops choices for columns the table no longer declares", () => {
    const storage = memoryStorage();
    saveColumnVisibility(storage, KEY, columns, { email: false, removed: false });
    expect(JSON.parse(storage.items.get(KEY) ?? "null")).toEqual({ email: false });
  });

  it("swallows a storage that throws", () => {
    expect(() => saveColumnVisibility(failing, KEY, columns, { email: false })).not.toThrow();
    expect(() => saveColumnVisibility(failing, KEY, columns, {})).not.toThrow();
    expect(() => saveColumnVisibility(undefined, KEY, columns, { email: false })).not.toThrow();
  });
});

describe("loadColumnVisibility", () => {
  const defaults = { name: true, email: true, role: true, seats: false };

  it("reads back what was saved", () => {
    const storage = memoryStorage();
    const visibility = { name: true, email: false, role: true, seats: true };
    saveColumnVisibility(storage, KEY, columns, visibility);
    expect(loadColumnVisibility(storage, KEY, columns)).toEqual(visibility);
  });

  it("shows every column at its default when nothing is saved", () => {
    expect(loadColumnVisibility(memoryStorage(), KEY, columns)).toEqual(defaults);
  });

  it("shows a newly declared column at its default and ignores a removed one", () => {
    const storage = memoryStorage({ [KEY]: '{"email":false,"removed":true}' });
    const added = [...columns, { id: "joined", label: "Joined", defaultHidden: true }];
    expect(loadColumnVisibility(storage, KEY, added)).toEqual({
      ...defaults,
      email: false,
      joined: false,
    });
  });

  it("falls back to the defaults when storage throws, is missing or holds junk", () => {
    expect(loadColumnVisibility(failing, KEY, columns)).toEqual(defaults);
    expect(loadColumnVisibility(undefined, KEY, columns)).toEqual(defaults);
    for (const junk of ["{not json", "[false]", "null", '"email"', "42"]) {
      expect(loadColumnVisibility(memoryStorage({ [KEY]: junk }), KEY, columns)).toEqual(defaults);
    }
  });
});

describe("column layout preferences", () => {
  it("distinguishes explicit empty pins from a reset", () => {
    const store = memoryStorage();
    writePreference(store, "pins", []);
    expect(readPreference(store, "pins", Array.isArray)).toEqual([]);
    writePreference(store, "pins");
    expect(readPreference(store, "pins", Array.isArray)).toBeUndefined();
    writePreference(store, "borders", false);
    expect(readPreference(store, "borders", isFlag)).toBe(false);
  });
  it("round-trips choices by column and removes them on reset", () => {
    const store = memoryStorage();
    writePreference(store, "widths", { name: 120 });
    expect(readPreference(store, "widths", isRecord)).toEqual({ name: 120 });
    writePreference(store, "widths");
    expect(store.items.size).toBe(0);
    for (const junk of ["[120]", "null", "120", "{"]) {
      expect(readPreference(memoryStorage({ widths: junk }), "widths", isRecord)).toBeUndefined();
    }
  });
  it("ignores invalid preferences and unavailable storage", () => {
    const store = memoryStorage({ pins: "{", borders: '"false"' });
    expect(readPreference(store, "pins", Array.isArray)).toBeUndefined();
    expect(readPreference(store, "borders", isFlag)).toBeUndefined();
    expect(readPreference(failing, "pins", Array.isArray)).toBeUndefined();
    expect(() => writePreference(failing, "order", ["name"])).not.toThrow();
  });
});
