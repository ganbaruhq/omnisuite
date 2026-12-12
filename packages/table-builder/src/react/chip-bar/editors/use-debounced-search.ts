import * as React from "react";
import type { LookupItem, LookupSource } from "../../../core/filters/kinds/lookup.ts";

/** What the lookup editor shows: one notice, and results only once they answer the typed text. */
export type SearchView =
  | { readonly phase: "tooShort" | "searching" }
  | { readonly phase: "failed"; readonly message?: string }
  | { readonly phase: "empty"; readonly query: string }
  | { readonly phase: "found"; readonly items: readonly LookupItem[]; readonly hasMore: boolean };

/** `value`, once it has stopped changing for `ms`. */
function useDebounced<T>(value: T, ms: number): T {
  const [settled, setSettled] = React.useState(value);
  React.useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

/**
 * Runs the page's search for typed text: once typing pauses for `debounceMs`, and only from
 * `minLength` characters (below it, the page's hook gets `""`).
 */
export function useDebouncedSearch(
  source: LookupSource,
  typed: string,
  { debounceMs, minLength }: { readonly debounceMs: number; readonly minLength: number },
): SearchView {
  const text = typed.trim();
  const settled = useDebounced(text, debounceMs);
  const long = settled.length >= minLength;
  const result = source.useSearch(long ? settled : "");
  if (text.length < minLength) return { phase: "tooShort" };
  if (settled !== text || result.status === "loading") return { phase: "searching" };
  if (result.status === "failed")
    return result.message === undefined
      ? { phase: "failed" }
      : { phase: "failed", message: result.message };
  if (result.items.length === 0) return { phase: "empty", query: settled };
  return { phase: "found", items: result.items, hasMore: result.hasMore };
}
