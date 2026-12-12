import type { Message } from "../../message.ts";
import type { FilterKind } from "../kind.ts";
import type { SourceStatus } from "../sources.ts";
import type { FilterFieldBase } from "../types.ts";
import { lookupChipLabel } from "./lookup-label.ts";

/** The kit's lookup defaults: wait this long after typing, and search from this many characters. */
export const LOOKUP_DEBOUNCE_MS = 300;
export const LOOKUP_MIN_LENGTH = 2;

/**
 * One value picked from an asynchronous search, such as a person from a directory, or several
 * with `multiple`. The page passes the search through `sources`.
 */
export interface LookupField extends FilterFieldBase<"lookup"> {
  /** `eq` for one value; `in` (the default with `multiple`) for several. */
  readonly operator?: "eq" | "in";
  /** Pick any number of results; the editor stays open and the value is a list. */
  readonly multiple?: boolean;
  /** With `multiple`, the most values a viewer may pick. */
  readonly max?: number;
  readonly placeholder?: Message;
  /** How long typing must pause before a search, in milliseconds. Default 300. */
  readonly debounceMs?: number;
  /** The fewest characters a search takes. Default 2. */
  readonly minLength?: number;
  /** Rejects a value from the URL or a paste that can't be one, such as a malformed id. */
  readonly isValid?: (value: string) => boolean;
  readonly default?: string | readonly string[];
}

/** One search result. `value` is what the filter holds; `label` is what the chip shows. */
export interface LookupItem {
  readonly value: string;
  readonly label: string;
  /** A second line, such as an email address. */
  readonly detail?: string;
}

export interface LookupSearch {
  readonly items: readonly LookupItem[];
  /** The search found more than it returned. */
  readonly hasMore: boolean;
  readonly status: SourceStatus;
  /** A more specific failure message from the source. */
  readonly message?: string;
}

/** The label the page knows for a value, such as a name from its own cache. */
export interface LookupLabel {
  readonly status: SourceStatus;
  readonly label?: string;
}

/** What a page passes for a lookup field. */
export interface LookupSource {
  /**
   * A React hook: the results for the typed text. The kit debounces it and, while the text is
   * shorter than the field's `minLength`, passes `""`, for which it should search nothing.
   */
  useSearch(typed: string): LookupSearch;
  /** The label of a set value, for its chip. */
  selectedLabel(value: string): LookupLabel;
  /** The value typed text stands for as it is, such as a pasted id, shown as its own row. */
  typedValue?(text: string): string | undefined;
}

/**
 * A lookup's value: a list for a `multiple` field, one value otherwise, and either while the
 * field's type is not known.
 */
export type LookupValue<F> = F extends { readonly multiple: true }
  ? readonly string[]
  : "multiple" extends keyof F
    ? F extends { readonly multiple?: false }
      ? string
      : string | readonly string[]
    : string;

declare module "../types.ts" {
  interface FilterKindMap {
    lookup: LookupField;
  }
  interface FilterValueMap<F> {
    lookup: LookupValue<F>;
  }
}

declare module "../sources.ts" {
  interface FilterSourceMap<F> {
    lookup: LookupSource;
  }
}

/** One value from the URL or an editor, trimmed, or `undefined` when it is blank or invalid. */
function sanitizeOne(field: LookupField, raw: unknown): string | undefined {
  if (typeof raw !== "string" || raw.trim() === "") return undefined;
  const value = raw.trim();
  return field.isValid === undefined || field.isValid(value) ? value : undefined;
}

/** De-duplicated valid values, in the order given, at most `max`; nothing left is unset. */
function sanitizeMany(field: LookupField, raw: unknown): readonly string[] | undefined {
  const values = (Array.isArray(raw) ? raw : [raw]).flatMap(
    (item: unknown) => sanitizeOne(field, item) ?? [],
  );
  const unique = [...new Set(values)].slice(0, field.max ?? Infinity);
  return unique.length === 0 ? undefined : unique;
}

export const lookupKind: FilterKind<LookupField, string | readonly string[]> = {
  operators: ["eq", "in"],
  defaultOperator: (field) => (field.multiple === true ? "in" : "eq"),
  sanitize: (field, raw) =>
    field.multiple === true
      ? sanitizeMany(field, raw)
      : Array.isArray(raw)
        ? undefined
        : sanitizeOne(field, raw),
  encode: (_field, value) => value,
  label: (field, value, { text, source, recall }) => {
    const values = typeof value === "string" ? [value] : value;
    const [first = ""] = values;
    const label = lookupChipLabel(
      source(field)?.selectedLabel(first) ?? { status: "failed" },
      recall(field.name, first),
      first,
      text("table-builder.lookup.labelLoading"),
    );
    return values.length > 1
      ? { text: text("table-builder.filter.more", { first: label.text, count: values.length - 1 }) }
      : label;
  },
};
