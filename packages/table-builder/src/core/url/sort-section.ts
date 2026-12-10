import { decodeSort, defaultSort, encodeSort, sameSort, sanitizeSort } from "../sort.ts";
import type { UrlSection } from "./section.ts";

/**
 * `sort`: ids joined by commas, `-` for descending (`-joined,name`). Ids that aren't sortable
 * columns are dropped, and with none left the default sort applies. The default is left out.
 */
export const sortSection: UrlSection = {
  keys: ["sort"],
  parse: (config, raw, state) => {
    const sort = sanitizeSort(config, decodeSort(raw.sort));
    return { ...state, sort: sort.length === 0 ? defaultSort(config) : sort };
  },
  write: (config, { sort }) =>
    sort.length === 0 || sameSort(sort, defaultSort(config)) ? {} : { sort: encodeSort(sort) },
};
