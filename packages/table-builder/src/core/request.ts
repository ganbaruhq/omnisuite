import type { TableConfig } from "./config.ts";
import type { TableState } from "./state.ts";

/**
 * What a page's adapter turns into its API call: the table's state, and `now`, when the request
 * was made, so a relative date range keeps rolling.
 */
export interface TableRequest<C extends TableConfig = TableConfig> extends TableState<C> {
  readonly now: Date;
}

export const toTableRequest = <C extends TableConfig>(
  state: TableState<C>,
  now: Date,
): TableRequest<C> => ({ filters: state.filters, sort: state.sort, page: state.page, now });
