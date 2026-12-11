import { describe, expect, it } from "vite-plus/test";
import { defineTable } from "../config.ts";
import { initialState, type TableState } from "../state.ts";
import { setFilter } from "./filters.ts";
import { goToCursor, goToPage, setPageSize } from "./pages.ts";

const table = defineTable({
  columns: [],
  paging: "pages",
  filters: [{ kind: "text", name: "topic", label: "Topic" }],
});
const cursorTable = defineTable({ ...table, pageBy: "cursor" });

const onPage3: TableState<typeof table> = {
  ...setFilter(table, initialState(table), "topic", "billing").state,
  page: { kind: "page", page: 3, size: 20 },
};
const onCursor: TableState<typeof cursorTable> = {
  ...initialState(cursorTable),
  page: { kind: "cursor", cursor: "c2", size: 50 },
};

describe("goToPage", () => {
  it("moves to the page and pushes a history entry", () => {
    expect(goToPage(onPage3, 4)).toEqual({
      state: { ...onPage3, page: { kind: "page", page: 4, size: 20 } },
      history: "push",
    });
    expect(goToPage(onPage3, 1).state.page).toEqual({ kind: "page", page: 1, size: 20 });
  });

  it("leaves the state alone for the current page or one that can't exist", () => {
    for (const page of [3, 0, -2, 2.5, Number.NaN]) {
      expect(goToPage(onPage3, page).state).toBe(onPage3);
    }
  });

  it("does nothing on a cursor table", () => {
    expect(goToPage(onCursor, 2).state).toBe(onCursor);
  });
});

describe("goToCursor", () => {
  it("moves to the API's cursor and pushes a history entry", () => {
    expect(goToCursor(onCursor, "c3")).toEqual({
      state: { ...onCursor, page: { kind: "cursor", cursor: "c3", size: 50 } },
      history: "push",
    });
  });

  it("goes back to the first page when the cursor is empty", () => {
    expect(goToCursor(onCursor, undefined)).toEqual({
      state: { ...onCursor, page: { kind: "cursor", size: 50 } },
      history: "push",
    });
    expect(goToCursor(onCursor, "").state.page).toEqual({ kind: "cursor", size: 50 });
  });

  it("leaves the state alone for the same cursor, or on a page/size table", () => {
    expect(goToCursor(onCursor, "c2").state).toBe(onCursor);
    expect(goToCursor(onPage3, "c3").state).toBe(onPage3);
  });
});

describe("setPageSize", () => {
  it("changes the size, goes back to the first page and replaces the history entry", () => {
    expect(setPageSize(table, onPage3, 50)).toEqual({
      state: { ...onPage3, page: { kind: "page", page: 1, size: 50 } },
      history: "replace",
    });
    expect(setPageSize(cursorTable, onCursor, 10)).toEqual({
      state: { ...onCursor, page: { kind: "cursor", size: 10 } },
      history: "replace",
    });
  });

  it("keeps the filters", () => {
    expect(setPageSize(table, onPage3, 100).state.filters).toEqual({ topic: "billing" });
  });

  it("leaves the state alone for the current size or one the table doesn't declare", () => {
    for (const size of [20, 30, 0, 1000]) {
      expect(setPageSize(table, onPage3, size)).toEqual({ state: onPage3, history: "replace" });
    }
    const custom = defineTable({ columns: [], paging: "pages", pageSizes: [15, 30] });
    const state = initialState(custom);
    expect(setPageSize(custom, state, 50).state).toBe(state);
    expect(setPageSize(custom, state, 30).state.page.size).toBe(30);
  });
});
