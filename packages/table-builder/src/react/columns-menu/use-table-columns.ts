import type { ColumnDef } from "../../core/columns.ts";
import {
  useColumnOrder,
  type ColumnOrdering,
  type ColumnOrderOptions,
} from "./use-column-order.ts";
import { useColumnSizing, type ColumnSizing } from "./use-column-sizing.ts";
import { useColumnVisibility, type ColumnVisibilityState } from "./use-column-visibility.ts";

/** Everything the viewer chose about a table's columns. Pass it to `DataTable` and `ColumnsMenu`. */
export interface TableColumnsLayout<
  C extends ColumnDef<never> = ColumnDef<never>,
> extends ColumnVisibilityState {
  /** Every column, in the viewer's order. */
  readonly columns: readonly C[];
  /** The pinned columns, which lead the order. */
  readonly pinnedIds: readonly string[];
  readonly columnBorders: boolean;
  /** Widths and wrapping. */
  readonly columnSizing: ColumnSizing;
  /** What the "Columns" menu lists and reorders. */
  readonly menu: { readonly columns: readonly C[]; readonly ordering: ColumnOrdering };
}

/**
 * A table's visibility, order, pins, borders, widths and wrapping in one object, saved under the
 * same `localStorage` keys as `useColumnVisibility`, `useColumnOrder` and `useColumnSizing`.
 */
export function useTableColumns<C extends ColumnDef<never>>(
  options: ColumnOrderOptions<C>,
): TableColumnsLayout<C> {
  const visibility = useColumnVisibility(options);
  const order = useColumnOrder(options);
  const columnSizing = useColumnSizing(options);
  return { ...visibility, ...order, columnSizing };
}
