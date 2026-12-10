import { describe, expect, it } from "vite-plus/test";
import { canMove } from "./pager-model.ts";

describe("canMove", () => {
  it("moves where a page/size page has neighbours", () => {
    expect(
      canMove({ kind: "page", page: 2, size: 20, total: 134, totalPages: 7, rows: 20 }),
    ).toEqual({ previous: true, next: true });
  });

  it("moves nowhere with no rows, even on a later page", () => {
    expect(canMove({ kind: "page", page: 5, size: 20, total: 0, totalPages: 0, rows: 0 })).toEqual({
      previous: false,
      next: false,
    });
  });

  it("moves nowhere with no rows, even when a cursor API returned a cursor", () => {
    expect(
      canMove({ kind: "cursor", size: 20, rows: 0, hasPrevious: true, hasNext: true }),
    ).toEqual({ previous: false, next: false });
  });
});
