import type { TableConfig } from "../../core/config.ts";
import { resolvePaging, type PageInput, type ResolvedPaging } from "../../core/paging.ts";
import { useInfiniteSlice, type InfiniteLoad, type InfiniteSlice } from "./paging/infinite.ts";
import { usePagesPaging, type PagesPaging } from "./paging/pages.ts";
import type { TableStore } from "./store.ts";

/** The page the table asks for, and the mode's own state. */
export interface PagingSlice<Row = unknown> {
  readonly paging: ResolvedPaging;
  readonly page: PageInput;
  /** Infinite mode, when the page passes a `load`: every loaded batch. */
  readonly infinite: InfiniteSlice<Row> | undefined;
  /** `pages` mode: the footer pager's moves. */
  readonly pages: PagesPaging | undefined;
}

/** Chooses the paging mode's slice; each mode keeps its logic in `paging/`. */
export function usePagingSlice<C extends TableConfig, Row>(
  store: TableStore<C>,
  load?: InfiniteLoad<C, Row>,
): PagingSlice<Row> {
  const paging = resolvePaging(store.config);
  const infinite = useInfiniteSlice(store, paging.mode === "infinite" ? load : undefined);
  const pages = usePagesPaging(store);
  return {
    paging,
    page: store.state.page,
    infinite,
    pages: paging.mode === "pages" ? pages : undefined,
  };
}
