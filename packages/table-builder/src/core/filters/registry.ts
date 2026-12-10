import type { FilterKind } from "./kind.ts";
import { dateRangeKind } from "./kinds/date-range.ts";
import { lookupKind } from "./kinds/lookup.ts";
import { optionsKind } from "./kinds/options.ts";
import { textKind } from "./kinds/text.ts";
import type { FilterField, FilterKindMap, FilterKindName, FilterValueOf } from "./types.ts";

/** Every filter kind, by name. A new kind adds one entry here. */
export const KINDS: {
  readonly [K in FilterKindName]: FilterKind<FilterKindMap[K], FilterValueOf<FilterKindMap[K]>>;
} = {
  dateRange: dateRangeKind,
  lookup: lookupKind,
  options: optionsKind,
  text: textKind,
};

/** The kind behind a field, typed loosely for code that handles every kind alike. */
export const kindOf = (field: FilterField): FilterKind<FilterField, unknown> =>
  KINDS[field.kind] as unknown as FilterKind<FilterField, unknown>;
