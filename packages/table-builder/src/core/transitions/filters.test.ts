import { describe, expect, it } from "vite-plus/test";
import { defineTable } from "../config.ts";
import { initialState, type TableState } from "../state.ts";
import { clearFilter, resetFilters, setFilter } from "./filters.ts";

const table = defineTable({
  columns: [],
  pageSize: 50,
  filters: [
    { kind: "text", name: "topic", label: "Topic" },
    {
      kind: "options",
      name: "status",
      label: "Status",
      default: ["sent"],
      options: [
        { value: "sent", label: "Sent" },
        { value: "failed", label: "Failed" },
      ],
    },
  ],
});
const cursorTable = defineTable({ ...table, pageBy: "cursor" });

const onPage3: TableState<typeof table> = {
  ...initialState(table),
  page: { kind: "page", page: 3, size: 50 },
};

describe("initialState", () => {
  it("starts at the defaults, page 1 or the first cursor", () => {
    expect(initialState(table)).toEqual({
      filters: { status: ["sent"] },
      sort: [],
      page: { kind: "page", page: 1, size: 50 },
    });
    expect(initialState(cursorTable).page).toEqual({ kind: "cursor", size: 50 });
  });
});

describe("setFilter", () => {
  it("sets a sanitized value, goes back to page 1 and replaces the history entry", () => {
    expect(setFilter(table, onPage3, "topic", "  billing ")).toEqual({
      state: {
        filters: { status: ["sent"], topic: "billing" },
        sort: [],
        page: { kind: "page", page: 1, size: 50 },
      },
      history: "replace",
    });
  });

  it("drops the cursor", () => {
    const state = {
      ...initialState(cursorTable),
      page: { kind: "cursor", cursor: "c9", size: 50 },
    } as const;
    expect(setFilter(cursorTable, state, "status", ["failed"]).state.page).toEqual({
      kind: "cursor",
      size: 50,
    });
  });

  it("unsets a field given nothing usable", () => {
    const withTopic = setFilter(table, onPage3, "topic", "billing").state;
    expect(setFilter(table, withTopic, "topic", "   ").state.filters).toEqual({ status: ["sent"] });
  });

  it("keeps the state, page included, when the value does not change", () => {
    // An untyped caller (an editor, the URL) may pass values the field doesn't know.
    const { state } = setFilter(table, onPage3, "status", ["sent", "nope"] as never);
    expect(state).toBe(onPage3);
  });

  it("ignores an undeclared field", () => {
    expect(setFilter(table, onPage3, "nope" as "topic", "x").state).toBe(onPage3);
  });
});

describe("clearFilter", () => {
  it("unsets a field, or returns a defaulted one to its default", () => {
    const set = setFilter(table, onPage3, "topic", "a").state;
    const failed = setFilter(table, set, "status", ["failed"]).state;
    expect(clearFilter(table, failed, "topic").state.filters).toEqual({ status: ["failed"] });
    expect(clearFilter(table, failed, "status").state.filters).toEqual({
      status: ["sent"],
      topic: "a",
    });
  });
});

describe("resetFilters", () => {
  it("returns every field to its default and goes back to page 1", () => {
    const set = setFilter(table, onPage3, "status", ["failed"]).state;
    const changed = { ...setFilter(table, set, "topic", "a").state, page: onPage3.page };
    expect(resetFilters(table, changed)).toEqual({
      state: { filters: { status: ["sent"] }, sort: [], page: { kind: "page", page: 1, size: 50 } },
      history: "replace",
    });
  });
});
