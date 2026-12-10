import type { SortKey, TableConfig } from "./config.ts";
import type { FilterValues } from "./filters/types.ts";
import type { PageInput } from "./paging.ts";
import type { TableState } from "./state.ts";

/**
 * What a page's adapter turns into its API call. `now` is when the request was made, so a
 * relative date range keeps rolling.
 */
export interface TableRequest<C extends TableConfig = TableConfig> {
  readonly filters: FilterValues<C>;
  readonly sort: readonly SortKey[];
  readonly page: PageInput;
  readonly now: Date;
}

export const toTableRequest = <C extends TableConfig>(
  state: TableState<C>,
  now: Date,
): TableRequest<C> => ({ filters: state.filters, sort: state.sort, page: state.page, now });
