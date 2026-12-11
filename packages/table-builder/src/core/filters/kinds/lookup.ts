import type { Message } from "../../message.ts";
import type { FilterKind } from "../kind.ts";
import type { SourceStatus } from "../sources.ts";
import type { FilterFieldBase } from "../types.ts";
import { lookupChipLabel } from "./lookup-label.ts";

/** The kit's lookup defaults: wait this long after typing, and search from this many characters. */
export const LOOKUP_DEBOUNCE_MS = 300;
export const LOOKUP_MIN_LENGTH = 2;

/**
 * One value picked from an asynchronous search, such as a person from a directory. The page
 * passes the search through `sources`.
 */
export interface LookupField extends FilterFieldBase<"lookup"> {
  readonly operator?: "eq";
  readonly placeholder?: Message;
  /** How long typing must pause before a search, in milliseconds. Default 300. */
  readonly debounceMs?: number;
  /** The fewest characters a search takes. Default 2. */
  readonly minLength?: number;
  /** Rejects a value from the URL or a paste that can't be one, such as a malformed id. */
  readonly isValid?: (value: string) => boolean;
  readonly default?: string;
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

declare module "../types.ts" {
  interface FilterKindMap {
    lookup: LookupField;
  }
  interface FilterValueMap<F> {
    lookup: string;
  }
}

declare module "../sources.ts" {
  interface FilterSourceMap<F> {
    lookup: LookupSource;
  }
}

export const lookupKind: FilterKind<LookupField, string> = {
  operators: ["eq"],
  sanitize: (field, raw) => {
    if (typeof raw !== "string" || raw.trim() === "") return undefined;
    const value = raw.trim();
    return field.isValid === undefined || field.isValid(value) ? value : undefined;
  },
  encode: (_field, value) => value,
  label: (field, value, { text, source, recall }) =>
    lookupChipLabel(
      source(field)?.selectedLabel(value) ?? { status: "failed" },
      recall(field.name, value),
      value,
      text("table-builder.lookup.labelLoading"),
    ),
};
