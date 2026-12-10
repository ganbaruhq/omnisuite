import { COLUMNS_MESSAGES } from "./columns.ts";
import { FILTER_MESSAGES } from "./filters.ts";
import { PAGER_MESSAGES } from "./pager.ts";

/** The kit's English text by key. Each feature adds its own file and one spread here. */
export const DEFAULT_MESSAGES: Readonly<Record<string, string>> = {
  ...COLUMNS_MESSAGES,
  ...FILTER_MESSAGES,
  ...PAGER_MESSAGES,
};
