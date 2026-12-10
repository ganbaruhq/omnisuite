import { FILTER_MESSAGES } from "./filters.ts";

/** The kit's English text by key. Each feature adds its own file and one spread here. */
export const DEFAULT_MESSAGES: Readonly<Record<string, string>> = {
  ...FILTER_MESSAGES,
};
