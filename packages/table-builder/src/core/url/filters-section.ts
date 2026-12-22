import { RESERVED_NAMES, type TableConfig } from "../config.ts";
import { parse, stringify } from "jsurl2";
import { encodeValue, isAtDefault, sanitizeFilters } from "../filters/sanitize.ts";
import type { RawSearch, UrlSection } from "./section.ts";

/** Accept router objects, legacy JSON and URL-decoded JSURL2 filter values. */
export function decodeTableFilters(raw: unknown): Record<string, unknown> | undefined {
  if (isFilterMap(raw)) return raw;
  if (typeof raw !== "string") return undefined;
  try {
    const compact = raw.startsWith("(");
    if (compact && !raw.endsWith(")~")) return undefined;
    const value: unknown = compact ? parse(raw) : JSON.parse(raw);
    // JSURL2 accepts incomplete input. Only accept the full form we write.
    if (compact && stringify(value) !== raw) return undefined;
    return isFilterMap(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

/** `filters`: one object keyed by field name, fields at their default left out. */
export const filtersSection: UrlSection = {
  keys: ["filters"],
  parse: (config, raw, state) => ({
    ...state,
    filters: sanitizeFilters(config, readFilters(config, raw)),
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

function isFilterMap(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readFilters(config: TableConfig, raw: RawSearch) {
  const filters = { ...decodeTableFilters(raw.filters) };
  for (const field of config.filters ?? []) {
    const key = field.name;
    if (!Object.hasOwn(raw, key) || filters[key] !== undefined) continue;
    const value = raw[key];
    if (field.kind === "dateRange" && typeof value === "string" && value.includes("~")) {
      const [from, to, ...extra] = value.split("~");
      if (!extra.length) filters[key] = { from, to };
    } else {
      filters[key] =
        typeof value === "number" || typeof value === "boolean" ? String(value) : value;
    }
  }
  return filters;
}

/** Preserve repeated fields until route validation can apply the table's field types. */
export function parseTableQuery(
  query: string,
  parseSearch: (query: string) => Record<string, unknown>,
) {
  const search = parseSearch(query);
  const params = new URLSearchParams(query);
  for (const key of new Set(params.keys())) {
    const values = params.getAll(key);
    if (values.length > 1 && !RESERVED_NAMES.includes(key) && key !== "__proto__")
      search[key] = values;
  }
  if (Object.hasOwn(search, "filters")) {
    const filters = decodeTableFilters(search.filters);
    if (filters) search.filters = filters;
    else delete search.filters;
  }
  return search;
}

export function stringifyTableSearch(
  search: RawSearch,
  serialize: (search: RawSearch) => string,
): string {
  const { filters, ...rest } = { ...search };
  if (
    typeof rest.view === "string" &&
    /^\d+$/.test(rest.view) &&
    String(Number(rest.view)) === rest.view
  ) {
    rest.view = Number(rest.view);
  }
  if (!isFilterMap(filters)) return serialize({ ...rest, filters });
  const params = new URLSearchParams();
  for (const key of Object.keys(filters).sort()) {
    const value = filters[key];
    if (value === undefined) continue;
    if (Object.hasOwn(rest, key)) return serialize(search);
    if (isFilterMap(value) && typeof value.from === "string" && typeof value.to === "string") {
      params.append(key, value.from + "~" + value.to);
    } else if (Array.isArray(value) && value.every((item) => typeof item === "string")) {
      for (const item of value) params.append(key, value.length === 1 ? scalar(item) : item);
    } else if (typeof value === "string") {
      // Protect text that JSON-aware routers would otherwise coerce.
      params.append(key, scalar(value));
    } else return serialize(search);
  }
  const query = serialize(rest);
  return params.size
    ? query + (query ? "&" : "?") + params.toString().replaceAll("%7E", "~")
    : query;
}

function scalar(value: string) {
  try {
    const parsed: unknown = JSON.parse(value);
    return typeof parsed === "number" && String(parsed) === value ? value : JSON.stringify(value);
  } catch {
    return value;
  }
}
