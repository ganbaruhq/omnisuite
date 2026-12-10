import * as React from "react";
import type { TableConfig } from "../../../core/config.ts";
import { resolvePaging } from "../../../core/paging.ts";
import { goToCursor, goToPage, setPageSize } from "../../../core/transitions/pages.ts";
import { pagerModel, type PageResult } from "../../pager/pager-model.ts";
import type { PagerProps } from "../../pager/pager.tsx";
import type { TableStore } from "../store.ts";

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
      pager: pagerModel(page, result),
      sizes: resolvePaging(config).sizes,
      onPage: actions.goToPage,
      onCursor: (direction) => {
        const cursor = result.kind === "cursor" ? result[direction] : null;
        if (cursor !== null) actions.goToCursor(cursor);
      },
      onSize: actions.setSize,
    });
    return { ...actions, pagerProps };
  }, [apply, config, page]);
}
