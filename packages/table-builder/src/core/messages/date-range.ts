/** The date range editor's English text, under `table-builder.dateRange.*`. */
export const DATE_RANGE_MESSAGES = {
  "table-builder.dateRange.presets": "Presets",
  "table-builder.dateRange.calendar": "Custom range",
  "table-builder.dateRange.previous": "Previous month",
  "table-builder.dateRange.next": "Next month",
} as const satisfies Readonly<Record<`table-builder.${string}`, string>>;
