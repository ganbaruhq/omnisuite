/** The filter bar's English text, under `table-builder.filter.*`, `.text.*` and `.options.*`. */
export const FILTER_MESSAGES = {
  "table-builder.filter.bar": "Filters",
  "table-builder.filter.add": "Filter",
  "table-builder.filter.addMenu": "Add filter",
  "table-builder.filter.searchFields": "Filter by…",
  "table-builder.filter.fieldList": "Filter fields",
  "table-builder.filter.noFields": "No matching fields.",
  "table-builder.filter.edit": "{label}: {value}",
  "table-builder.filter.remove": "Remove {label} filter",
  "table-builder.filter.clear": "Clear filter",
  "table-builder.filter.reset": "Reset",
  "table-builder.filter.more": "{first} +{count}",
  "table-builder.text.apply": "Apply “{text}”",
  "table-builder.text.hint": "Type a value and press Enter",
  "table-builder.options.search": "Search {label}",
  "table-builder.options.noResults": "No results.",
} as const satisfies Readonly<Record<`table-builder.${string}`, string>>;
