import * as React from "react";
import type { SortKey, TableConfig } from "../../core/config.ts";
import { toggleSort } from "../../core/transitions/sort.ts";
import type { TableStore } from "./store.ts";

/** The table's sort, the default included, and the header click that changes it. */
export interface SortSlice {
  readonly sort: readonly SortKey[];
  /**
   * Sorts by a sortable column alone, cycling ascending → descending → the default. It replaces
   * the history entry and goes back to the first page.
   */
  toggle(id: string): void;
}

export function useSortSlice<C extends TableConfig>(store: TableStore<C>): SortSlice {
  const { apply, config, state } = store;
  return React.useMemo(
    () => ({
      sort: state.sort,
      toggle: (id) => apply((current) => toggleSort(config, current, id)),
    }),
    [apply, config, state.sort],
  );
}
