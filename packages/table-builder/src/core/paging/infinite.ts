import type { PageInput } from "../paging.ts";
import { cursorOf, cursorPage } from "./cursor.ts";

/** One batch as the page's API returned it. */
export interface Batch<Row> {
  readonly rows: readonly Row[];
  /** A page/size API's row count. Without it the list ends at a short page. */
  readonly total?: number | undefined;
  /** A cursor API's cursor for the batch after this one; none at the end. */
  readonly next?: string | null | undefined;
  /** A cursor API's cursor for the batch before this one; none at the start. */
  readonly previous?: string | null | undefined;
}

/** Which batch a load asks for: the opening one, the one after the rows, or the one before. */
export type BatchEnd = "first" | "more" | "earlier";

/** The batch the list waits for. `id` tells a current answer from a stale one. */
export interface PendingBatch {
  readonly id: number;
  readonly end: BatchEnd;
  readonly page: PageInput;
}

/**
 * Every batch an infinite table has loaded, in order. `first` is the first loaded page, independent of the visible batch.
 */
export interface InfiniteList<Row> {
  /** What the rows belong to (the filters and sort); a new key starts a new list. */
  readonly key: string;
  /** Actual batch boundaries, including short and browser-filtered cursor batches. */
  readonly batches: readonly { readonly page: PageInput; readonly rows: readonly Row[] }[];
  readonly first: PageInput;
  readonly last: PageInput;
  readonly rows: readonly Row[];
  /** A page/size API's row count. */
  readonly total: number | undefined;
  /** Whether the first batch has arrived. */
  readonly loaded: boolean;
  readonly hasNext: boolean;
  readonly hasEarlier: boolean;
  readonly next: string | undefined;
  readonly previous: string | undefined;
  readonly pending: PendingBatch | undefined;
  readonly failed: BatchEnd | undefined;
}

/** A new list that asks for its first page. */
export const startList = <Row>(key: string, first: PageInput, id: number): InfiniteList<Row> => ({
  key,
  first,
  last: first,
  batches: [],
  rows: [],
  total: undefined,
  loaded: false,
  hasNext: false,
  hasEarlier: false,
  next: undefined,
  previous: undefined,
  pending: { id, end: "first", page: first },
  failed: undefined,
});

const nextPage = (list: InfiniteList<unknown>): PageInput =>
  list.last.kind === "page"
    ? { ...list.last, page: list.last.page + 1 }
    : cursorPage(list.last.size, list.next);

const earlierPage = (list: InfiniteList<unknown>): PageInput =>
  list.first.kind === "page"
    ? { ...list.first, page: list.first.page - 1 }
    : cursorPage(list.first.size, list.previous);

/** Marks the batch at `end` as the one the list waits for. */
const requestBatch = <Row>(
  list: InfiniteList<Row>,
  id: number,
  end: BatchEnd,
): InfiniteList<Row> => {
  const page = end === "first" ? list.first : end === "more" ? nextPage(list) : earlierPage(list);
  return { ...list, pending: { id, end, page }, failed: undefined };
};

const idle = (list: InfiniteList<unknown>) => list.loaded && list.pending === undefined;

/** Asks for the batch after the rows, when there is one and nothing else is loading. */
export const loadMore = <Row>(list: InfiniteList<Row>, id: number): InfiniteList<Row> =>
  idle(list) && list.hasNext ? requestBatch(list, id, "more") : list;

/** Asks for the batch before the rows, when there is one and nothing else is loading. */
export const loadEarlier = <Row>(list: InfiniteList<Row>, id: number): InfiniteList<Row> =>
  idle(list) && list.hasEarlier ? requestBatch(list, id, "earlier") : list;

/** Asks again for the batch that failed. */
export const retryBatch = <Row>(list: InfiniteList<Row>, id: number): InfiniteList<Row> =>
  list.failed === undefined || list.pending !== undefined
    ? list
    : requestBatch(list, id, list.failed);

/** Takes the answer to the pending batch; any other answer is stale and changes nothing. */
export function receiveBatch<Row>(
  list: InfiniteList<Row>,
  id: number,
  batch: Batch<Row>,
): InfiniteList<Row> {
  const { pending } = list;
  if (pending === undefined || pending.id !== id) return list;
  const { page, end } = pending;
  const total = batch.total ?? list.total;
  let { first, last, next, previous } = list;
  if (end !== "earlier") {
    last = page;
    next = cursorOf(batch.next);
  }
  if (end !== "more") {
    previous = cursorOf(batch.previous);
    // A batch with no previous cursor is the list's start: the URL leaves its cursor out.
    first =
      end === "earlier" && page.kind === "cursor" && previous === undefined
        ? cursorPage(page.size, undefined)
        : page;
  }
  const entry = { page: end === "earlier" ? first : page, rows: batch.rows };
  const batches = end === "earlier" ? [entry, ...list.batches] : [...list.batches, entry];
  const rows =
    end === "first"
      ? batch.rows
      : end === "more"
        ? [...list.rows, ...batch.rows]
        : [...batch.rows, ...list.rows];
  // Without a total, a page/size list ends at a short page.
  const pageHasNext = ({ page: at, size }: { page: number; size: number }) =>
    total !== undefined
      ? at * size < total
      : end === "earlier"
        ? list.hasNext
        : batch.rows.length >= size;
  return {
    ...list,
    first,
    last,
    next,
    previous,
    rows,
    batches,
    total,
    loaded: true,
    hasNext: last.kind === "page" ? pageHasNext(last) : next !== undefined,
    hasEarlier: first.kind === "page" ? first.page > 1 : previous !== undefined,
    pending: undefined,
    failed: undefined,
  };
}

/** Marks the pending batch failed, keeping the rows; a stale failure changes nothing. */
export const failBatch = <Row>(list: InfiniteList<Row>, id: number): InfiniteList<Row> =>
  list.pending === undefined || list.pending.id !== id
    ? list
    : { ...list, pending: undefined, failed: list.pending.end };
