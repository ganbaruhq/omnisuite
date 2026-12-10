import type { UrlSection } from "./section.ts";

const toPage = (raw: unknown): number | undefined => {
  const page = typeof raw === "string" && raw.trim() !== "" ? Number(raw) : raw;
  return typeof page === "number" && Number.isInteger(page) && page >= 1 ? page : undefined;
};

/**
 * `page` (from 1) for a page/size API, `cursor` (opaque) for a cursor API. Page 1 and the first
 * cursor are left out.
 */
export const pagingSection: UrlSection = {
  keys: ["page", "cursor"],
  parse: (_config, raw, state) => {
    if (state.page.kind === "page") {
      return { ...state, page: { ...state.page, page: toPage(raw.page) ?? 1 } };
    }
    const { size } = state.page;
    const cursor = typeof raw.cursor === "string" && raw.cursor !== "" ? raw.cursor : undefined;
    return {
      ...state,
      page: cursor === undefined ? { kind: "cursor", size } : { kind: "cursor", cursor, size },
    };
  },
  write: (_config, { page }) => {
    if (page.kind === "page") return page.page > 1 ? { page: page.page } : {};
    return page.cursor === undefined ? {} : { cursor: page.cursor };
  },
};
