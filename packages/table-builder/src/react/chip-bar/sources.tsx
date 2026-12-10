import * as React from "react";
import type { LookupField, LookupSearch, LookupSource } from "../../core/filters/kinds/lookup.ts";
import type { OptionsField, OptionsSource } from "../../core/filters/kinds/options.ts";
import type { AnyFilterSources } from "../../core/filters/sources.ts";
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
    function given<S>(name: string, missing: S): S {
      const source = sources[name] as S | undefined;
      if (source !== undefined) return source;
      warnMissing(name);
      return missing;
    }
    return {
      lookup: (field) => given(field.name, MISSING_LOOKUP),
      options: (field) =>
        field.options === undefined
          ? given(field.name, MISSING_OPTIONS)
          : { status: "ok", options: field.options },
    };
  }, [sources]);
}
