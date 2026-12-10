import * as React from "react";
import { Button } from "@omnisuite/ui/components/button";
import { Skeleton } from "@omnisuite/ui/components/skeleton";
import { Text } from "@omnisuite/ui/components/text";
import type { InfiniteSlice } from "../state/paging/infinite.ts";
import { useInfiniteText } from "./use-infinite-text.ts";
import { useSentinel } from "./use-sentinel.ts";

export interface InfiniteFooterProps<Row> {
  /** `paging.infinite` from `useTableState`. */
  readonly infinite: InfiniteSlice<Row>;
  /** How many skeleton rows show at the end while the next batch loads. Defaults to 3. */
  readonly skeletonRows?: number;
}

/** Calls `onRemoved` when the button is taken away while it has focus. */
function LoadMoreButton({
  onRemoved,
  ...props
}: React.ComponentProps<typeof Button> & { readonly onRemoved: () => void }) {
  const wrapper = React.useRef<HTMLSpanElement>(null);
  const removed = React.useRef(onRemoved);
  removed.current = onRemoved;
  React.useLayoutEffect(() => {
    const element = wrapper.current;
    return () => {
      if (element?.contains(document.activeElement)) removed.current();
    };
  }, []);
  return (
    <span ref={wrapper} className="contents">
      <Button {...props} />
    </span>
  );
}

/**
 * The end of an infinite table, for `DataTable`'s `footer`. A sentinel loads the next batch as it
 * comes into view; the "Load more" button does the same from the keyboard and retries a failed
 * batch. It shows how many rows are loaded, and "End of list" when there are no more. With no
 * rows it shows nothing: the table's `empty` slot explains why.
 */
export function InfiniteFooter<Row>({ infinite, skeletonRows = 3 }: InfiniteFooterProps<Row>) {
  const text = useInfiniteText();
  const { rows, total, loaded, hasNext, loading, failed, loadMore } = infinite;
  const sentinel = useSentinel(
    loaded && hasNext && loading === undefined && failed === undefined,
    loadMore,
  );
  // Focus moves to "End of list" when the button it was on goes away.
  const focusEnd = React.useRef(false);
  const end = React.useCallback((node: HTMLElement | null) => {
    if (node === null || !focusEnd.current) return;
    focusEnd.current = false;
    node.focus();
  }, []);

  if (!loaded || rows.length === 0) return null;
  const count = text.number(rows.length);
  return (
    <div data-slot="infinite-footer" className="flex flex-col items-center gap-2">
      <div ref={sentinel} aria-hidden className="w-full" />
      {loading === "more" && (
        <div aria-hidden className="flex w-full flex-col gap-3 px-2">
          {Array.from({ length: skeletonRows }, (_, row) => (
            <Skeleton key={row} className="h-4 w-full" />
          ))}
        </div>
      )}
      {failed === "more" && (
        <Text role="alert" variant="error">
          {text("table-builder.infinite.failed")}
        </Text>
      )}
      {hasNext ? (
        <LoadMoreButton
          variant="outline"
          className="w-full max-w-sm"
          loading={loading === "more"}
          statusLabels={{ pending: text("table-builder.infinite.loading") }}
          onClick={loadMore}
          onRemoved={() => (focusEnd.current = true)}
        >
          {text("table-builder.infinite.loadMore")}
        </LoadMoreButton>
      ) : (
        <Text ref={end} tabIndex={-1} variant="secondary">
          {text("table-builder.infinite.end")}
        </Text>
      )}
      <Text as="span" variant="secondary" aria-live="polite" className="tabular-nums">
        {total === undefined
          ? text("table-builder.infinite.shownNoTotal", { count })
          : text("table-builder.infinite.shown", { count, total: text.number(total) })}
      </Text>
    </div>
  );
}
