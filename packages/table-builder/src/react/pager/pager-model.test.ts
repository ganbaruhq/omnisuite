import { describe, expect, it } from "vite-plus/test";
import { canMove, pagerModel } from "./pager-model.ts";

const atPage = (page: number) => ({ kind: "page", page, size: 20 }) as const;
const atCursor = { kind: "cursor", cursor: "o40", size: 20 } as const;

describe("canMove", () => {
  it("moves where a page/size page has neighbours", () => {
    const pager = pagerModel(atPage(2), { kind: "page", rows: 20, total: 134, totalPages: 7 });
    expect(canMove(pager)).toEqual({ previous: true, next: true });
  });

  it("moves nowhere with no rows, even on a later page", () => {
    const pager = pagerModel(atPage(5), { kind: "page", rows: 0, total: 0, totalPages: 0 });
    expect(canMove(pager)).toEqual({ previous: false, next: false });
  });

  it("follows a cursor API's cursors", () => {
    const pager = pagerModel(atCursor, { kind: "cursor", rows: 20, previous: "o20", next: null });
    expect(canMove(pager)).toEqual({ previous: true, next: false });
  });

  it("moves nowhere with no rows, even when a cursor API returned a cursor", () => {
    const pager = pagerModel(atCursor, { kind: "cursor", rows: 0, previous: "o20", next: "o60" });
    expect(canMove(pager)).toEqual({ previous: false, next: false });
  });
});
