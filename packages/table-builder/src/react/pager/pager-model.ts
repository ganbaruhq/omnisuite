import type { PageInput } from "../../core/paging.ts";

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

/**
 * What the footer pager shows: what the API returned for the page, with the page's size. A
 * page/size page also has its number, from 1; a cursor page has no count.
 */
export type PagerModel =
  | (Extract<PageResult, { kind: "page" }> & { readonly page: number; readonly size: number })
  | (Extract<PageResult, { kind: "cursor" }> & { readonly size: number });

export type PageDirection = "previous" | "next";

/** The pager for the page the table asked for and what the API returned for it. */
export const pagerModel = (page: PageInput, result: PageResult): PagerModel =>
  result.kind === "page"
    ? { ...result, page: page.kind === "page" ? page.page : 1, size: page.size }
    : { ...result, size: page.size };

/** The rows a page/size page holds, counted from 1: `21–40`. */
export const range = (pager: Extract<PagerModel, { kind: "page" }>) => {
  const from = pager.rows === 0 ? 0 : (pager.page - 1) * pager.size + 1;
  return { from, to: from + Math.max(0, pager.rows - 1) };
};

/** Whether the pager can move back and forward from the current page. With no rows it can't. */
export const canMove = (pager: PagerModel): Readonly<Record<PageDirection, boolean>> => {
  if (pager.rows === 0) return { previous: false, next: false };
  return pager.kind === "page"
    ? { previous: pager.page > 1, next: pager.page < pager.totalPages }
    : { previous: pager.previous !== null, next: pager.next !== null };
};
