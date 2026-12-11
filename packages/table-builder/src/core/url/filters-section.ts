import { encodeValue, isAtDefault, sanitizeFilters } from "../filters/sanitize.ts";
import type { UrlSection } from "./section.ts";

/** A router without JSON search parsing hands the object over still encoded. */
function decode(raw: unknown): unknown {
  if (typeof raw !== "string") return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

/** `filters`: one JSON object keyed by field name, fields at their default left out. */
export const filtersSection: UrlSection = {
  keys: ["filters"],
  parse: (config, raw, state) => ({
    ...state,
    filters: sanitizeFilters(config, decode(raw.filters)),
  }),
  write: (config, state) => {
    const filters: Record<string, unknown> = {};
    for (const field of config.filters ?? []) {
      const value = (state.filters as Readonly<Record<string, unknown>>)[field.name];
      if (value !== undefined && !isAtDefault(field, value)) {
        filters[field.name] = encodeValue(field, value);
      }
    }
    return Object.keys(filters).length === 0 ? {} : { filters };
  },
};
