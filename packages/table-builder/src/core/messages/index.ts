import { COLUMNS_MESSAGES } from "./columns.ts";
import { FILTER_MESSAGES } from "./filters.ts";
import { INFINITE_MESSAGES } from "./infinite.ts";

/** The kit's English text by key. Each feature adds its own file and one spread here. */
export const DEFAULT_MESSAGES: Readonly<Record<string, string>> = {
  ...COLUMNS_MESSAGES,
  ...FILTER_MESSAGES,
  ...INFINITE_MESSAGES,
};
