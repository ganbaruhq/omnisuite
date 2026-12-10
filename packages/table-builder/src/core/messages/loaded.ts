/** The text of fields whose data the page loads: `table-builder.lookup.*` and loaded options. */
export const LOADED_MESSAGES = {
  "table-builder.options.loading": "Loading…",
  "table-builder.options.failed": "Couldn't load the list.",
  "table-builder.lookup.tooShort": "Type at least {min} characters.",
  "table-builder.lookup.loading": "Searching…",
  "table-builder.lookup.noResults": "No matches for “{query}”.",
  "table-builder.lookup.failed": "Search failed. Try again.",
  "table-builder.lookup.more": "Showing the first results. Type more to narrow.",
  "table-builder.lookup.typed": "Use “{value}”",
  "table-builder.lookup.labelLoading": "Loading…",
} as const satisfies Readonly<Record<`table-builder.${string}`, string>>;
