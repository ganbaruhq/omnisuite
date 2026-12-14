import type { ColumnDef } from "./columns.ts";
import type { FilterField } from "./filters/types.ts";
import type { PageBy, PagingMode } from "./paging.ts";
import { isSortable } from "./sort.ts";

/** One sort key. `sort` is a list so that multi-sort can come later; the UI writes one key. */
export interface SortKey {
  readonly id: string;
  readonly desc: boolean;
}

/** A table's static declaration, shared by the page's `validateSearch`, the UI and the adapter. */
export interface TableConfig {
  /** Names the table where a page has more than one; the route's pathname otherwise. */
  readonly tableId?: string;
  /** Saved filters and sort, indexed by the page's stable IDs. */
  readonly views?: Readonly<
    Record<string, Pick<import("./url/section.ts").TableSearch, "filters" | "sort">>
  >;
  /** Any row type: a column's `cell` takes the page's own rows. */
  readonly columns: readonly ColumnDef<never>[];
  /** The filterable fields, in chip order. A field need not be a column. */
  readonly filters?: readonly FilterField[];
  /**
   * The order while the viewer has picked none; its first column's header shows the arrow.
   * Without it the order is the server's. It may name sortable columns only.
   */
  readonly defaultSort?: readonly SortKey[];
  /** `false` keeps the viewer's column visibility out of `localStorage`. */
  readonly columnsStorage?: false;
  /** The UI: `infinite` (the default) or a `pages` footer pager. */
  readonly paging?: PagingMode;
  /** The API: `page` (page and size, with a total; the default) or `cursor`. */
  readonly pageBy?: PageBy;
  /** The size picker's choices in `pages` mode. Default `[10, 20, 50, 100]`. */
  readonly pageSizes?: readonly number[];
  /** The default page size, and the batch size in `infinite` mode. Default 20. */
  readonly pageSize?: number;
}

/** The URL keys a table owns. A filter field name may not be one of them. */
export const RESERVED_NAMES: readonly string[] = [
  "filters",
  "sort",
  "page",
  "cursor",
  "size",
  "view",
];

/**
 * Declares a table, keeping its literal types so `FilterValues<typeof config>` can be inferred.
 * It throws on a duplicate or reserved filter name, and on a default sort naming a column that
 * isn't sortable.
 */
export function defineTable<const C extends TableConfig>(config: C): C {
  const seen = new Set<string>();
  for (const { name } of config.filters ?? []) {
    if (RESERVED_NAMES.includes(name)) throw new Error(`Filter name "${name}" is reserved`);
    if (seen.has(name)) throw new Error(`Filter name "${name}" is declared twice`);
    seen.add(name);
  }
  for (const { id } of config.defaultSort ?? []) {
    if (!isSortable(config, id)) throw new Error(`Default sort "${id}" is not a sortable column`);
  }
  return config;
}
