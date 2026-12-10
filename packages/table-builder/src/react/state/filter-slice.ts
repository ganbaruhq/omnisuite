import * as React from "react";
import type { TableConfig } from "../../core/config.ts";
import { kindOf } from "../../core/filters/registry.ts";
import type { FilterField, FilterValues } from "../../core/filters/types.ts";
import { clearFilter, resetFilters, setFilter } from "../../core/transitions/filters.ts";
import type { TableStore } from "./store.ts";

type FieldName<C> = Extract<keyof FilterValues<C>, string>;

/** The filter set and its changes, which apply at once (no draft, no Apply step). */
export interface FilterSlice<C extends TableConfig = TableConfig> {
  readonly fields: readonly FilterField[];
  readonly values: FilterValues<C>;
  /** Sets a field, sanitized; `undefined` unsets it or returns it to its default. */
  set<N extends FieldName<C>>(name: N, value: FilterValues<C>[N] | undefined): void;
  clear(name: FieldName<C>): void;
  /** Returns every field to its default. */
  reset(): void;
}

export function useFilterSlice<C extends TableConfig>(store: TableStore<C>): FilterSlice<C> {
  const { apply, config, state } = store;
  return React.useMemo(() => {
    const fields = config.filters ?? [];
    // Typed text reaches the URL after the debounce; everything else at once.
    const debounce = (name: string) => {
      const field = fields.find((candidate) => candidate.name === name);
      return field !== undefined && kindOf(field).debounceUrl === true;
    };
    return {
      fields,
      values: state.filters,
      set: (name, value) =>
        apply((current) => setFilter(config, current, name, value), { debounce: debounce(name) }),
      clear: (name) => apply((current) => clearFilter(config, current, name)),
      reset: () => apply((current) => resetFilters(config, current)),
    };
  }, [apply, config, state.filters]);
}
