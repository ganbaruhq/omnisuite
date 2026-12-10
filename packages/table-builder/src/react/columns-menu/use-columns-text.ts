import { COLUMNS_MESSAGES } from "../../core/messages/columns.ts";

type ColumnsMessageKey = keyof typeof COLUMNS_MESSAGES;

/** The "Columns" menu's kit text, by its `table-builder.columns.*` key. */
export function useColumnsText(): (key: ColumnsMessageKey) => string {
  return (key) => COLUMNS_MESSAGES[key];
}
