import { COLUMNS_MESSAGES } from "./columns.ts";
import { DATE_RANGE_MESSAGES } from "./date-range.ts";
import { FILTER_MESSAGES } from "./filters.ts";
import { INFINITE_MESSAGES } from "./infinite.ts";
import { LOADED_MESSAGES } from "./loaded.ts";
import { PAGER_MESSAGES } from "./pager.ts";

/** The kit's English text by key. Each feature adds its own file and one spread here. */
export const DEFAULT_MESSAGES: Readonly<Record<string, string>> = {
  ...COLUMNS_MESSAGES,
  ...DATE_RANGE_MESSAGES,
  ...FILTER_MESSAGES,
  ...INFINITE_MESSAGES,
  ...LOADED_MESSAGES,
  ...PAGER_MESSAGES,
};
