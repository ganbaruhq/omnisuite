import type { Message } from "../../message.ts";
import type { FilterKind } from "../kind.ts";
import type { SourceStatus } from "../sources.ts";
import type { FilterFieldBase } from "../types.ts";

/** One choice. Its `value` is what the API takes. */
export interface FilterOption<V extends string = string> {
  readonly value: V;
  readonly label: Message;
}

/**
 * Pick any of a list of options: a fixed list declared here, or, without `options`, a list the
 * page loads and passes through `sources`.
 */
export interface OptionsField extends FilterFieldBase<"options"> {
  readonly operator?: "in";
  /** The fixed list. Leave it out for a list the page loads. */
  readonly options?: readonly FilterOption[];
  /** The most values a viewer may pick. */
  readonly max?: number;
  /**
   * Show a search box. By default a fixed list has one when it has more than 8 options; a
   * loaded list always has one.
   */
  readonly searchable?: boolean;
  readonly default?: readonly string[];
}

type OptionValue<F> = F extends { readonly options: readonly (infer O)[] }
  ? O extends { readonly value: infer V extends string }
    ? V
    : string
  : string;

/** What a page passes for an options field it loads. Until it is `ok`, values show raw. */
export interface OptionsSource {
  readonly status: SourceStatus;
  readonly options: readonly FilterOption[];
}

declare module "../types.ts" {
  interface FilterValueMap<F> {
    options: readonly OptionValue<F>[];
  }
  interface FilterKindMap {
    options: OptionsField;
  }
}

declare module "../sources.ts" {
  interface FilterSourceMap<F> {
    options: F extends { readonly options: readonly unknown[] } ? never : OptionsSource;
  }
}

/** The kit's searchable-list threshold for a fixed list. */
export const OPTIONS_SEARCH_THRESHOLD = 8;

/** The field loads its list through `sources` rather than declaring one. */
export const isLoaded = (field: OptionsField): boolean => field.options === undefined;

export const isSearchable = (field: OptionsField): boolean =>
  field.options === undefined ||
  (field.searchable ?? field.options.length > OPTIONS_SEARCH_THRESHOLD);

const loadedOptions = (source: OptionsSource | undefined): readonly FilterOption[] =>
  source?.status === "ok" ? source.options : [];

const asList = (raw: unknown): readonly unknown[] => (Array.isArray(raw) ? raw : [raw]);

/** De-duplicated, in the order given, at most `max`; nothing left is unset. */
function picked(field: OptionsField, values: readonly string[]) {
  const unique = [...new Set(values)].slice(0, field.max ?? Infinity);
  return unique.length === 0 ? undefined : unique;
}

/** Known values only. */
function sanitizeFixed(field: OptionsField, options: readonly FilterOption[], raw: unknown) {
  const known = new Set(options.map((option) => option.value));
  return picked(
    field,
    asList(raw).filter((item): item is string => typeof item === "string" && known.has(item)),
  );
}

/** A loaded list can't check values before it loads: any non-blank text is kept, trimmed. */
const sanitizeLoaded = (field: OptionsField, raw: unknown) =>
  picked(
    field,
    asList(raw).flatMap((item) =>
      typeof item === "string" && item.trim() !== "" ? [item.trim()] : [],
    ),
  );

export const optionsKind: FilterKind<OptionsField, readonly string[]> = {
  operators: ["in"],
  sanitize: (field, raw) =>
    field.options === undefined
      ? sanitizeLoaded(field, raw)
      : sanitizeFixed(field, field.options, raw),
  encode: (_field, value) => value,
  label: (field, value, { message, text, source }) => {
    const [first = ""] = value;
    // A loaded list shows values raw until it is in.
    const options = field.options ?? loadedOptions(source(field));
    const option = options.find((candidate) => candidate.value === first);
    const firstLabel = option === undefined ? first : message(option.label);
    return value.length > 1
      ? text("table-builder.filter.more", { first: firstLabel, count: value.length - 1 })
      : firstLabel;
  },
  queryField: (field, { message }) =>
    field.options === undefined
      ? {}
      : {
          valueEditorType: "multiselect",
          values: field.options.map((option) => ({
            name: option.value,
            label: message(option.label),
          })),
        },
};
