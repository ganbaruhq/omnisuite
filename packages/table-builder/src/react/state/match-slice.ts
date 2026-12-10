import * as React from "react";
import { matchRows, unhandledFields, type FilterAdapter } from "../../core/adapter.ts";
import type { TableConfig } from "../../core/config.ts";
import type { TableRequest } from "../../core/request.ts";
import { devWarn } from "../dev.ts";
import type { TableStore } from "./store.ts";

export interface MatchOptions<C extends TableConfig, Row> {
  /**
   * The table's filter adapter. Its `match` filters the loaded rows through `match.rows`; a
   * declared field that neither `request` nor `match` reads gets a dev-time warning. Declare it
   * once, outside the component, so the matched rows are kept between renders.
   */
  readonly adapter?: FilterAdapter<C, Row>;
}

/** Applies the adapter's `match` to the rows the page has loaded. */
export interface MatchSlice<Row = unknown> {
  /**
   * The loaded rows that pass `match`; the same array when the adapter has none. The result is
   * kept while the rows and the filters stay the same, so it is safe to call on every render.
   */
  rows<R extends Row>(loaded: readonly R[]): readonly R[];
}

export function useMatchSlice<C extends TableConfig, Row>(
  store: TableStore<C>,
  request: TableRequest<C>,
  adapter: FilterAdapter<C, Row> | undefined,
): MatchSlice<Row> {
  const filters = store.state.filters;
  const lastLoaded = React.useRef<readonly Row[] | undefined>(undefined);

  const slice = React.useMemo<MatchSlice<Row>>(() => {
    const kept = new WeakMap<readonly Row[], readonly Row[]>();
    return {
      rows: <R extends Row>(loaded: readonly R[]) => {
        lastLoaded.current = loaded;
        if (adapter === undefined) return loaded;
        const cached = kept.get(loaded) as readonly R[] | undefined;
        if (cached !== undefined) return cached;
        const result = matchRows(adapter, loaded, filters);
        kept.set(loaded, result);
        return result;
      },
    };
  }, [adapter, filters]);

  // Once a judgement is possible (match needs a loaded row), warn about fields left unhandled.
  const checked = React.useRef(false);
  React.useEffect(() => {
    if (checked.current || adapter === undefined) return;
    const unread = unhandledFields(store.config, adapter, request, lastLoaded.current ?? []);
    if (unread === undefined) return;
    checked.current = true;
    if (unread.length === 0) return;
    const names = unread.map((name) => `"${name}"`).join(", ");
    devWarn(
      `unhandled-filter:${store.config.tableId ?? ""}:${unread.join(",")}`,
      `Filter field ${names} is read by neither the adapter's request nor its match, so it filters nothing.`,
    );
  });

  return slice;
}
