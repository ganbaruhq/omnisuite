/** A binary heap: `pop` gives the item that `before` puts ahead of every other. */
function heapOf<T>(before: (a: T, b: T) => boolean) {
  const items: T[] = [];
  return {
    peek: (): T | undefined => items[0],
    push(item: T) {
      let at = items.length;
      items.push(item);
      while (at > 0) {
        const parent = (at - 1) >> 1;
        if (!before(item, items[parent]!)) break;
        items[at] = items[parent]!;
        at = parent;
      }
      items[at] = item;
    },
    pop(): T | undefined {
      const top = items[0];
      const last = items.pop();
      if (last === undefined || items.length === 0) return top;
      let at = 0;
      for (;;) {
        let child = at * 2 + 1;
        if (child >= items.length) break;
        if (child + 1 < items.length && before(items[child + 1]!, items[child]!)) child += 1;
        if (!before(items[child]!, last)) break;
        items[at] = items[child]!;
        at = child;
      }
      items[at] = last;
      return top;
    },
  };
}

/** One reason an item keeps its lane from the items after it. */
export interface LaneHold<T> {
  /** Orders items by when their hold is over, soonest first. */
  readonly order: (a: T, b: T) => number;
  /** Whether what holds the lane no longer keeps `next` out of it. */
  readonly over: (held: T, next: T) => boolean;
}

/**
 * Gives each item the lowest lane that is free of every hold, which is what a search of the
 * lanes from the first gives, without the search. Items must come in an order where a hold
 * that is over for one item is over for every item after it, such as by start.
 */
export function firstFreeLanes<T>(holds: readonly LaneHold<T>[]) {
  interface Held {
    readonly lane: number;
    readonly item: T;
  }
  const held = holds.map(({ order }) => heapOf<Held>((a, b) => order(a.item, b.item) < 0));
  const free = heapOf<number>((a, b) => a < b);
  let count = 0;
  return {
    /** How many lanes have been given out. */
    count: () => count,
    take(item: T): number {
      holds.forEach(({ over }, stage) => {
        const heap = held[stage]!;
        for (let top = heap.peek(); top && over(top.item, item); top = heap.peek()) {
          heap.pop();
          const next = held[stage + 1];
          if (next) next.push(top);
          else free.push(top.lane);
        }
      });
      const lane = free.pop() ?? count++;
      const first = held[0];
      if (first) first.push({ lane, item });
      else free.push(lane);
      return lane;
    },
  };
}
