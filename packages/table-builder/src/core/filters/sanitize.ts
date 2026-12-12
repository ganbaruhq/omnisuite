import type { TableConfig } from "../config.ts";
import { sameJson } from "../json.ts";
import { kindOf } from "./registry.ts";
import type { FilterField, FilterOperator, FilterValues } from "./types.ts";

/** A filter set before it is typed against one config: set fields only. */
export type AnyFilterValues = Readonly<Record<string, unknown>>;

/** The field's operator: its own choice, or its kind's default for it. */
export const operatorOf = (field: FilterField): FilterOperator => {
  const kind = kindOf(field);
  return field.operator ?? kind.defaultOperator?.(field) ?? kind.operators[0];
};

/** The field's default, cleaned, or `undefined` when it has none. */
export const defaultOf = (field: FilterField): unknown =>
  field.default === undefined ? undefined : kindOf(field).sanitize(field, field.default);

/** A raw value cleaned for the field. A field with a default falls back to it, never unset. */
export const sanitizeValue = (field: FilterField, raw: unknown): unknown =>
  kindOf(field).sanitize(field, raw) ?? defaultOf(field);

/** The value as the `filters` URL object holds it. */
export const encodeValue = (field: FilterField, value: unknown): unknown =>
  value === undefined ? undefined : kindOf(field).encode(field, value);

export const isAtDefault = (field: FilterField, value: unknown): boolean =>
  sameJson(encodeValue(field, value), encodeValue(field, defaultOf(field)));

const isRecord = (raw: unknown): raw is Readonly<Record<string, unknown>> =>
  typeof raw === "object" && raw !== null && !Array.isArray(raw);

/**
 * A raw filter object (from the URL, or anywhere) as the config's filter set: unknown fields and
 * values dropped, defaults filled in. It never throws.
 */
export function sanitizeFilters<C extends TableConfig>(config: C, raw: unknown): FilterValues<C> {
  const given = isRecord(raw) ? raw : {};
  const values: Record<string, unknown> = {};
  for (const field of config.filters ?? []) {
    const value = sanitizeValue(
      field,
      Object.hasOwn(given, field.name) ? given[field.name] : undefined,
    );
    if (value !== undefined) values[field.name] = value;
  }
  return values as FilterValues<C>;
}

/** The config's filter set with every field at its default. */
export const defaultFilters = <C extends TableConfig>(config: C): FilterValues<C> =>
  sanitizeFilters(config, {});
