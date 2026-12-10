import { describe, expect, it } from "vite-plus/test";
import { defineTable } from "../config.ts";
import { initialState } from "../state.ts";
import { parseTableSearch, TABLE_SEARCH_KEYS, toTableSearch } from "./search.ts";

const columns = [
  { id: "name", label: "Name", sortable: true },
  { id: "joined", label: "Joined", sortable: true },
  { id: "email", label: "Email" },
] as const;
const table = defineTable({ columns });
const sorted = defineTable({ columns, defaultSort: [{ id: "joined", desc: true }] });

describe("sort in the URL", () => {
  it("writes ids joined by commas, `-` for descending", () => {
    const state = initialState(table);
    expect(toTableSearch(table, { ...state, sort: [{ id: "name", desc: false }] })).toEqual({
      sort: "name",
    });
    expect(
      toTableSearch(table, {
        ...state,
        sort: [
          { id: "joined", desc: true },
          { id: "name", desc: false },
        ],
      }),
    ).toEqual({ sort: "-joined,name" });
  });

  it("leaves the default sort out", () => {
    expect(toTableSearch(sorted, initialState(sorted))).toEqual({});
    expect(toTableSearch(table, initialState(table))).toEqual({});
  });

  it("reads the sort back, keeping it a list", () => {
    expect(parseTableSearch(table, { sort: "-joined,name" }).sort).toEqual([
      { id: "joined", desc: true },
      { id: "name", desc: false },
    ]);
    const state = { ...initialState(sorted), sort: [{ id: "name", desc: true }] };
    expect(parseTableSearch(sorted, toTableSearch(sorted, state))).toEqual(state);
  });

  it("drops ids that aren't sortable columns, and repeats", () => {
    expect(parseTableSearch(table, { sort: "email,-nope,,name,-name" }).sort).toEqual([
      { id: "name", desc: false },
    ]);
  });

  it("falls back to the default sort when nothing usable is left", () => {
    for (const sort of ["email", "", "-", 3, ["name"], null]) {
      expect(parseTableSearch(sorted, { sort }).sort).toEqual([{ id: "joined", desc: true }]);
      expect(parseTableSearch(table, { sort }).sort).toEqual([]);
    }
  });

  it("is one of the keys the table owns", () => {
    expect(TABLE_SEARCH_KEYS).toContain("sort");
  });
});
