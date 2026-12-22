import type { TableConfig } from "../config.ts";
import { sameJson } from "../json.ts";
import type { PageInput } from "../paging.ts";
import type { TableState, Transition } from "../state.ts";

/** Update the address without adding a history entry for each batch. */
export function showBatch<C extends TableConfig>(
  state: TableState<C>,
  page: PageInput,
): Transition<C> {
  if (sameJson(page, state.page)) return { state, history: "replace" };
  return { state: { ...state, page }, history: "replace" };
}

/** Backwards-compatible name for moving to a prepended batch. */
export const showEarlier = showBatch;
