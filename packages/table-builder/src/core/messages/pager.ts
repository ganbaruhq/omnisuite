/** The footer pager's English text (`pages` mode), under `table-builder.pager.*`. */
export const PAGER_MESSAGES = {
  "table-builder.pager.label": "Pagination",
  "table-builder.pager.range": "{from}–{to} of {total}",
  "table-builder.pager.rows": "{count} rows",
  "table-builder.pager.size": "Rows per page",
  "table-builder.pager.page": "Page {page}/{pages}",
  "table-builder.pager.first": "First page",
  "table-builder.pager.previous": "Previous page",
  "table-builder.pager.next": "Next page",
  "table-builder.pager.last": "Last page",
  "table-builder.pager.loading": "Loading…",
} as const satisfies Readonly<Record<`table-builder.${string}`, string>>;
