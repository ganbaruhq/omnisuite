import type { TableConfig } from "../../core/config.ts";
import { resolvePaging, type PageInput, type ResolvedPaging } from "../../core/paging.ts";
import { usePagesPaging, type PagesPaging } from "./paging/pages.ts";
import type { TableStore } from "./store.ts";

/** The page the table asks for, and each paging mode's moves. */
export interface PagingSlice {
  readonly paging: ResolvedPaging;
  readonly page: PageInput;
  /** The footer pager's moves, for `paging: "pages"`. */
  readonly pages: PagesPaging;
}

export const usePagingSlice = <C extends TableConfig>(store: TableStore<C>): PagingSlice => ({
  paging: resolvePaging(store.config),
  page: store.state.page,
  pages: usePagesPaging(store),
});
