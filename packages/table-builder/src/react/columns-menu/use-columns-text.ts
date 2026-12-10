import type { COLUMNS_MESSAGES } from "../../core/messages/columns.ts";
import { useMessages } from "../provider.tsx";

type ColumnsMessageKey = keyof typeof COLUMNS_MESSAGES;

/** The "Columns" menu's kit text, by its `table-builder.columns.*` key. */
export function useColumnsText(): (key: ColumnsMessageKey) => string {
  return useMessages().text;
}
