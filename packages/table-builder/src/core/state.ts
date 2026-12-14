import type { SortKey, TableConfig } from "./config.ts";
import { defaultFilters } from "./filters/sanitize.ts";
import type { FilterValues } from "./filters/types.ts";
import { initialPage, type PageInput } from "./paging.ts";

/** Everything a table's URL holds: the filter set, the sort and the page. */
export interface TableState<C extends TableConfig = TableConfig> {
  readonly view?: string;
  readonly filters: FilterValues<C>;
  readonly sort: readonly SortKey[];
  readonly page: PageInput;
}

/** How a change enters the browser history. */
export type HistoryMode = "push" | "replace";

/** What every state transition returns. */
export interface Transition<C extends TableConfig = TableConfig> {
  readonly state: TableState<C>;
  readonly history: HistoryMode;
}

/** Every field at its default, the default sort, page 1 or the first cursor. */
export const initialState = <C extends TableConfig>(config: C): TableState<C> => ({
  filters: defaultFilters(config),
  sort: config.defaultSort ?? [],
  page: initialPage(config),
});
