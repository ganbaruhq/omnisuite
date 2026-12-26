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
  "table-builder.columns.wrapLabel": "Wrap text in {label}",
  "table-builder.columns.wrap": "Wrap text",
  "table-builder.columns.noWrap": "Keep text on one line",
  "table-builder.columns.resetSizing": "Reset widths and wrapping",
  "table-builder.columns.resizing": "Resize columns",
  "table-builder.columns.fit": "Fit to content",
  "table-builder.columns.fitLabel": "Fit {label} to content",
  "table-builder.columns.unfit": "Stop fitting to content",
  "table-builder.columns.resize": "Resize {label}",
  "table-builder.columns.resizeHint":
    "Drag, or press the left and right arrow keys. Double-click or press Enter to fit the content.",
  "table-builder.columns.width": "{width} pixels",
} as const satisfies Readonly<Record<`table-builder.${string}`, string>>;
