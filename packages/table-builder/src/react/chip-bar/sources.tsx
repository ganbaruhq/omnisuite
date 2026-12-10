import * as React from "react";
import type { LookupField, LookupSearch, LookupSource } from "../../core/filters/kinds/lookup.ts";
import type { OptionsField, OptionsSource } from "../../core/filters/kinds/options.ts";
import type { AnyFilterSources, FilterSourceOf } from "../../core/filters/sources.ts";
import type { FilterField } from "../../core/filters/types.ts";
import { devWarn } from "../dev.ts";

const SourcesContext = React.createContext<AnyFilterSources>({});

/** Gives the bar's chips and editors the data the page loads, by field name. */
export function FilterSourcesProvider({
  sources,
  children,
}: {
  readonly sources: AnyFilterSources;
  readonly children?: React.ReactNode;
}) {
  return <SourcesContext.Provider value={sources}>{children}</SourcesContext.Provider>;
}

/** Each field's source, with a stand-in that fails (and a dev warning) where the page has none. */
export interface FieldSources {
  /** The page's source for a field that loads its data, or `undefined` when it passed none. */
  of<F extends FilterField>(field: F): FilterSourceOf<F> | undefined;
  lookup(field: LookupField): LookupSource;
  /** A fixed list counts as loaded. */
  options(field: OptionsField): OptionsSource;
}

const warnMissing = (name: string) =>
  devWarn(`source:${name}`, `Filter "${name}" loads its data, but the page passed no source.`);

const FAILED_SEARCH: LookupSearch = { items: [], hasMore: false, status: "failed" };
const MISSING_LOOKUP: LookupSource = {
  useSearch: () => FAILED_SEARCH,
  selectedLabel: () => ({ status: "failed" }),
};
const MISSING_OPTIONS: OptionsSource = { status: "failed", options: [] };

export function useFieldSources(): FieldSources {
  const sources = React.useContext(SourcesContext);
  return React.useMemo(() => {
    const of = <F extends FilterField>(field: F) => {
      const source = sources[field.name] as FilterSourceOf<F> | undefined;
      if (source === undefined) warnMissing(field.name);
      return source;
    };
    return {
      of,
      lookup: (field) => of(field) ?? MISSING_LOOKUP,
      options: (field) =>
        field.options === undefined
          ? (of(field) ?? MISSING_OPTIONS)
          : { status: "ok", options: field.options },
    };
  }, [sources]);
}
