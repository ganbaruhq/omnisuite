import * as React from "react";
import { columnsStorageKey, type ColumnVisibility } from "../../core/column-visibility.ts";
import type { ColumnDef } from "../../core/columns.ts";
import { browserStorage, loadColumnVisibility, saveColumnVisibility } from "./storage.ts";

export interface ColumnVisibilityOptions {
  /** The table's columns. Each one's `hideable` and `defaultHidden` decide what the viewer may change. */
  readonly columns: readonly ColumnDef<never>[];
  /**
   * Names the table in `localStorage`. Defaults to the route's pathname, so two tables on one
   * path must each declare one.
   */
  readonly tableId?: string | undefined;
  /** `false` keeps the viewer's choices for this page view only, out of `localStorage`. */
  readonly columnsStorage?: false | undefined;
}

export interface ColumnVisibilityState {
  /** Every column's visibility, for `DataTable` and `ColumnsMenu`. */
  readonly columnVisibility: ColumnVisibility;
  /** Shows or hides a column, and saves the change. */
  readonly onColumnVisibilityChange: (id: string, visible: boolean) => void;
}

const subscribeNothing = () => () => {};

/**
 * The viewer's column visibility, saved in `localStorage` under
 * `table-builder:<tableId>:columns` as the differences from each column's declared default.
 * On the server, and while hydrating, every column is at its default.
 */
export function useColumnVisibility({
  columns,
  tableId,
  columnsStorage,
}: ColumnVisibilityOptions): ColumnVisibilityState {
  const key = React.useSyncExternalStore(
    subscribeNothing,
    () =>
      columnsStorage === false ? null : columnsStorageKey(tableId ?? window.location.pathname),
    () => null,
  );
  const saved = React.useMemo(
    () => loadColumnVisibility(key === null ? undefined : browserStorage(), key ?? "", columns),
    [key, columns],
  );
  const [picked, setPicked] = React.useState<{
    readonly key: string | null;
    readonly visibility: ColumnVisibility;
  }>();
  const columnVisibility = picked?.key === key ? picked.visibility : saved;

  const onColumnVisibilityChange = React.useCallback(
    (id: string, visible: boolean) => {
      const visibility = { ...columnVisibility, [id]: visible };
      setPicked({ key, visibility });
      if (key !== null) saveColumnVisibility(browserStorage(), key, columns, visibility);
    },
    [columnVisibility, key, columns],
  );
  return { columnVisibility, onColumnVisibilityChange };
}
