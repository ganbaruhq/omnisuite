import { expect, it } from "vite-plus/test";
import { defineTable } from "../config.ts";
import { initialState } from "../state.ts";
import { toTableSearch } from "../url/search.ts";
import { showEarlier } from "./infinite.ts";

const table = defineTable({ columns: [], filters: [{ kind: "text", name: "q", label: "Q" }] });

it("moves the URL's page back to the earlier batch, replacing the history entry", () => {
  const state = { ...initialState(table), page: { kind: "page", page: 3, size: 20 } } as const;
  const { state: next, history } = showEarlier(state, { kind: "page", page: 2, size: 20 });
  expect(history).toBe("replace");
  expect(toTableSearch(table, next)).toEqual({ page: 2 });
  expect(
    toTableSearch(table, showEarlier(next, { kind: "page", page: 1, size: 20 }).state),
  ).toEqual({});
});

it("keeps the state when the page is the same", () => {
  const state = initialState(table);
  expect(showEarlier(state, { kind: "page", page: 1, size: 20 }).state).toBe(state);
});
