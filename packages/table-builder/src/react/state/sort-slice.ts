import type { SortKey, TableConfig } from "../../core/config.ts";
import type { TableStore } from "./store.ts";

/** The table's sort. Read-only until header sort lands. */
export interface SortSlice {
  readonly sort: readonly SortKey[];
}

export const useSortSlice = <C extends TableConfig>(store: TableStore<C>): SortSlice => ({
  sort: store.state.sort,
});
