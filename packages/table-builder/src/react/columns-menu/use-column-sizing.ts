import * as React from "react";
import {
  applyColumnWidths,
  applyColumnWraps,
  columnSizingStorageKeys,
  columnWidthChoices,
  columnWrapChoices,
  type ColumnWidths,
  type ColumnWraps,
} from "../../core/column-sizing.ts";
import { isFlag, isRecord } from "./storage.ts";
import type { ColumnVisibilityOptions } from "./use-column-visibility.ts";
import { usePreference, usePreferenceId } from "./use-preference.ts";

/** The viewer's column widths and wrap choices. Pass it to both `DataTable` and `ColumnsMenu`. */
export interface ColumnSizing {
  /** The columns that have a width, chosen or declared, in pixels. The others fit their content. */
  readonly widths: ColumnWidths;
  /** Whether each column's text wraps. */
  readonly wraps: ColumnWraps;
  /** Whether the headers show their resize handles. Off until the viewer turns it on. */
  readonly resizing: boolean;
  readonly onResizingChange: (enabled: boolean) => void;
  /** Sets a column's width and saves it. `undefined` goes back to the declared width. */
  readonly onWidthChange: (id: string, width: number | undefined) => void;
  /** Wraps a column's text, or keeps it on one line, and saves the choice. */
  readonly onWrapChange: (id: string, wrap: boolean) => void;
  /** Puts every column back to its declared width and wrapping. Leaves `resizing` as it is. */
  readonly onReset: () => void;
}

type Choices = Readonly<Record<string, unknown>>;
const none: Choices = {};
const orNothing = (choices: Choices) => (Object.keys(choices).length === 0 ? undefined : choices);

/**
 * The viewer's column widths and wrap choices, saved in `localStorage` under
 * `table-builder:<tableId>:widths` and `:wraps` as the differences from the declared columns.
 * Whether the resize handles show is saved under `:resizing`. On the server, and while hydrating, every column is as declared.
 */
export function useColumnSizing({
  columns,
  tableId,
  columnsStorage,
}: ColumnVisibilityOptions): ColumnSizing {
  const id = usePreferenceId(tableId, columnsStorage);
  const keys = id === null ? undefined : columnSizingStorageKeys(id);
  const [savedWidths, saveWidths] = usePreference(keys?.widths ?? null, none, isRecord);
  const [savedWraps, saveWraps] = usePreference(keys?.wraps ?? null, none, isRecord);
  const [resizing, onResizingChange] = usePreference(keys?.resizing ?? null, false, isFlag);
  const widths = React.useMemo(
    () => applyColumnWidths(columns, savedWidths),
    [columns, savedWidths],
  );
  const wraps = React.useMemo(() => applyColumnWraps(columns, savedWraps), [columns, savedWraps]);
  return {
    widths,
    wraps,
    resizing,
    onResizingChange,
    onWidthChange: (column, width) => {
      const { [column]: _, ...others } = widths;
      const next = width === undefined ? others : { ...others, [column]: width };
      saveWidths(orNothing(columnWidthChoices(columns, next)));
    },
    onWrapChange: (column, wrap) =>
      saveWraps(orNothing(columnWrapChoices(columns, { ...wraps, [column]: wrap }))),
    onReset: () => {
      saveWidths();
      saveWraps();
    },
  };
}
