import type { TableConfig } from "../../core/config.ts";
import { resolvePaging, type PageInput, type ResolvedPaging } from "../../core/paging.ts";
import type { TableStore } from "./store.ts";

/** The page the table asks for. Read-only until the pager and infinite loading land. */
export interface PagingSlice {
  readonly paging: ResolvedPaging;
  readonly page: PageInput;
}

export const usePagingSlice = <C extends TableConfig>(store: TableStore<C>): PagingSlice => ({
  paging: resolvePaging(store.config),
  page: store.state.page,
});
