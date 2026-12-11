import { Button } from "@omnisuite/ui/components/button";
import { Text } from "@omnisuite/ui/components/text";
import type { InfiniteSlice } from "../state/paging/infinite.ts";
import { useInfiniteText } from "./use-infinite-text.ts";

export interface LoadEarlierProps<Row> {
  /** `paging.infinite` from `useTableState`. */
  readonly infinite: InfiniteSlice<Row>;
}

/**
 * "Load earlier rows", above the rows of an infinite table opened at a later page (a link or a
 * reload). It loads the page before the first one and moves the URL's page back, replacing the
 * history entry. Put it in `DataTable`'s `toolbar`, after the filters. It shows nothing at the
 * start of the list.
 */
export function LoadEarlier<Row>({ infinite }: LoadEarlierProps<Row>) {
  const text = useInfiniteText();
  const { rows, loaded, hasEarlier, loading, failed, loadEarlier } = infinite;
  if (!loaded || rows.length === 0 || !hasEarlier) return null;
  return (
    <div data-slot="load-earlier" className="flex flex-col items-center gap-2">
      <div className="flex w-full max-w-sm flex-col">
        <Button
          variant="outline"
          loading={loading === "earlier"}
          statusLabels={{ pending: text("table-builder.infinite.loading") }}
          onClick={loadEarlier}
        >
          {text("table-builder.infinite.loadEarlier")}
        </Button>
      </div>
      {failed === "earlier" && (
        <Text role="alert" variant="error">
          {text("table-builder.infinite.failed")}
        </Text>
      )}
    </div>
  );
}
