import { describe, expect, it } from "vite-plus/test";
import { defineTable } from "../config.ts";
import { initialState, type TableState } from "../state.ts";
import { toggleSort } from "./sort.ts";

const columns = [
  { id: "name", label: "Name", sortable: true },
  { id: "joined", label: "Joined", sortable: true },
  { id: "email", label: "Email" },
] as const;
const table = defineTable({ columns });
const sorted = defineTable({ columns, defaultSort: [{ id: "joined", desc: true }] });

/** Clicks the header `id` once per entry, collecting the sort after each click. */
function clicks<C extends typeof table>(config: C, ids: readonly string[]) {
  let state: TableState<C> = initialState(config);
  return ids.map((id) => {
    state = toggleSort(config, state, id).state;
    return state.sort;
  });
}

describe("toggleSort", () => {
  it("cycles a column asc → desc → the default", () => {
    expect(clicks(table, ["name", "name", "name"])).toEqual([
      [{ id: "name", desc: false }],
      [{ id: "name", desc: true }],
      [],
    ]);
    expect(clicks(sorted, ["name", "name", "name"])).toEqual([
      [{ id: "name", desc: false }],
      [{ id: "name", desc: true }],
      [{ id: "joined", desc: true }],
    ]);
  });

  it("replaces the sort with the clicked column, ascending first", () => {
    expect(clicks(table, ["name", "name", "joined"])).toEqual([
      [{ id: "name", desc: false }],
      [{ id: "name", desc: true }],
      [{ id: "joined", desc: false }],
    ]);
  });

  it("goes on to ascending when the default is the column's descending order", () => {
    expect(clicks(sorted, ["joined", "joined", "joined"])).toEqual([
      [{ id: "joined", desc: false }],
      [{ id: "joined", desc: true }],
      [{ id: "joined", desc: false }],
    ]);
  });

  it("replaces the history entry and goes back to the first page", () => {
    const state = { ...initialState(table), page: { kind: "page", page: 3, size: 20 } } as const;
    expect(toggleSort(table, state, "name")).toEqual({
      state: {
        ...state,
        sort: [{ id: "name", desc: false }],
        page: { kind: "page", page: 1, size: 20 },
      },
      history: "replace",
    });
    const cursorTable = defineTable({ columns, pageBy: "cursor" });
    const atCursor = {
      ...initialState(cursorTable),
      page: { kind: "cursor", cursor: "c2", size: 20 },
    } as const;
    expect(toggleSort(cursorTable, atCursor, "joined").state.page).toEqual({
      kind: "cursor",
      size: 20,
    });
  });

  it("changes nothing for a column that isn't sortable", () => {
    const state = { ...initialState(table), page: { kind: "page", page: 3, size: 20 } } as const;
    for (const id of ["email", "nope"]) {
      expect(toggleSort(table, state, id).state).toBe(state);
    }
  });
});

describe("defineTable", () => {
  it("rejects a default sort naming a column that isn't sortable", () => {
    expect(() => defineTable({ columns, defaultSort: [{ id: "email", desc: false }] })).toThrow(
      'Default sort "email" is not a sortable column',
    );
    expect(() => defineTable({ columns, defaultSort: [{ id: "nope", desc: false }] })).toThrow(
      'Default sort "nope" is not a sortable column',
    );
  });
});
