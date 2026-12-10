/**
 * What the footer pager shows. `page` is a page/size API's page (from 1) with its total; `cursor`
 * is a cursor API's page, which has no count. `rows` is how many rows the page holds.
 */
export type PagerModel =
  | {
      readonly kind: "page";
      readonly page: number;
      readonly size: number;
      readonly total: number;
      readonly totalPages: number;
      readonly rows: number;
    }
  | {
      readonly kind: "cursor";
      readonly size: number;
      readonly rows: number;
      readonly hasPrevious: boolean;
      readonly hasNext: boolean;
    };

export type PageDirection = "previous" | "next";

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
    : { previous: pager.hasPrevious, next: pager.hasNext };
};
