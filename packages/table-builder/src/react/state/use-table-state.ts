import * as React from "react";
import type { TableConfig } from "../../core/config.ts";
import { toTableRequest, type TableRequest } from "../../core/request.ts";
import type { TableState } from "../../core/state.ts";
import { useFilterSlice, type FilterSlice } from "./filter-slice.ts";
import { useMatchSlice, type MatchOptions, type MatchSlice } from "./match-slice.ts";
import type { InfiniteLoad } from "./paging/infinite.ts";
import { usePagingSlice, type PagingSlice } from "./paging-slice.ts";
import { useSortSlice, type SortSlice } from "./sort-slice.ts";
import { useTableStore, type TableLocation, type TableStoreOptions } from "./store.ts";

export interface TableStateOptions<C extends TableConfig, Row = unknown>
  extends TableStoreOptions, MatchOptions<C, Row> {
  /**
   * Fetches one batch in infinite mode (the default); `paging.infinite` then keeps every loaded
   * batch, its rows passed through the adapter's `match`. Without it, the page fetches `request`
   * itself and filters its rows with `match.rows`.
   */
  readonly load?: InfiniteLoad<C, Row>;
}

export interface TableStateResult<C extends TableConfig, Row = unknown> {
  readonly state: TableState<C>;
  /** What the page's adapter turns into its API call. A new object only when the state changes. */
  readonly request: TableRequest<C>;
  readonly filters: FilterSlice<C>;
  readonly sort: SortSlice;
  readonly paging: PagingSlice<Row>;
  readonly match: MatchSlice<Row>;
}

/**
 * A table's state, kept in the page's URL. Changes apply at once; filter changes replace the
 * history entry and go back to the first page, and typed text reaches the URL after a debounce.
 */
export function useTableState<const C extends TableConfig, Row = unknown>(
  config: C,
  location: TableLocation,
  options?: TableStateOptions<C, Row>,
): TableStateResult<C, Row> {
  const store = useTableStore(config, location, options);
  const filters = useFilterSlice(store);
  const sort = useSortSlice(store);
  const request = React.useMemo(() => toTableRequest(store.state, new Date()), [store.state]);
  const match = useMatchSlice(store, request, options?.adapter);
  const paging = usePagingSlice(store, options?.load, match);
  return { state: store.state, request, filters, sort, paging, match };
}
