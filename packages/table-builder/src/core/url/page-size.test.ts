import { describe, expect, it } from "vite-plus/test";
import { defineTable } from "../config.ts";
import { initialState } from "../state.ts";
import { parseTableSearch, TABLE_SEARCH_KEYS, toTableSearch } from "./search.ts";

const pages = defineTable({ columns: [], paging: "pages" });
const cursorPages = defineTable({ columns: [], paging: "pages", pageBy: "cursor" });
const custom = defineTable({ columns: [], paging: "pages", pageSizes: [25, 75], pageSize: 25 });
const infinite = defineTable({ columns: [], paging: "infinite" });

describe("size in the URL", () => {
  it("reads a declared size, as a number or as text", () => {
    expect(parseTableSearch(pages, { size: 50 }).page).toEqual({ kind: "page", page: 1, size: 50 });
    expect(parseTableSearch(pages, { size: "100", page: 2 }).page).toEqual({
      kind: "page",
      page: 2,
      size: 100,
    });
    expect(parseTableSearch(cursorPages, { size: 10, cursor: "c" }).page).toEqual({
      kind: "cursor",
      cursor: "c",
      size: 10,
    });
    expect(parseTableSearch(custom, { size: 75 }).page.size).toBe(75);
  });

  it("drops a size the table doesn't declare, keeping the default", () => {
    for (const size of [30, 0, -10, 20.5, "abc", "", null, [50]]) {
      expect(parseTableSearch(pages, { size }).page.size).toBe(20);
    }
    // 20 is a default elsewhere, but not one of this table's sizes.
    expect(parseTableSearch(custom, { size: 20 }).page.size).toBe(25);
  });

  it("has no size in infinite mode: the batch size is fixed", () => {
    expect(parseTableSearch(infinite, { size: 50 }).page.size).toBe(20);
    const state = { ...initialState(infinite), page: { kind: "page", page: 1, size: 50 } } as const;
    expect(toTableSearch(infinite, state)).toEqual({});
  });

  it("writes the size only when it isn't the default", () => {
    expect(toTableSearch(pages, initialState(pages))).toEqual({});
    expect(toTableSearch(pages, parseTableSearch(pages, { size: 50, page: 3 }))).toEqual({
      page: 3,
      size: 50,
    });
    expect(toTableSearch(custom, parseTableSearch(custom, { size: 25 }))).toEqual({});
    expect(toTableSearch(cursorPages, parseTableSearch(cursorPages, { size: 100 }))).toEqual({
      size: 100,
    });
  });

  it("is one of the table's URL keys", () => {
    expect(TABLE_SEARCH_KEYS).toContain("size");
  });
});
