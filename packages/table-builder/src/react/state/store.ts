import * as React from "react";
import type { TableConfig } from "../../core/config.ts";
import type { TableState, Transition } from "../../core/state.ts";
import { parseTableSearch, toTableSearch } from "../../core/url/search.ts";
import type { TableSearch } from "../../core/url/section.ts";

/**
 * The page's router, as the table sees it. The kit imports no router: the page passes its
 * current search and a `navigate` that writes the table's keys.
 */
export interface TableLocation {
  /** The router's current search object; the page's own keys may sit beside the table's. */
  readonly search: unknown;
  /**
   * Writes the table's part of the search. The page keeps its own keys and drops the table's
   * previous ones (`TABLE_SEARCH_KEYS`) before adding these.
   */
  navigate(search: TableSearch, options: { readonly replace: boolean }): void;
}

export interface TableStoreOptions {
  /** How long typed text waits before it reaches the URL, in ms. Default 300. */
  readonly debounceMs?: number;
}

/** The one state every slice reads and changes. */
export interface TableStore<C extends TableConfig> {
  readonly config: C;
  readonly state: TableState<C>;
  /**
   * Applies a transition at once, and writes the URL now or, with `debounce`, after the
   * debounce. A transition that returns the same state does nothing.
   */
  apply(
    update: (state: TableState<C>) => Transition<C>,
    options?: { readonly debounce?: boolean },
  ): void;
}

const searchKey = (search: TableSearch) => JSON.stringify(search);

export function useTableStore<C extends TableConfig>(
  config: C,
  location: TableLocation,
  { debounceMs = 300 }: TableStoreOptions = {},
): TableStore<C> {
  const [state, setState] = React.useState(() => parseTableSearch(config, location.search));
  const latest = React.useRef(state);
  const navigate = React.useRef(location.navigate);
  navigate.current = location.navigate;
  // What the URL holds, or will once the pending write lands.
  const written = React.useRef(searchKey(toTableSearch(config, state)));
  const pending = React.useRef<{ timer: ReturnType<typeof setTimeout>; push: boolean }>(undefined);

  const cancel = React.useCallback(() => {
    if (pending.current !== undefined) clearTimeout(pending.current.timer);
    pending.current = undefined;
  }, []);

  const write = React.useCallback(
    (push: boolean) => {
      cancel();
      const search = toTableSearch(config, latest.current);
      const key = searchKey(search);
      if (key === written.current) return;
      written.current = key;
      navigate.current(search, { replace: !push });
    },
    [cancel, config],
  );

  // The URL changed under the table (back, forward, a link): adopt it, dropping a pending write.
  const incoming = searchKey(toTableSearch(config, parseTableSearch(config, location.search)));
  React.useEffect(() => {
    if (incoming === written.current) return;
    cancel();
    written.current = incoming;
    const next = parseTableSearch(config, JSON.parse(incoming));
    latest.current = next;
    setState(next);
  }, [cancel, config, incoming]);

  React.useEffect(() => cancel, [cancel]);

  const apply = React.useCallback<TableStore<C>["apply"]>(
    (update, options) => {
      const { state: next, history } = update(latest.current);
      if (next === latest.current) return;
      latest.current = next;
      setState(next);
      const push = history === "push" || pending.current?.push === true;
      if (options?.debounce !== true) return write(push);
      cancel();
      pending.current = { timer: setTimeout(() => write(push), debounceMs), push };
    },
    [cancel, debounceMs, write],
  );

  return { config, state, apply };
}
