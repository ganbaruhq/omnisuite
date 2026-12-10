import type { TableConfig } from "../config.ts";
import { sameJson } from "../json.ts";
import type { PageInput } from "../paging.ts";
import type { TableState, Transition } from "../state.ts";

/**
 * In infinite mode the URL holds the first loaded page. Loading more rows has no transition: it
 * never changes the URL. Loading earlier rows moves the page back and replaces the history
 * entry, so Back leaves the table instead of stepping through every batch.
 */
export function showEarlier<C extends TableConfig>(
  state: TableState<C>,
  first: PageInput,
): Transition<C> {
  if (sameJson(first, state.page)) return { state, history: "replace" };
  return { state: { ...state, page: first }, history: "replace" };
}
