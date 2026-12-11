import { describe, expect, it } from "vite-plus/test";
import {
  failBatch,
  loadEarlier,
  loadMore,
  receiveBatch,
  retryBatch,
  startList,
  type InfiniteList,
} from "./infinite.ts";

const rows = (from: number, count: number) => Array.from({ length: count }, (_, i) => from + i);

/** Answers the list's pending batch. */
const answer = <Row>(list: InfiniteList<Row>, batch: Parameters<typeof receiveBatch<Row>>[2]) =>
  receiveBatch(list, list.pending?.id ?? -1, batch);

describe("a page/size list", () => {
  const opened = startList<number>("k", { kind: "page", page: 1, size: 20 }, 1);

  it("asks for its first page, then appends each next page", () => {
    expect(opened.pending).toEqual({ id: 1, end: "first", page: opened.first });
    const first = answer(opened, { rows: rows(1, 20), total: 45 });
    expect(first).toMatchObject({ rows: rows(1, 20), total: 45, hasNext: true, hasEarlier: false });

    const asking = loadMore(first, 2);
    expect(asking.pending).toEqual({
      id: 2,
      end: "more",
      page: { kind: "page", page: 2, size: 20 },
    });
    const second = answer(asking, { rows: rows(21, 20), total: 45 });
    expect(second.rows).toEqual(rows(1, 40));
    expect(second.first).toEqual({ kind: "page", page: 1, size: 20 });
    expect(second.hasNext).toBe(true);

    const third = answer(loadMore(second, 3), { rows: rows(41, 5), total: 45 });
    expect(third.rows).toHaveLength(45);
    expect(third.hasNext).toBe(false);
    expect(loadMore(third, 4)).toBe(third);
  });

  it("opened mid-list, loads the page before it at the top", () => {
    const list = answer(startList<number>("k", { kind: "page", page: 3, size: 20 }, 1), {
      rows: rows(41, 20),
      total: 134,
    });
    expect(list.hasEarlier).toBe(true);
    const asking = loadEarlier(list, 2);
    expect(asking.pending?.page).toEqual({ kind: "page", page: 2, size: 20 });
    const earlier = answer(asking, { rows: rows(21, 20), total: 134 });
    expect(earlier.rows).toEqual(rows(21, 40));
    expect(earlier.first).toEqual({ kind: "page", page: 2, size: 20 });
    expect(earlier.hasEarlier).toBe(true);
    const top = answer(loadEarlier(earlier, 3), { rows: rows(1, 20), total: 134 });
    expect(top.first).toEqual({ kind: "page", page: 1, size: 20 });
    expect(top.hasEarlier).toBe(false);
  });

  it("without a total, stops at a short page", () => {
    const list = answer(opened, { rows: rows(1, 20) });
    expect(list.hasNext).toBe(true);
    expect(answer(loadMore(list, 2), { rows: rows(21, 3) }).hasNext).toBe(false);
  });

  it("asks for one batch at a time", () => {
    const list = loadMore(answer(opened, { rows: rows(1, 20), total: 45 }), 2);
    expect(loadMore(list, 3)).toBe(list);
    expect(loadEarlier(list, 3)).toBe(list);
  });

  it("ignores an answer it no longer waits for", () => {
    expect(receiveBatch(opened, 99, { rows: [1] })).toBe(opened);
    expect(failBatch(opened, 99)).toBe(opened);
  });
});

describe("a failed batch", () => {
  const loaded = answer(startList<number>("k", { kind: "page", page: 1, size: 20 }, 1), {
    rows: rows(1, 20),
    total: 45,
  });

  it("keeps the rows, and the same page is asked for again on retry or load more", () => {
    const asking = loadMore(loaded, 2);
    const failed = failBatch(asking, 2);
    expect(failed).toMatchObject({ rows: rows(1, 20), failed: "more", pending: undefined });
    expect(retryBatch(failed, 3).pending).toEqual({
      id: 3,
      end: "more",
      page: { kind: "page", page: 2, size: 20 },
    });
    const again = loadMore(failed, 3);
    expect(again.pending?.page).toEqual({ kind: "page", page: 2, size: 20 });
    expect(answer(again, { rows: rows(21, 20), total: 45 })).toMatchObject({
      rows: rows(1, 40),
      failed: undefined,
    });
  });

  it("retries a failed first page", () => {
    const failed = failBatch(startList<number>("k", { kind: "page", page: 1, size: 20 }, 1), 1);
    expect(failed.failed).toBe("first");
    expect(retryBatch(failed, 2).pending).toEqual({ id: 2, end: "first", page: failed.first });
    expect(retryBatch(loaded, 2)).toBe(loaded);
  });
});

describe("a cursor list", () => {
  const first = { kind: "cursor", size: 20 } as const;

  it("follows the API's next cursor and stops without one", () => {
    const list = answer(startList<string>("k", first, 1), {
      rows: ["a"],
      next: "n1",
      previous: null,
    });
    expect(list).toMatchObject({ hasNext: true, hasEarlier: false, total: undefined });
    const asking = loadMore(list, 2);
    expect(asking.pending?.page).toEqual({ kind: "cursor", cursor: "n1", size: 20 });
    const end = answer(asking, { rows: ["b"], next: null, previous: "p2" });
    expect(end).toMatchObject({ rows: ["a", "b"], hasNext: false, first });
  });

  it("opened at a cursor, loads the API's previous cursor at the top", () => {
    const list = answer(startList<string>("k", { ...first, cursor: "c5" }, 1), {
      rows: ["e"],
      next: "n6",
      previous: "p4",
    });
    expect(list.hasEarlier).toBe(true);
    const asking = loadEarlier(list, 2);
    expect(asking.pending?.page).toEqual({ kind: "cursor", cursor: "p4", size: 20 });
    const earlier = answer(asking, { rows: ["d"], next: "c5", previous: "p3" });
    expect(earlier).toMatchObject({
      rows: ["d", "e"],
      first: { kind: "cursor", cursor: "p4", size: 20 },
      hasEarlier: true,
      hasNext: true,
    });
    // A batch with no previous is the list's start: its first page is the first cursor.
    const top = answer(loadEarlier(earlier, 3), { rows: ["c"], next: "p4", previous: null });
    expect(top).toMatchObject({ rows: ["c", "d", "e"], first, hasEarlier: false });
  });
});
