import { Mount } from "@effect/ui";
import {
  defaultRangeExtractor,
  elementScroll,
  measureElement,
  observeElementOffset,
  observeElementRect,
  Virtualizer,
  type VirtualizerOptions,
} from "@tanstack/virtual-core";
import { Effect, Queue, Schema, Stream } from "effect";

// What the timeline's scroll container tells the timeline, on TanStack Virtual: which rows are
// near enough to what the viewer sees to be drawn, and when the viewer reaches either end of
// the range. The timeline keeps the answer in its model and draws from it; this file owns the
// measuring, and keeps what the viewer looks at in place when the range grows before it.

/** One row to draw: its place among the visible rows, and where it is down the list, in pixels. */
export const VirtualRow = Schema.Struct({
  index: Schema.Number,
  start: Schema.Number,
  size: Schema.Number,
});

/**
 * The rows to draw, as last measured, and the height of them all. `window` is the stretch of
 * the rows near what the viewer sees, in pixels down the list: what a row taller than the
 * viewport draws its cards within. It is left out until the container has a height.
 */
export const VirtualRows = Schema.Struct({
  total: Schema.Number,
  rows: Schema.Array(VirtualRow),
  window: Schema.optional(Schema.Struct({ top: Schema.Number, bottom: Schema.Number })),
});
export type VirtualRows = typeof VirtualRows.Type;

/** Turns row virtualization on: only the rows near what the viewer sees are drawn. */
export interface VirtualRowsOptions {
  /** The height of one lane with its border, in pixels, until a row is measured. Defaults to 37. */
  readonly rowSize?: number | undefined;
  /** How many rows to draw past each edge of what the viewer sees. Defaults to 8. */
  readonly overscan?: number | undefined;
}

export const defaultRowSize = 37;
export const defaultOverscan = 8;
/** How many rows are drawn before the scroll container has been measured. */
export const initialRows = 30;
/**
 * How many lanes the window of cards moves by. It is reported in steps this tall, with one
 * more past each edge, so that scrolling inside a tall row draws again once a step, not once
 * a frame.
 */
export const cardWindowStep = 6;
/** A row with more lanes than this draws only the cards near what the viewer sees. */
export const windowedLanes = initialRows;

/**
 * The placements of a row to draw as cards, each with its place among them all. Every one,
 * unless the row has more than `windowedLanes` lanes and `window` is known: then those whose
 * lane lies in the window, and every `kept` one, such as the focused card.
 */
export function shownPlacementsOf<P extends { readonly lane: number }>(
  placements: readonly P[],
  laneCount: number,
  box: { readonly top: number; readonly size: number } | undefined,
  window: { readonly top: number; readonly bottom: number } | undefined,
  kept: (placement: P) => boolean,
): readonly { readonly placement: P; readonly index: number }[] {
  const all = placements.map((placement, index) => ({ placement, index }));
  if (!window || !box || laneCount <= windowedLanes || box.size <= 0) return all;
  const lane = box.size / laneCount;
  const first = Math.floor((window.top - box.top) / lane);
  const last = Math.ceil((window.bottom - box.top) / lane);
  return all.filter(
    ({ placement }) => (placement.lane >= first && placement.lane <= last) || kept(placement),
  );
}

export const TimelineEdge = Schema.Literals(["start", "end"]);
export type TimelineEdge = typeof TimelineEdge.Type;

/** A row to draw, and the height of the rows left out between it and the one drawn before. */
export interface ShownRow<Row> {
  readonly row: Row;
  /** Its place among the visible rows. */
  readonly index: number;
  readonly skipped: number;
}

/**
 * The rows to draw out of `rows`. Without `virtual` that is all of them. With it, the rows last
 * measured as near the viewer, or the first few before anything is measured, and every `pinned`
 * row: one that must stay drawn wherever the viewer is, such as the row of the focused event.
 * A row that was not measured is placed by `estimate`.
 */
export function shownRowsOf<Row>(
  rows: readonly Row[],
  virtual:
    | {
        readonly measured: VirtualRows | null;
        readonly pinned: readonly number[];
        readonly estimate: (row: Row) => number;
      }
    | undefined,
): { readonly rows: readonly ShownRow<Row>[]; readonly skippedAfter: number } {
  if (!virtual)
    return { rows: rows.map((row, index) => ({ row, index, skipped: 0 })), skippedAfter: 0 };
  const { measured, pinned, estimate } = virtual;
  const known = new Map((measured?.rows ?? []).map((row) => [row.index, row]));
  const indexes = new Set<number>(pinned);
  if (measured) for (const { index } of measured.rows) indexes.add(index);
  else for (let index = 0; index < Math.min(initialRows, rows.length); index++) indexes.add(index);
  const shown: ShownRow<Row>[] = [];
  // Where the row drawn last ends, and the row after it.
  let end = 0;
  let next = 0;
  for (const index of [...indexes].sort((a, b) => a - b)) {
    if (index < 0 || index >= rows.length) continue;
    let start = end;
    for (; next < index; next++) start += estimate(rows[next]!);
    const row = known.get(index);
    const skipped = Math.max(0, (row ? row.start : start) - end);
    shown.push({ row: rows[index]!, index, skipped });
    end += skipped + (row ? row.size : estimate(rows[index]!));
    next = index + 1;
  }
  let total = end;
  for (; next < rows.length; next++) total += estimate(rows[next]!);
  return { rows: shown, skippedAfter: Math.max(0, (measured?.total ?? total) - end) };
}

/** What the scroll container reports. */
export type ViewportFact =
  | { readonly _tag: "Rows"; readonly rows: VirtualRows }
  | { readonly _tag: "Edge"; readonly edge: TimelineEdge };

/** How near an end of the range, in pixels, counts as having reached it. */
// How near an end of the range the viewer has to be for the next window to be asked for: most
// of a screenful, so it has loaded by the time they get there.
const edgeDistance = 160;
const edgeShare = 0.4;

/**
 * Follows the timeline's scroll container.
 *
 * With `rows`, a TanStack `Virtualizer` measures the container and each drawn row item (an
 * element with `data-timeline-row-item` and `data-index`, inside `data-timeline-rows`), and
 * reports the rows to draw whenever they change. `keys` name the rows, so a measured height
 * stays with its row when rows are added or hidden; `lanes` is how tall each is, in lanes.
 *
 * With `edges`, it reports each time the viewer comes within reach of the start or the end of
 * the range: once on arriving, and again only after leaving. When the range then starts at
 * another moment (`start` and `end`, in epoch milliseconds), the container is scrolled by as
 * much, so what the viewer was looking at stays where it was.
 */
export const TimelineViewport = Mount.makeStream(
  "TimelineViewport",
  {
    args: {
      rows: Schema.NullOr(
        Schema.Struct({
          keys: Schema.Array(Schema.String),
          lanes: Schema.Array(Schema.Number),
          rowSize: Schema.Number,
          overscan: Schema.Number,
          pinned: Schema.Array(Schema.Number),
        }),
      ),
      edges: Schema.Boolean,
      start: Schema.Number,
      end: Schema.Number,
    },
  },
  (node: HTMLElement, args, changes) =>
    Stream.callback<ViewportFact>((queue) =>
      Effect.gen(function* () {
        const view = node.ownerDocument.defaultView;
        if (!view) return;
        let current = args;
        let virtualizer: Virtualizer<HTMLElement, HTMLElement> | undefined;
        let reported = "";

        // Where the rows begin down the scrolled content, under the axis and any status above.
        const marginOf = () => {
          const list = node.querySelector("[data-timeline-rows]");
          if (!list) return 0;
          const top = list.getBoundingClientRect().top - node.getBoundingClientRect().top;
          return Math.max(0, Math.round(top + node.scrollTop - node.clientTop));
        };
        const report = () => {
          if (!virtualizer) return;
          const margin = virtualizer.options.scrollMargin;
          // The stretch of the list near the viewer, in whole steps.
          const step = (current.rows?.rowSize ?? defaultRowSize) * cardWindowStep;
          const top = node.scrollTop - margin;
          const rows = {
            total: virtualizer.getTotalSize(),
            rows: virtualizer
              .getVirtualItems()
              .map(({ index, start, size }) => ({ index, start: start - margin, size })),
            ...(node.clientHeight > 0 && {
              window: {
                top: (Math.floor(top / step) - 1) * step,
                bottom: (Math.ceil((top + node.clientHeight) / step) + 1) * step,
              },
            }),
          };
          const signature = JSON.stringify(rows);
          if (signature === reported) return;
          reported = signature;
          Queue.offerUnsafe(queue, { _tag: "Rows", rows });
        };
        const optionsOf = (
          rows: NonNullable<typeof args.rows>,
        ): VirtualizerOptions<HTMLElement, HTMLElement> => ({
          count: rows.keys.length,
          getScrollElement: () => node,
          estimateSize: (index) => (rows.lanes[index] ?? 1) * rows.rowSize,
          getItemKey: (index) => rows.keys[index] ?? index,
          overscan: rows.overscan,
          scrollMargin: marginOf(),
          rangeExtractor: (range) => {
            const indexes = new Set(defaultRangeExtractor(range));
            for (const index of rows.pinned) if (index < range.count) indexes.add(index);
            return [...indexes].sort((a, b) => a - b);
          },
          observeElementRect,
          observeElementOffset,
          scrollToFn: elementScroll,
          measureElement,
          onChange: report,
        });
        const virtualize = () => {
          if (!current.rows) {
            virtualizer = undefined;
            return;
          }
          const options = optionsOf(current.rows);
          if (virtualizer) virtualizer.setOptions(options);
          else virtualizer = new Virtualizer(options);
          virtualizer._willUpdate();
        };
        // Gives the virtualizer each drawn row to measure, and forgets the ones no longer drawn.
        const measure = () => {
          if (!virtualizer) return;
          const margin = marginOf();
          if (margin !== virtualizer.options.scrollMargin)
            virtualizer.setOptions({ ...virtualizer.options, scrollMargin: margin });
          for (const item of node.querySelectorAll<HTMLElement>("[data-timeline-row-item]"))
            virtualizer.measureElement(item);
          virtualizer.measureElement(null);
          report();
        };

        const rtl = () => view.getComputedStyle(node).direction === "rtl";
        let atStart = false;
        let atEnd = false;
        const look = () => {
          if (!current.edges) return;
          const left = Math.abs(node.scrollLeft);
          const near = Math.max(edgeDistance, node.clientWidth * edgeShare);
          const nearStart = left <= near;
          const nearEnd = node.scrollWidth - node.clientWidth - left <= near;
          if (nearStart && !atStart) Queue.offerUnsafe(queue, { _tag: "Edge", edge: "start" });
          if (nearEnd && !atEnd) Queue.offerUnsafe(queue, { _tag: "Edge", edge: "end" });
          atStart = nearStart;
          atEnd = nearEnd;
        };
        // Scrolling inside one tall row changes no row, but does change the cards to draw.
        const scrolled = () => {
          look();
          report();
        };
        // The range now starts at another moment: scrolls by as much, once it is drawn.
        let shift: { readonly start: number; readonly end: number } | undefined;
        const settle = () => {
          if (!shift) return;
          const before = shift;
          shift = undefined;
          const { start, end } = current;
          if (start === before.start || end <= start) return;
          if (start >= before.end || before.start >= end) {
            // Somewhere else altogether: it is shown from its start.
            node.scrollLeft = 0;
            return;
          }
          const width = node.querySelector("[data-timeline-axis]")?.getBoundingClientRect().width;
          if (!width) return;
          const by = ((before.start - start) / (end - start)) * width;
          node.scrollLeft += rtl() ? -by : by;
        };

        let frame: number | undefined;
        const refresh = () => {
          frame = undefined;
          settle();
          measure();
          look();
        };
        const schedule = () => {
          frame ??= view.requestAnimationFrame(refresh);
        };
        // A render changes what is drawn; nothing else says that it has happened.
        const observer = new view.MutationObserver(() => {
          settle();
          schedule();
        });
        yield* Effect.acquireRelease(
          Effect.sync(() => {
            observer.observe(node, { childList: true, subtree: true });
            node.addEventListener("scroll", scrolled, { passive: true });
            view.addEventListener("resize", schedule);
            virtualize();
            refresh();
          }),
          () =>
            Effect.sync(() => {
              observer.disconnect();
              node.removeEventListener("scroll", scrolled);
              view.removeEventListener("resize", schedule);
              if (frame !== undefined) view.cancelAnimationFrame(frame);
              virtualizer?._didMount()();
            }),
        );
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            if (next.start !== current.start) shift ??= { start: current.start, end: current.end };
            current = next;
            virtualize();
            report();
            schedule();
          }),
        ).pipe(Effect.forkScoped);
      }),
    ),
);
