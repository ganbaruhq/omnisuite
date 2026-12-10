import type { TableConfig } from "../config.ts";
import { firstPage, resolvePaging } from "../paging.ts";
import type { TableState, Transition } from "../state.ts";

// The footer pager's moves (`pages` mode). Moving between pages pushes a history entry, so Back
// returns to the previous page; a size change replaces it. A move that changes nothing returns
// the same state, which writes no URL.

/** Moves to a page of a page/size table, counted from 1. */
export function goToPage<C extends TableConfig>(state: TableState<C>, page: number): Transition<C> {
  const current = state.page;
  if (current.kind !== "page" || !Number.isInteger(page) || page < 1 || page === current.page)
    return { state, history: "push" };
  return { state: { ...state, page: { ...current, page } }, history: "push" };
}

/** Moves to the API's `previous` or `next` cursor; none goes back to the first page. */
export function goToCursor<C extends TableConfig>(
  state: TableState<C>,
  cursor: string | null | undefined,
): Transition<C> {
  const current = state.page;
  const next = cursor === null || cursor === "" ? undefined : cursor;
  if (current.kind !== "cursor" || next === current.cursor) return { state, history: "push" };
  const { size } = current;
  return {
    state: {
      ...state,
      page: next === undefined ? { kind: "cursor", size } : { kind: "cursor", cursor: next, size },
    },
    history: "push",
  };
}

/**
 * Changes the page size to one the table declares, going back to page 1 or the first cursor. It
 * replaces the history entry.
 */
export function setPageSize<C extends TableConfig>(
  config: C,
  state: TableState<C>,
  size: number,
): Transition<C> {
  if (!resolvePaging(config).sizes.includes(size) || size === state.page.size)
    return { state, history: "replace" };
  return { state: { ...state, page: { ...firstPage(state.page), size } }, history: "replace" };
}
