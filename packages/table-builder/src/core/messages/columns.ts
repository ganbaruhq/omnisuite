/** The "Columns" menu's English text, under `table-builder.columns.*`. */
export const COLUMNS_MESSAGES = {
  "table-builder.columns.menu": "Columns",
  "table-builder.columns.borders": "Column borders",
  "table-builder.columns.manage": "Manage columns",
  "table-builder.columns.reset": "Reset column order",
  "table-builder.columns.pinLabel": "Pin {label}",
  "table-builder.columns.pin": "Pin to the left",
  "table-builder.columns.unpin": "Unpin",
  "table-builder.columns.move": "Move {label}",
  "table-builder.columns.instructions": "Use the up and down arrow keys to move the column.",
} as const satisfies Readonly<Record<`table-builder.${string}`, string>>;
