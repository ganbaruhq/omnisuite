import * as React from "react";
import type { TableConfig } from "../../../core/config.ts";
import { resolvePaging } from "../../../core/paging.ts";
import { goToCursor, goToPage, setPageSize } from "../../../core/transitions/pages.ts";
import type { PagerProps } from "../../pager/pager.tsx";
import type { TableStore } from "../store.ts";

/** What the API returned for the current page: a page/size API's total, or a cursor API's cursors. */
export type PageResult =
  | {
      readonly kind: "page";
      /** Rows on this page. */
      readonly rows: number;
      readonly total: number;
      readonly totalPages: number;
    }
  | {
      readonly kind: "cursor";
      /** Rows on this page. */
      readonly rows: number;
      readonly previous: string | null;
      readonly next: string | null;
    };

/** The footer pager's moves (`pages` mode). Moving between pages pushes history; a size replaces. */
export interface PagesPaging {
  /** Moves to a page of a page/size table, counted from 1. */
  goToPage(page: number): void;
  /** Moves to a cursor the API returned; none goes back to the first page. */
  goToCursor(cursor: string | null | undefined): void;
  /** Changes the size to a declared one and goes back to the first page. */
  setSize(size: number): void;
  /** `<Pager>`'s props, from what the API returned for the current page. */
  pagerProps(result: PageResult): Omit<PagerProps, "loading">;
}

export function usePagesPaging<C extends TableConfig>(store: TableStore<C>): PagesPaging {
  const { apply, config, state } = store;
  const page = state.page;
  return React.useMemo(() => {
    const actions = {
      goToPage: (to: number) => apply((current) => goToPage(current, to)),
      goToCursor: (cursor: string | null | undefined) =>
        apply((current) => goToCursor(current, cursor)),
      setSize: (size: number) => apply((current) => setPageSize(config, current, size)),
    };
    const pagerProps = (result: PageResult): Omit<PagerProps, "loading"> => ({
      pager:
        result.kind === "page"
          ? {
              kind: "page",
              page: page.kind === "page" ? page.page : 1,
              size: page.size,
              total: result.total,
              totalPages: result.totalPages,
              rows: result.rows,
            }
          : {
              kind: "cursor",
              size: page.size,
              rows: result.rows,
              hasPrevious: result.previous !== null,
              hasNext: result.next !== null,
            },
      sizes: resolvePaging(config).sizes,
      onPage: actions.goToPage,
      onCursor: (direction) => {
        if (result.kind === "cursor" && result[direction] !== null)
          actions.goToCursor(result[direction]);
      },
      onSize: actions.setSize,
    });
    return { ...actions, pagerProps };
  }, [apply, config, page]);
}
