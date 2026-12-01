import { describe, expect, it } from "vite-plus/test";
import { firstFreeLanes } from "./lanes.js";

interface Item {
  readonly start: number;
  readonly end: number;
  readonly drawn: number;
}

// The search this replaced: the first lane that is free of both holds.
const bySearch = (items: readonly Item[]) => {
  const ends: number[] = [];
  const drawn: number[] = [];
  return items.map((item) => {
    let lane = ends.findIndex((end, at) => end <= item.start && drawn[at]! <= item.start);
    if (lane === -1) lane = ends.length;
    ends[lane] = item.end;
    drawn[lane] = item.drawn;
    return lane;
  });
};

describe("firstFreeLanes", () => {
  it("gives the lanes a search from the first lane gives", () => {
    let seed = 7;
    const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let round = 0; round < 200; round += 1) {
      const items = Array.from({ length: 1 + Math.floor(random() * 60) }, (): Item => {
        const start = Math.floor(random() * 40);
        const end = start + 1 + Math.floor(random() * 12);
        return { start, end, drawn: Math.max(end, start + Math.floor(random() * 8)) };
      }).sort((a, b) => a.start - b.start);
      const lanes = firstFreeLanes<Item>([
        { order: (a, b) => a.end - b.end, over: (held, next) => held.end <= next.start },
        { order: (a, b) => a.drawn - b.drawn, over: (held, next) => held.drawn <= next.start },
      ]);
      const expected = bySearch(items);
      expect(items.map((item) => lanes.take(item))).toEqual(expected);
      expect(lanes.count()).toBe(Math.max(...expected) + 1);
    }
  });

  it("reuses the lowest lane that has come free", () => {
    const lanes = firstFreeLanes<Item>([
      { order: (a, b) => a.end - b.end, over: (held, next) => held.end <= next.start },
    ]);
    const take = (start: number, end: number) => lanes.take({ start, end, drawn: end });
    expect([take(0, 4), take(1, 2), take(1, 3), take(3, 5), take(4, 6)]).toEqual([0, 1, 2, 1, 0]);
    expect(lanes.count()).toBe(3);
  });
});
