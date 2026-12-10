import type { SortKey, TableConfig } from "../config.ts";
import { firstPage } from "../paging.ts";
import { defaultSort, isSortable, sameSort } from "../sort.ts";
import type { TableState, Transition } from "../state.ts";

/**
 * A click on a sortable column's header. It replaces the sort with that column and cycles
 * ascending → descending → the default sort. Where the default is that column's descending
 * order, it goes on to ascending. A sort change replaces the history entry and goes back to
 * page 1 or the first cursor; a column that isn't sortable changes nothing.
 */
export function toggleSort<C extends TableConfig>(
  config: C,
  state: TableState<C>,
  id: string,
): Transition<C> {
  if (!isSortable(config, id)) return { state, history: "replace" };
  const current = state.sort[0];
  const ascending: readonly SortKey[] = [{ id, desc: false }];
  let sort: readonly SortKey[] = ascending;
  if (current?.id === id && !current.desc) sort = [{ id, desc: true }];
  else if (current?.id === id && current.desc) {
    sort = sameSort(state.sort, defaultSort(config)) ? ascending : defaultSort(config);
  }
  return {
    state: { ...state, sort, page: firstPage(state.page) },
    history: "replace",
  };
}
