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

/**
 * The kit button in a box as wide as the list allows. Calls `onRemoved` when the button is taken
 * away while it has focus.
 */
function LoadMoreButton({
  onRemoved,
  ...props
}: React.ComponentProps<typeof Button> & { readonly onRemoved: () => void }) {
  const wrapper = React.useRef<HTMLDivElement>(null);
  const removed = React.useRef(onRemoved);
  removed.current = onRemoved;
  React.useLayoutEffect(() => {
    const element = wrapper.current;
    return () => {
      if (element?.contains(document.activeElement)) removed.current();
    };
  }, []);
  return (
    <div ref={wrapper} className="flex w-full max-w-sm flex-col">
      <Button {...props} />
    </div>
  );
}

/**
 * The end of an infinite table, for `DataTable`'s `footer`. A sentinel loads the next batch as it
 * comes into view; the "Load more" button does the same from the keyboard and retries a failed
 * batch, the first one included. It shows how many rows are loaded, and "End of list" when there
 * are no more. With no rows, unless the first batch failed, it shows nothing: the table's `empty`
 * slot explains why.
 */
export function InfiniteFooter<Row>({ infinite, skeletonRows = 3 }: InfiniteFooterProps<Row>) {
  const text = useInfiniteText();
  const { rows, total, loaded, hasNext, loading, failed, loadMore, retry } = infinite;
  // A retried first batch keeps the button, busy, so focus stays on it.
  const [retryingFirst, setRetryingFirst] = React.useState(false);
  React.useEffect(() => {
    if (loaded) setRetryingFirst(false);
  }, [loaded]);
  const firstFailed = failed === "first";
  const firstRetrying = retryingFirst && loading === "first";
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

  if (rows.length === 0 && !firstFailed && !firstRetrying) return null;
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
      {(failed === "more" || firstFailed) && (
        <Text role="alert" variant="error">
          {text("table-builder.infinite.failed")}
        </Text>
      )}
      {hasNext || firstFailed || firstRetrying ? (
        <LoadMoreButton
          variant="outline"
          loading={loading === "more" || firstRetrying}
          statusLabels={{ pending: text("table-builder.infinite.loading") }}
          onClick={() => {
            if (!firstFailed) return loadMore();
            setRetryingFirst(true);
            retry();
          }}
          onRemoved={() => (focusEnd.current = true)}
        >
          {text("table-builder.infinite.loadMore")}
        </LoadMoreButton>
      ) : (
        <Text ref={end} tabIndex={-1} variant="secondary">
          {text("table-builder.infinite.end")}
        </Text>
      )}
      {loaded && (
        <Text as="span" variant="secondary" aria-live="polite" className="tabular-nums">
          {total === undefined
            ? text("table-builder.infinite.shownNoTotal", { count })
            : text("table-builder.infinite.shown", { count, total: text.number(total) })}
        </Text>
      )}
    </div>
  );
}
