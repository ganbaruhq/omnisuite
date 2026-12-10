import { cursorOf, cursorPage } from "../paging/cursor.ts";
import { numberFrom } from "./number.ts";
import { parsePageSize, writePageSize } from "./page-size.ts";
import type { UrlSection } from "./section.ts";

const toPage = (raw: unknown): number | undefined => {
  const page = numberFrom(raw);
  return page !== undefined && Number.isInteger(page) && page >= 1 ? page : undefined;
};

/**
 * `page` (from 1) for a page/size API, `cursor` (opaque) for a cursor API. Page 1 and the first
 * cursor are left out. `size` is a declared page size in `pages` mode, left out at the default.
 */
export const pagingSection: UrlSection = {
  keys: ["page", "cursor", "size"],
  parse: (config, raw, state) => {
    const size = parsePageSize(config, raw.size) ?? state.page.size;
    if (state.page.kind === "page") {
      return { ...state, page: { ...state.page, page: toPage(raw.page) ?? 1, size } };
    }
    const cursor = typeof raw.cursor === "string" ? cursorOf(raw.cursor) : undefined;
    return { ...state, page: cursorPage(size, cursor) };
  },
  write: (config, { page }) => {
    const size = writePageSize(config, page.size);
    if (page.kind === "page") return page.page > 1 ? { page: page.page, ...size } : size;
    return page.cursor === undefined ? size : { cursor: page.cursor, ...size };
  },
};
