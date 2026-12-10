import type { Message } from "../../message.ts";
import type { FilterKind } from "../kind.ts";
import type { FilterFieldBase } from "../types.ts";

/** One choice. Its `value` is what the API takes. */
export interface FilterOption<V extends string = string> {
  readonly value: V;
  readonly label: Message;
}

/** Pick any of a fixed list of options. */
export interface OptionsField extends FilterFieldBase<"options"> {
  readonly operator?: "in";
  readonly options: readonly FilterOption[];
  /** The most values a viewer may pick. */
  readonly max?: number;
  /** Show a search box. By default a list has one when it has more than 8 options. */
  readonly searchable?: boolean;
  readonly default?: readonly string[];
}

type OptionValue<F> = F extends { readonly options: readonly (infer O)[] }
  ? O extends { readonly value: infer V extends string }
    ? V
    : string
  : string;

declare module "../types.ts" {
  interface FilterValueMap<F> {
    options: readonly OptionValue<F>[];
  }
  interface FilterKindMap {
    options: OptionsField;
  }
}

/** The kit's searchable-list threshold for a fixed list. */
export const OPTIONS_SEARCH_THRESHOLD = 8;

export const isSearchable = (field: OptionsField) =>
  field.searchable ?? field.options.length > OPTIONS_SEARCH_THRESHOLD;

/** Known values only, de-duplicated, in the order given, at most `max`. */
function sanitizeFixed(field: OptionsField, raw: unknown): readonly string[] | undefined {
  const given = Array.isArray(raw) ? raw : [raw];
  const known = new Set(field.options.map((option) => option.value));
  const values = [
    ...new Set(given.filter((item): item is string => typeof item === "string" && known.has(item))),
  ].slice(0, field.max ?? Infinity);
  return values.length === 0 ? undefined : values;
}

export const optionsKind: FilterKind<OptionsField, readonly string[]> = {
  operators: ["in"],
  sanitize: sanitizeFixed,
  encode: (_field, value) => value,
  label: (field, value, { message, text }) => {
    const [first = ""] = value;
    const option = field.options.find((candidate) => candidate.value === first);
    const firstLabel = option === undefined ? first : message(option.label);
    return value.length > 1
      ? text("table-builder.filter.more", { first: firstLabel, count: value.length - 1 })
      : firstLabel;
  },
  queryField: (field, { message }) => ({
    valueEditorType: "multiselect",
    values: field.options.map((option) => ({ name: option.value, label: message(option.label) })),
  }),
};
