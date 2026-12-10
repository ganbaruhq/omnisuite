import type { TableConfig } from "./config.ts";

/**
 * How the viewer moves through rows: `infinite` loads the next batch at the end of the list (the
 * default); `pages` shows a footer pager.
 */
export type PagingMode = "infinite" | "pages";

/** How the API pages: by page number and size (with a total), or by opaque cursors. */
export type PageBy = "page" | "cursor";

export const DEFAULT_PAGE_SIZES: readonly number[] = [10, 20, 50, 100];
export const DEFAULT_PAGE_SIZE = 20;

/** The page a request asks for. `page` counts from 1; no `cursor` means the first page. */
export type PageInput =
  | { readonly kind: "page"; readonly page: number; readonly size: number }
  | { readonly kind: "cursor"; readonly cursor?: string; readonly size: number };

export interface ResolvedPaging {
  readonly mode: PagingMode;
  readonly by: PageBy;
  readonly sizes: readonly number[];
  readonly size: number;
}

/** The config's paging with every default filled in. */
export const resolvePaging = (config: TableConfig): ResolvedPaging => ({
  mode: config.paging ?? "infinite",
  by: config.pageBy ?? "page",
  sizes: config.pageSizes ?? DEFAULT_PAGE_SIZES,
  size: config.pageSize ?? DEFAULT_PAGE_SIZE,
});

/** Page 1 or the first cursor, keeping the size. */
export const firstPage = (page: PageInput): PageInput =>
  page.kind === "page"
    ? { kind: "page", page: 1, size: page.size }
    : { kind: "cursor", size: page.size };

/** The config's first page: page 1 or the first cursor, at its default size. */
export const initialPage = (config: TableConfig): PageInput => {
  const { by, size } = resolvePaging(config);
  return by === "page" ? { kind: "page", page: 1, size } : { kind: "cursor", size };
};
