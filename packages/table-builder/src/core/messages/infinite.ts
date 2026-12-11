/** Infinite scroll's English text, under `table-builder.infinite.*`. */
export const INFINITE_MESSAGES = {
  "table-builder.infinite.loadMore": "Load more",
  "table-builder.infinite.loadEarlier": "Load earlier rows",
  "table-builder.infinite.loading": "Loading…",
  "table-builder.infinite.shown": "Showing {count} of {total}",
  "table-builder.infinite.shownNoTotal": "Showing {count}",
  "table-builder.infinite.end": "End of list",
  "table-builder.infinite.failed": "Couldn't load the rows.",
} as const satisfies Readonly<Record<`table-builder.${string}`, string>>;
