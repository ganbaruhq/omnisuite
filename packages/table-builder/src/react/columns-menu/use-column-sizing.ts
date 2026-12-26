import * as React from "react";
import {
  applyColumnFits,
  applyColumnWidths,
  applyColumnWraps,
  columnFitChoices,
  columnSizingStorageKeys,
  columnWidthChoices,
  columnWrapChoices,
  heldColumnWidths,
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
  /**
   * The widths the other columns had when the viewer resized one, in pixels. They keep them, so
   * a resize moves no other column's edges.
   */
  readonly held?: ColumnWidths;
  /** Whether each column's text wraps. */
  readonly wraps: ColumnWraps;
  /** The "Fit to content" switch for all columns. On until turned off. */
  readonly fit?: boolean;
  /** Turns the fit on or off for every column, dropping the per-column choices. */
  readonly onFitChange?: (enabled: boolean) => void;
  /**
   * Whether each column is as wide as its content, whatever `widths` says. A column missing
   * here follows `fit`.
   */
  readonly fits?: Readonly<Record<string, boolean>>;
  /** Fits one column, or not, and saves the choice. Without it the menu has only the switch. */
  readonly onColumnFitChange?: (id: string, fit: boolean) => void;
  /** Whether the headers show their resize handles. Off until the viewer turns it on. */
  readonly resizing: boolean;
  readonly onResizingChange: (enabled: boolean) => void;
  /**
   * Sets a column's width and saves it. `undefined` goes back to the declared width. `held` are
   * the widths the columns have on screen, for the others to keep. Turns the fit off for this
   * column only.
   */
  readonly onWidthChange: (id: string, width: number | undefined, held?: ColumnWidths) => void;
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
 * The widths the other columns keep are under `:held`, the "Fit to content" switch under `:fit`,
 * the columns that differ from it under `:fits`, and whether the resize handles show under
 * `:resizing`. Every column fits its content until the viewer turns that off.
 * On the server, and while hydrating, every column is as declared.
 */
export function useColumnSizing({
  columns,
  tableId,
  columnsStorage,
}: ColumnVisibilityOptions): ColumnSizing {
  const id = usePreferenceId(tableId, columnsStorage);
  const keys = id === null ? undefined : columnSizingStorageKeys(id);
  const [savedWidths, saveWidths, latestWidths] = usePreference(
    keys?.widths ?? null,
    none,
    isRecord,
  );
  const [savedHeld, saveHeld, latestHeld] = usePreference(keys?.held ?? null, none, isRecord);
  const [savedWraps, saveWraps] = usePreference(keys?.wraps ?? null, none, isRecord);
  const [resizing, onResizingChange] = usePreference(keys?.resizing ?? null, false, isFlag);
  const [fit, saveFit, latestFit] = usePreference(keys?.fit ?? null, true, isFlag);
  const [savedFits, saveFits, latestFits] = usePreference(keys?.fits ?? null, none, isRecord);
  const fits = React.useMemo(
    () => applyColumnFits(columns, savedFits, fit),
    [columns, savedFits, fit],
  );
  const setFit = (column: string, fitted: boolean) => {
    const all = latestFit();
    const next = { ...applyColumnFits(columns, latestFits(), all), [column]: fitted };
    saveFits(orNothing(columnFitChoices(columns, next, all)));
  };
  const widths = React.useMemo(
    () => applyColumnWidths(columns, savedWidths),
    [columns, savedWidths],
  );
  const held = React.useMemo(() => heldColumnWidths(columns, savedHeld), [columns, savedHeld]);
  const wraps = React.useMemo(() => applyColumnWraps(columns, savedWraps), [columns, savedWraps]);
  return {
    widths,
    held,
    wraps,
    fit,
    onFitChange: (enabled) => {
      saveFit(enabled ? undefined : false);
      saveFits();
    },
    fits,
    onColumnFitChange: setFit,
    resizing,
    onResizingChange,
    onWidthChange: (column, width, drawn) => {
      const { [column]: _, ...others } = applyColumnWidths(columns, latestWidths());
      if (applyColumnFits(columns, latestFits(), latestFit())[column]) setFit(column, false);
      const next = width === undefined ? others : { ...others, [column]: width };
      saveWidths(orNothing(columnWidthChoices(columns, next)));
      const { [column]: __, ...kept } = { ...heldColumnWidths(columns, latestHeld()), ...drawn };
      saveHeld(orNothing(kept));
    },
    onWrapChange: (column, wrap) =>
      saveWraps(orNothing(columnWrapChoices(columns, { ...wraps, [column]: wrap }))),
    onReset: () => {
      saveWidths();
      saveHeld();
      saveWraps();
      saveFit();
      saveFits();
    },
  };
}
