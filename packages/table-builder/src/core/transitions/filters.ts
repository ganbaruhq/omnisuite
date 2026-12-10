import type { TableConfig } from "../config.ts";
import { defaultFilters, encodeValue, sanitizeValue } from "../filters/sanitize.ts";
import type { FilterValues } from "../filters/types.ts";
import { sameJson } from "../json.ts";
import { firstPage } from "../paging.ts";
import type { TableState, Transition } from "../state.ts";

type FieldName<C> = Extract<keyof FilterValues<C>, string>;

/** A filter change replaces the history entry and goes back to page 1 or the first cursor. */
function withFilters<C extends TableConfig>(
  state: TableState<C>,
  filters: FilterValues<C>,
): Transition<C> {
  if (sameJson(filters, state.filters)) return { state, history: "replace" };
  return { state: { ...state, filters, page: firstPage(state.page) }, history: "replace" };
}

/**
 * Sets one field, sanitized. Nothing usable unsets it, or returns it to its default. An
 * undeclared field changes nothing.
 */
export function setFilter<C extends TableConfig, N extends FieldName<C>>(
  config: C,
  state: TableState<C>,
  name: N,
  value: FilterValues<C>[N] | undefined,
): Transition<C> {
  const field = config.filters?.find((candidate) => candidate.name === name);
  if (field === undefined) return { state, history: "replace" };
  const next: Record<string, unknown> = {};
  // Rebuild in declaration order, so equal sets serialize alike.
  for (const each of config.filters ?? []) {
    const current = each === field ? sanitizeValue(field, value) : state.filters[each.name as N];
    if (encodeValue(each, current) !== undefined) next[each.name] = current;
  }
  return withFilters(state, next as FilterValues<C>);
}

/** Unsets one field, or returns it to its default. */
export const clearFilter = <C extends TableConfig, N extends FieldName<C>>(
  config: C,
  state: TableState<C>,
  name: N,
): Transition<C> => setFilter(config, state, name, undefined);

/** Returns every field to its default. */
export const resetFilters = <C extends TableConfig>(
  config: C,
  state: TableState<C>,
): Transition<C> => withFilters(state, defaultFilters(config));
