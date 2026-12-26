import * as React from "react";
import {
  applyColumnWidths,
  applyColumnWraps,
  columnWidthLimits,
} from "../../core/column-sizing.ts";
import type { ColumnDef } from "../../core/columns.ts";
import type { ColumnSizing } from "../columns-menu/use-column-sizing.ts";
import { drawnWidths, spareColumn, useColumnDrag } from "./use-column-drag.ts";
import { useFittedWidths } from "./use-fitted-widths.ts";

type Column = ColumnDef<never>;

/** The most of the window, in percent, that one column's width takes. The rest stays in view. */
const WINDOW_SHARE = 60;

/** Room for a wrapped column without a width: a crowded table would break it at every word. */
const WRAP_MIN_WIDTH = 160;

/** How one visible column's cells are sized. All empty for a column that only fits its content. */
export interface ColumnSize {
  readonly column: Column;
  /** The column has a width, so its content may not fit. */
  readonly sized: boolean;
  readonly headStyle?: React.CSSProperties;
  readonly cell?: {
    readonly className?: string;
    readonly style?: React.CSSProperties;
    readonly "data-truncate"?: "";
    readonly "data-wrap"?: "";
  };
}

/** What a header's resize handle does. */
export interface ColumnResize {
  /** The widths the column can take in this window. */
  readonly limits: (column: Column) => { min: number; max: number };
  /** Gives the column its width; the other columns keep the ones they have. */
  readonly set: (id: string, table: HTMLTableElement, width: number) => void;
  /** Moves the column to `width`. The first call of a drag holds the other columns still. */
  readonly drag: (id: string, table: HTMLTableElement, width: number) => void;
  /** Ends the drag: saves the column's width, or without `save` puts it back. */
  readonly drop: (save: boolean) => void;
}

export type ColumnSizes = ReturnType<typeof useColumnSizes>;

function columnSize(
  column: Column,
  width: string | undefined,
  wrap: boolean,
  held: string | undefined,
  spare: boolean,
  share: number,
  fitted: number | undefined,
): ColumnSize {
  // A column that can't be resized is never cut short: it may hold only a button.
  const sized = width !== undefined || (held !== undefined && column.resizable !== false);
  const cut = !wrap && (sized || column.maxWidth !== undefined);
  // `max-width: 0` stops the content from widening the column; the header sets the width.
  const maxWidth = sized ? 0 : column.maxWidth;
  const cell = {
    ...(wrap && {
      className: `whitespace-normal wrap-break-word${sized ? " overflow-hidden" : ""}`,
      "data-wrap": "" as const,
    }),
    ...(cut && { className: "truncate", "data-truncate": "" as const }),
    ...(maxWidth !== undefined && { style: { maxWidth } }),
  };
  if (width !== undefined) {
    const { min } = columnWidthLimits(column);
    const size = `max(${min}px, min(${width}, ${String(share)}vw))`;
    return { column, sized, cell, headStyle: { width: size, minWidth: size, maxWidth: size } };
  }
  if (held !== undefined) {
    const maxWidth = sized ? held : undefined;
    return { column, sized, cell, headStyle: { width: held, minWidth: held, maxWidth } };
  }
  const minWidth =
    fitted ??
    column.minWidth ??
    (wrap ? Math.min(WRAP_MIN_WIDTH, column.maxWidth ?? WRAP_MIN_WIDTH) : undefined);
  const headStyle = {
    // Over a width from the header's own class.
    ...(spare && { width: "auto" }),
    ...(minWidth !== undefined && { minWidth }),
  };
  return { column, sized, cell, ...(Object.keys(headStyle).length > 0 && { headStyle }) };
}

/**
 * Turns the columns' widths and wrapping into cell styles, and tracks a resize. Widths sit on
 * the header cells of an automatic table layout: columns without one share the space left, until
 * the viewer resizes one. From then on each keeps its width, and one takes the space left.
 *
 * The first `sharing` visible columns divide one column's share of the window between them.
 * `root` is an element around the table; "Fit to content" needs it.
 */
export function useColumnSizes(
  columns: readonly Column[],
  visible: readonly { readonly id: string }[],
  layout: ColumnSizing | undefined,
  sharing: number,
  root?: React.RefObject<HTMLElement | null>,
) {
  const declared = React.useMemo(
    () => ({ widths: applyColumnWidths(columns, {}), wraps: applyColumnWraps(columns, {}) }),
    [columns],
  );
  const { wraps } = layout ?? declared;

  const shareOf = (index: number) => (index < sharing ? WINDOW_SHARE / sharing : WINDOW_SHARE);
  const byId = new Map(columns.map((column) => [column.id, column]));
  const shown = visible.map(({ id }) => byId.get(id)!);
  const fitting = new Set(
    shown.filter(({ id }) => layout?.fits?.[id] ?? layout?.fit === true).map(({ id }) => id),
  );
  const measured = useFittedWidths(root, fitting, shown, wraps);
  // A column just taken off the fit is still in the last measurement.
  const fitted = Object.fromEntries(
    Object.entries(measured ?? {}).filter(([id]) => fitting.has(id)),
  );
  // Fitted columns are held ones: a width set by hand counts again once the fit is off.
  const widths = Object.fromEntries(
    Object.entries((layout ?? declared).widths).filter(([id]) => fitted[id] === undefined),
  );
  const held = { ...layout?.held, ...fitted };
  const hasWidth = (id: string) => widths[id] !== undefined;
  const { drag, drop } = useColumnDrag(shown, widths, layout);
  const spare = Object.keys(held).length > 0 ? spareColumn(shown, hasWidth) : undefined;
  const heldWidth = (id: string, share: number) => {
    const width = id === spare ? undefined : held[id];
    if (width === undefined) return undefined;
    return `min(${String(width)}px, ${String(share)}vw)`;
  };
  const sizes = visible.map(({ id }, index) => {
    const width = widths[id];
    const size = width === undefined ? undefined : `${String(width)}px`;
    const share = shareOf(index);
    return columnSize(
      byId.get(id)!,
      size,
      wraps[id] === true,
      heldWidth(id, share),
      id === spare,
      share,
      id === spare ? fitted[id] : undefined,
    );
  });
  // With no column left to take the spare space, a full-width table would stretch them all.
  const exact =
    visible.length > 0 &&
    visible.every(({ id }) => hasWidth(id) || (id !== spare && held[id] !== undefined));

  const resize: ColumnResize | undefined = layout?.resizing
    ? {
        limits: (column) => {
          const { min, max } = columnWidthLimits(column);
          const share = shareOf(visible.findIndex(({ id }) => id === column.id));
          return { min, max: Math.max(min, Math.min(max, Math.floor((innerWidth * share) / 100))) };
        },
        set: (id, table, width) => layout.onWidthChange(id, width, drawnWidths(table, visible)),
        drag,
        drop,
      }
    : undefined;
  const cellsKey = JSON.stringify(sizes.map(({ cell }) => cell ?? {}));
  const cells = React.useMemo(
    () => JSON.parse(cellsKey) as readonly NonNullable<ColumnSize["cell"]>[],
    [cellsKey],
  );
  return {
    sizes,
    /** Each `sizes` entry's `cell`. The same array until one changes, for memoized rows. */
    cells,
    resize,
    tableStyle: exact ? { width: "max-content" } : undefined,
    /** Changes when a width or a wrap choice does, which can change the rows' heights. */
    signature: JSON.stringify([widths, wraps, held]),
  };
}
