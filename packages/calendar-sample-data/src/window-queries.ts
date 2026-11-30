import type {
  CalendarEventInput,
  TimelineWindow,
  WindowCoverage,
  WindowCoverageByKey,
} from "@omnisuite/calendar-core";
import { intersectsWindow } from "@omnisuite/calendar-core";
import { QueryClient, QueryObserver, type Query } from "@tanstack/query-core";

// The calendar never fetches, caches or retries. This file is the application's side of that
// bargain, on TanStack Query: one query per window in a `QueryClient`, shared by however many
// consumers observe it, and cancelled only when nobody observes it any more. The calendar only
// sees `observe` (as `onLoadWindow`) and `coverage`.

/** Loads the events of a window. Reject with an `AbortError` or ignore `signal` to be cancelled. */
export type FetchWindow<TEvent> = (
  window: TimelineWindow,
  signal: AbortSignal,
) => Promise<readonly TEvent[]>;

export interface WindowQueriesSnapshot<TEvent> {
  /** What is known about each window, for the calendar's `loading.coverage`. */
  readonly coverage: WindowCoverageByKey;
  /** Every event loaded so far, from every window, so none disappears while another loads. */
  readonly events: readonly TEvent[];
}

export interface WindowQueries<TEvent> {
  /**
   * Starts, or joins, the query for a window, and returns a function that stops observing it.
   * Pass it to the calendar as `onLoadWindow`. A failed query is started again only on `retry`.
   */
  observe(window: TimelineWindow, context: { readonly retry: boolean }): () => void;
  /** Replaces a loaded event, such as one that the viewer has moved and the application accepted. */
  update(event: TEvent): void;
  subscribe(listener: () => void): () => void;
  getSnapshot(): WindowQueriesSnapshot<TEvent>;
}

const scope = "calendar-window";

// Numbers each result, so a change is told from none without comparing what was loaded. Two
// results can arrive in the same millisecond, so the time a query was updated does not do.
const versions = new WeakMap<object, number>();
let lastVersion = 0;
const versionOf = (value: unknown) => {
  if (typeof value !== "object" || value === null) return String(value);
  if (!versions.has(value)) versions.set(value, ++lastVersion);
  return versions.get(value)!;
};

/** What a query says about its window; nothing for one that was cancelled before it answered. */
const coverageOf = (query: Query): WindowCoverage | undefined => {
  const { state } = query;
  if (state.fetchStatus === "fetching" && state.data === undefined) return { status: "pending" };
  if (state.status === "error") return { status: "failed", error: state.error };
  if (state.status === "success")
    return { status: (state.data as readonly unknown[]).length === 0 ? "loaded-empty" : "loaded" };
  return undefined;
};

/**
 * The windows of one calendar as TanStack queries. Give it the application's own `QueryClient`
 * to share its cache and its devtools; by default each calendar gets a client of its own. A
 * window is fetched once and kept: it is neither stale nor collected, and never retried by
 * itself, since the calendar says when to retry.
 */
export function createWindowQueries<TEvent extends { readonly id: string }>(
  fetchWindow: FetchWindow<TEvent>,
  client: QueryClient = new QueryClient(),
): WindowQueries<TEvent> {
  const cache = client.getQueryCache();
  const listeners = new Set<() => void>();
  let snapshot: WindowQueriesSnapshot<TEvent> = { coverage: {}, events: [] };
  let published = "";

  // The cache reports more than changes what the calendar reads, such as an observer joining a
  // loaded window, so the snapshot is replaced only when what it is made of differs.
  const publish = () => {
    const queries = cache.findAll({ queryKey: [scope] });
    const signature = queries
      .map(({ queryHash, state }) =>
        [
          queryHash,
          state.status,
          state.fetchStatus,
          versionOf(state.data),
          versionOf(state.error),
        ].join(),
      )
      .join("|");
    if (signature === published) return;
    published = signature;
    const byId = new Map<string, TEvent>();
    const coverage: Record<string, WindowCoverage> = {};
    for (const query of queries) {
      const known = coverageOf(query);
      if (known) coverage[query.queryKey[1] as string] = known;
      for (const event of (query.state.data as readonly TEvent[] | undefined) ?? [])
        byId.set(event.id, event);
    }
    snapshot = { coverage, events: [...byId.values()] };
    for (const listener of listeners) listener();
  };
  cache.subscribe(publish);

  return {
    observe(window, { retry }) {
      const observer = new QueryObserver<readonly TEvent[]>(client, {
        queryKey: [scope, window.key],
        // Reading `signal` is what lets the query be cancelled when its last observer leaves.
        queryFn: ({ signal }) => fetchWindow(window, signal),
        retry: false,
        retryOnMount: false,
        staleTime: Infinity,
        gcTime: Infinity,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
      });
      const failed = observer.getCurrentResult().isError;
      const unsubscribe = observer.subscribe(() => {});
      if (retry && failed) void observer.refetch();
      publish();
      let released = false;
      return () => {
        if (released) return;
        released = true;
        // Other observers share the request. Only the last one to leave cancels it, and a
        // cancelled request leaves no trace: it is not reported as a failure.
        unsubscribe();
        publish();
      };
    },
    update(event) {
      client.setQueriesData<readonly TEvent[]>({ queryKey: [scope] }, (events) =>
        events?.map((loaded) => (loaded.id === event.id ? event : loaded)),
      );
      publish();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => snapshot,
  };
}

/**
 * A stand-in for a server: the events of `events` that intersect the window, including those
 * that start before it, on the resources it covers, after `delayMs`. A window whose range starts
 * at or after `failUntilRetry` fails on its first request, so that retrying can be tried.
 */
export function createSampleFetch<TEvent extends CalendarEventInput>(
  events: readonly TEvent[],
  { delayMs = 300, failUntilRetry }: { delayMs?: number; failUntilRetry?: string } = {},
): FetchWindow<TEvent> {
  const failed = new Set<string>();
  return (window, signal) =>
    new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (
          failUntilRetry !== undefined &&
          window.range.start >= failUntilRetry &&
          !failed.has(window.key)
        ) {
          failed.add(window.key);
          reject(new Error("The server could not be reached."));
          return;
        }
        resolve(
          events.filter(
            (event) =>
              intersectsWindow(window, event) &&
              event.resourceIds.some((id) => window.resourceScope.includes(id)),
          ),
        );
      }, delayMs);
      signal.addEventListener("abort", () => {
        clearTimeout(timer);
        reject(new DOMException("Aborted", "AbortError"));
      });
    });
}
