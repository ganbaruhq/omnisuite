import * as React from "react";
import type { TableConfig } from "../../../core/config.ts";
import {
  failBatch,
  loadEarlier,
  loadMore,
  receiveBatch,
  retryBatch,
  startList,
  type Batch,
  type BatchEnd,
  type InfiniteList,
} from "../../../core/paging/infinite.ts";
import type { PageInput } from "../../../core/paging.ts";
import { toTableRequest, type TableRequest } from "../../../core/request.ts";
import type { TableState } from "../../../core/state.ts";
import { showBatch } from "../../../core/transitions/infinite.ts";
import type { MatchSlice } from "../match-slice.ts";
import type { TableStore } from "../store.ts";

/**
 * Fetches one batch: the page's API call for the request's filters, sort and page. The kit
 * aborts the signal when it no longer needs the answer.
 */
export type InfiniteLoad<C extends TableConfig, Row> = (
  request: TableRequest<C>,
  options: { readonly signal: AbortSignal },
) => Promise<Batch<Row>>;

/** Every batch an infinite table has loaded, and the ways to load more. */
export interface InfiniteSlice<Row> {
  /** Every loaded row that passes the adapter's `match`, in order. */
  readonly rows: readonly Row[];
  /** A page/size API's row count; a cursor API has none. */
  readonly total: number | undefined;
  /** Whether the first batch has arrived. */
  readonly loaded: boolean;
  readonly hasNext: boolean;
  /** Whether rows come before the first loaded page (opened from a mid-list link). */
  readonly hasEarlier: boolean;
  /** The batch on its way. */
  readonly loading: BatchEnd | undefined;
  /** The batch that failed; its rows are not shown, the rest stay. */
  readonly failed: BatchEnd | undefined;
  /** Loads the next batch, or retries it after a failure. The URL never changes. */
  loadMore(): void;
  /** Loads the batch before the rows and moves the URL's page back, replacing the entry. */
  loadEarlier(): void;
  /** Pass to DataTable.onFirstVisibleRowChange to replace the URL at batch boundaries. */
  readonly syncVisibleRow: (index: number) => void;
  /** Loads the failed batch again. */
  retry(): void;
}

const listKey = (state: TableState) => JSON.stringify([state.filters, state.sort]);

export interface InfinitePosition {
  /** Initial request for this list. A scroll write keeps this stable; a link or Back changes it. */
  readonly startPage: PageInput;
  readonly reportPage: (page: PageInput) => void;
}

export function useInfinitePosition<C extends TableConfig>({
  state,
  apply,
}: TableStore<C>): InfinitePosition {
  // The store preserves the exact page object we write. External links parse a new one.
  const written = React.useRef<{ page: PageInput; start: PageInput } | undefined>(undefined);
  const startPage = written.current?.page === state.page ? written.current.start : state.page;
  const reportPage = React.useCallback(
    (page: PageInput) => {
      apply((now) => {
        const change = showBatch(now, page);
        written.current = { page: change.state.page, start: startPage };
        return change;
      });
    },
    [apply, startPage],
  );
  return { startPage, reportPage };
}

/**
 * Infinite mode: keeps every loaded batch and appends the next one. An external URL change starts
 * a new list. Reporting the visible batch keeps the loaded rows and pending request. Its rows
 * go through `match`, so a server table and a browser-filtered one share this path. Without
 * `load`, it does nothing and returns `undefined`.
 */
export function useInfiniteSlice<C extends TableConfig, Row>(
  store: TableStore<C>,
  load: InfiniteLoad<C, Row> | undefined,
  match: MatchSlice<Row>,
  position: InfinitePosition,
): InfiniteSlice<Row> | undefined {
  const { state } = store;
  const ids = React.useRef(0);
  const nextId = React.useCallback(() => ++ids.current, []);
  const [list, setListState] = React.useState(() =>
    startList<Row>(listKey(state), state.page, nextId()),
  );
  const current = React.useRef(list);
  const setList = React.useCallback((next: InfiniteList<Row>) => {
    if (next === current.current) return;
    current.current = next;
    setListState(next);
  }, []);

  // The latest values for the request effect, which reruns only for a new pending batch.
  const latest = React.useRef({ state, load });
  latest.current = { state, load };

  const key = listKey(state);
  const { startPage, reportPage } = position;
  React.useLayoutEffect(() => {
    if (
      current.current.key === key &&
      current.current.pending?.page === startPage &&
      current.current.pending.end === "first"
    )
      return;
    setList(startList(key, startPage, nextId()));
  }, [key, startPage, nextId, setList]);

  const { pending } = list;
  const enabled = load !== undefined;
  React.useEffect(() => {
    const fetch = latest.current.load;
    if (pending === undefined || fetch === undefined) return;
    const controller = new AbortController();
    const request = { ...toTableRequest(latest.current.state, new Date()), page: pending.page };
    fetch(request, { signal: controller.signal }).then(
      (batch) => {
        if (controller.signal.aborted) return;
        const received = receiveBatch(current.current, pending.id, batch);
        if (received === current.current) return;
        setList(received);
        if (pending.end === "earlier") {
          reportPage(received.first);
        }
      },
      () => {
        if (!controller.signal.aborted) setList(failBatch(current.current, pending.id));
      },
    );
    return () => controller.abort();
  }, [pending, enabled, setList, reportPage]);

  const syncVisibleRow = React.useCallback(
    (index: number) => {
      if (list !== current.current || index < 0) return;
      for (const batch of list.batches) {
        const count = match.rows(batch.rows).length;
        if (index < count) {
          reportPage(batch.page);
          return;
        }
        index -= count;
      }
    },
    [list, match, reportPage],
  );

  const actions = React.useMemo(
    () => ({
      loadMore: () => setList(loadMore(current.current, nextId())),
      loadEarlier: () => setList(loadEarlier(current.current, nextId())),
      retry: () => setList(retryBatch(current.current, nextId())),
    }),
    [nextId, setList],
  );

  return React.useMemo(
    () =>
      enabled
        ? {
            rows: match.rows(list.rows),
            total: list.total,
            loaded: list.loaded,
            hasNext: list.hasNext,
            hasEarlier: list.hasEarlier,
            loading: list.pending?.end,
            failed: list.failed,
            syncVisibleRow,
            ...actions,
          }
        : undefined,
    [enabled, list, actions, match, syncVisibleRow],
  );
}
