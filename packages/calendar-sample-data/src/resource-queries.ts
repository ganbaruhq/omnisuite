import type {
  CalendarNodeInput,
  ResourceCoverageByScope,
  ResourceRequest,
  ScopeCoverage,
} from "@omnisuite/calendar-core";
import {
  InfiniteQueryObserver,
  QueryClient,
  type InfiniteData,
  type Query,
} from "@tanstack/query-core";

// Like `window-queries.ts`, this is the application's side of the bargain, on TanStack Query:
// each scope is one infinite query, whose pages are the pages the calendar asks for as the
// viewer scrolls or expands. The calendar names a scope and hands back the cursor it was given;
// the cache, the cursor of each scope and the one request per scope live in the `QueryClient`.
// A response for a branch the viewer has collapsed is not thrown away: it fills the cache, so
// opening the branch again is instant, and it never touches what the calendar shows.

/** One page of a scope. A page without `nextCursor` is the last one. */
export interface ResourcePage {
  readonly resources: readonly CalendarNodeInput[];
  /** Opaque to the calendar; whatever this application needs to ask for the page after. */
  readonly nextCursor?: unknown;
}

/** Loads one page of the top level (`parentId` null) or of one parent's children. */
export type FetchResources = (request: {
  readonly parentId: string | null;
  readonly cursor: unknown;
}) => Promise<ResourcePage>;

export interface ResourceQueriesSnapshot {
  /** What is known about each scope, for the calendar's `resourceLoading.coverage`. */
  readonly coverage: ResourceCoverageByScope;
  /** Every resource loaded so far, from every scope, so none disappears while another loads. */
  readonly resources: readonly CalendarNodeInput[];
}

export interface ResourceQueries {
  /**
   * Starts, or joins, the request for a page and returns a function that stops observing it. Pass
   * it to the calendar as `resourceLoading.onLoad`. A failed page is requested again only on `retry`.
   */
  observe(request: ResourceRequest, context: { readonly retry: boolean }): () => void;
  subscribe(listener: () => void): () => void;
  getSnapshot(): ResourceQueriesSnapshot;
}

type Pages = InfiniteData<ResourcePage, unknown>;

const scopeKey = "calendar-resources";

// Numbers each result, so a change is told from none without comparing what was loaded. Two
// results can arrive in the same millisecond, so the time a query was updated does not do.
const versions = new WeakMap<object, number>();
let lastVersion = 0;
const versionOf = (value: unknown) => {
  if (typeof value !== "object" || value === null) return String(value);
  if (!versions.has(value)) versions.set(value, ++lastVersion);
  return versions.get(value)!;
};
const cursorKeyOf = (cursor: unknown) => JSON.stringify(cursor ?? null);
const pagesOf = (query: Query) => (query.state.data as Pages | undefined)?.pages ?? [];
/** The cursor of the page a scope waits for: none for the first, or what its last page named. */
const nextCursorOf = (pages: readonly ResourcePage[]) => pages.at(-1)?.nextCursor;

/** What a query says about its scope; nothing before its first page has been asked for. */
const coverageOf = (query: Query): ScopeCoverage | undefined => {
  const { state } = query;
  const pages = pagesOf(query);
  const cursor = nextCursorOf(pages);
  const hasMore = cursor !== undefined;
  if (state.fetchStatus === "fetching")
    // The page before keeps its cursor and `hasMore`, so the end of the list is still known.
    return { status: "pending", ...(pages.length > 0 && { hasMore, cursor }) };
  if (state.status === "error")
    return { status: "failed", error: state.error, hasMore: true, cursor };
  if (state.status !== "success") return undefined;
  return pages.every((page) => page.resources.length === 0)
    ? { status: "loaded-empty" }
    : { status: "loaded", hasMore, ...(hasMore && { cursor }) };
};

/**
 * The scopes of one calendar as TanStack infinite queries. Give it the application's own
 * `QueryClient` to share its cache; by default each calendar gets a client of its own. Pages are
 * fetched only when the calendar asks: they are neither stale nor collected, and never retried
 * by themselves.
 */
export function createResourceQueries(
  fetchResources: FetchResources,
  client: QueryClient = new QueryClient(),
): ResourceQueries {
  const cache = client.getQueryCache();
  const listeners = new Set<() => void>();
  const observers = new Map<string, InfiniteQueryObserver<ResourcePage, Error, Pages>>();
  let snapshot: ResourceQueriesSnapshot = { coverage: {}, resources: [] };
  let published = "";

  const publish = () => {
    const queries = cache.findAll({ queryKey: [scopeKey] });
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
    const coverage: Record<string, ScopeCoverage> = {};
    const byId = new Map<string, CalendarNodeInput>();
    for (const query of queries) {
      const known = coverageOf(query);
      if (known) coverage[query.queryKey[1] as string] = known;
      for (const page of pagesOf(query))
        for (const resource of page.resources) byId.set(resource.id, resource);
    }
    snapshot = { coverage, resources: [...byId.values()] };
    for (const listener of listeners) listener();
  };
  cache.subscribe(publish);

  /** The one observer of a scope. It stays subscribed, so a request outlives who asked for it. */
  const observerOf = ({ scope }: ResourceRequest) => {
    const known = observers.get(scope.key);
    if (known) return known;
    const observer = new InfiniteQueryObserver<ResourcePage, Error, Pages>(client, {
      queryKey: [scopeKey, scope.key],
      queryFn: ({ pageParam }) => fetchResources({ parentId: scope.parentId, cursor: pageParam }),
      initialPageParam: undefined as unknown,
      getNextPageParam: (lastPage) => lastPage.nextCursor,
      // Pages are fetched when the calendar asks for them, not when the observer mounts.
      enabled: false,
      retry: false,
      staleTime: Infinity,
      gcTime: Infinity,
    });
    observer.subscribe(() => {});
    observers.set(scope.key, observer);
    return observer;
  };

  return {
    observe(request) {
      const observer = observerOf(request);
      const result = observer.getCurrentResult();
      const pages = result.data?.pages ?? [];
      // The page this scope is waiting for: the first, or the one its last page names. A request
      // for any other page is a second timeline asking for what the first already loaded.
      if (!result.isFetching && cursorKeyOf(request.cursor) === cursorKeyOf(nextCursorOf(pages))) {
        // A failed page is the next page still, so asking again is the retry.
        void (pages.length === 0 ? observer.refetch() : observer.fetchNextPage());
        publish();
      }
      // The request keeps running with no observer left: a collapsed branch fills the cache.
      return () => {};
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => snapshot,
  };
}

/**
 * A stand-in for a server: the nodes whose `parentId` is the one asked for, in pages of
 * `pageSize`, after `delayMs`. The cursor is a string the calendar cannot read. A scope listed in
 * `failFirst` fails on its first request, so that retrying can be tried.
 */
export function createSampleResourceFetch(
  nodes: readonly CalendarNodeInput[],
  {
    pageSize = 5,
    delayMs = 300,
    failFirst = [],
  }: { pageSize?: number; delayMs?: number; failFirst?: readonly (string | null)[] } = {},
): FetchResources {
  const failed = new Set<string | null>();
  return ({ parentId, cursor }) =>
    new Promise((resolve, reject) => {
      setTimeout(() => {
        if (failFirst.includes(parentId) && !failed.has(parentId)) {
          failed.add(parentId);
          reject(new Error("The server could not be reached."));
          return;
        }
        const scoped = nodes.filter((node) => (node.parentId ?? null) === parentId);
        const start = typeof cursor === "string" ? Number(atob(cursor).replace("offset:", "")) : 0;
        const end = start + pageSize;
        resolve({
          resources: scoped.slice(start, end),
          nextCursor: end < scoped.length ? btoa(`offset:${end}`) : undefined,
        });
      }, delayMs);
    });
}
