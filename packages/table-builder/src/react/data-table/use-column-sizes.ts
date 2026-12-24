import * as React from "react";
import {
  applyColumnWidths,
  applyColumnWraps,
  columnWidthLimits,
} from "../../core/column-sizing.ts";
import type { ColumnDef } from "../../core/columns.ts";
import type { ColumnSizing } from "../columns-menu/use-column-sizing.ts";

type Column = ColumnDef<never>;

/** The most of the window, in percent, that one column's width takes. The rest stays in view. */
const WINDOW_SHARE = 60;

/** Room for a wrapped column without a width: a crowded table would break it at every word. */
const WRAP_MIN_WIDTH = 160;

/** Holds the dragged column's width, so a drag moves the column without rendering any row. */
const DRAG_WIDTH = "--column-drag-width";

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
  readonly set: (id: string, width: number) => void;
  /** Moves the column to `width`. The first call of a drag holds the other columns still. */
  readonly drag: (id: string, table: HTMLTableElement, width: number) => void;
  /** Ends the drag; without a call to `set` the column goes back to where it was. */
  readonly drop: (table: HTMLTableElement) => void;
}

function columnSize(
  column: Column,
  width: string | undefined,
  wrap: boolean,
  held: number | undefined,
  share: number,
): ColumnSize {
  const sized = width !== undefined;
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
    return { column, sized, cell, headStyle: { width: held, minWidth: held } };
  }
  const minWidth =
    column.minWidth ??
    (wrap ? Math.min(WRAP_MIN_WIDTH, column.maxWidth ?? WRAP_MIN_WIDTH) : undefined);
  return { column, sized, cell, ...(minWidth !== undefined && { headStyle: { minWidth } }) };
}

/**
 * Turns the columns' widths and wrapping into cell styles, and tracks a resize. Widths sit on
 * the header cells of an automatic table layout: columns without one share the space left.
 *
 * The first `sharing` visible columns divide one column's share of the window between them.
 */
export function useColumnSizes(
  columns: readonly Column[],
  visible: readonly { readonly id: string }[],
  layout: ColumnSizing | undefined,
  sharing: number,
) {
  const declared = React.useMemo(
    () => ({ widths: applyColumnWidths(columns, {}), wraps: applyColumnWraps(columns, {}) }),
    [columns],
  );
  const { widths, wraps } = layout ?? declared;
  // Every visible column's width when the drag began.
  const [held, setHeld] = React.useState<{ id: string; widths: Record<string, number> }>();
  const dragging = held && visible.some(({ id }) => id === held.id) ? held : undefined;

  const shareOf = (index: number) => (index < sharing ? WINDOW_SHARE / sharing : WINDOW_SHARE);
  const byId = new Map(columns.map((column) => [column.id, column]));
  const sizes = visible.map(({ id }, index) => {
    const width = widths[id];
    const size =
      dragging?.id === id
        ? `var(${DRAG_WIDTH})`
        : width === undefined
          ? undefined
          : `${String(width)}px`;
    return columnSize(
      byId.get(id)!,
      size,
      wraps[id] === true,
      dragging?.widths[id],
      shareOf(index),
    );
  });
  // With no column left to take the spare space, a full-width table would stretch them all.
  const exact = dragging !== undefined || (sizes.length > 0 && sizes.every(({ sized }) => sized));

  const resize: ColumnResize | undefined = layout?.resizing
    ? {
        limits: (column) => {
          const { min, max } = columnWidthLimits(column);
          const share = shareOf(visible.findIndex(({ id }) => id === column.id));
          return { min, max: Math.max(min, Math.min(max, Math.floor((innerWidth * share) / 100))) };
        },
        set: layout.onWidthChange,
        drag: (id, table, width) => {
          if (dragging === undefined) {
            const heads = Array.from(table.tHead?.rows[0]?.cells ?? []);
            setHeld({
              id,
              widths: Object.fromEntries(
                visible.map((column, index) => [
                  column.id,
                  heads[index]?.getBoundingClientRect().width ?? 0,
                ]),
              ),
            });
          }
          table.style.setProperty(DRAG_WIDTH, `${String(width)}px`);
        },
        drop: (table) => {
          table.style.removeProperty(DRAG_WIDTH);
          setHeld(undefined);
        },
      }
    : undefined;
  return {
    sizes,
    resize,
    tableStyle: exact ? { width: "max-content" } : undefined,
    /** Changes when a width or a wrap choice does, which can change the rows' heights. */
    signature: JSON.stringify([widths, wraps]),
  };
}
