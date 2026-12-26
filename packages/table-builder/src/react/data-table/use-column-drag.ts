import * as React from "react";
import type { ColumnWidths } from "../../core/column-sizing.ts";
import type { ColumnDef } from "../../core/columns.ts";
import type { ColumnSizing } from "../columns-menu/use-column-sizing.ts";
import { HeldStyles } from "./held-styles.ts";

type Column = ColumnDef<never>;

interface Drag {
  readonly id: string;
  readonly table: HTMLTableElement;
  /** Every visible column's width when the drag began. */
  readonly widths: Record<string, number>;
  readonly styles: HeldStyles;
  /** The table's width when the drag began, if it was scrolled sideways. */
  readonly extent: number | undefined;
  width: number;
  /** The choices at the release. The drag's styles stay until React has rendered the next ones. */
  released?: ColumnSizing;
}

/** The visible columns' widths as drawn. */
export function drawnWidths(table: HTMLTableElement, visible: readonly { readonly id: string }[]) {
  const heads = table.tHead?.rows[0]?.cells;
  return Object.fromEntries(
    visible.map(({ id }, index) => [id, heads?.[index]?.getBoundingClientRect().width ?? 0]),
  );
}

/**
 * Once the viewer has resized a column, the one column that takes the spare space, so the others
 * can stay as they are: the last resizable one, or whatever comes after it if that has a width.
 */
export function spareColumn(visible: readonly Column[], hasWidth: (id: string) => boolean) {
  const last = visible.at(-1);
  const resizable = visible.filter((column) => column.resizable !== false).at(-1);
  return [resizable, last].find((column) => column !== undefined && !hasWidth(column.id))?.id;
}

function isScrolled(table: HTMLElement): boolean {
  for (let element = table.parentElement; element; element = element.parentElement) {
    if (element.scrollLeft !== 0) return true;
  }
  return false;
}

/** `calc()` tells the drag's widths from the ones React renders. */
const px = (width: number) => `calc(${String(width)}px)`;

function setWidth(styles: HeldStyles, head: HTMLElement, width: number, cut: boolean) {
  styles.set(head, "width", px(width));
  styles.set(head, "min-width", px(width));
  if (cut) styles.set(head, "max-width", px(width));
}

/** Puts the drag's widths on the header cells. */
function hold(drag: Drag, shown: readonly Column[], widths: ColumnWidths) {
  const { id, table, styles, extent } = drag;
  const heads = table.tHead?.rows[0]?.cells;
  const spare = spareColumn(shown, (other) => other === id || widths[other] !== undefined);
  let total = 0;
  shown.forEach((column, index) => {
    const head = heads?.[index];
    if (!head) return;
    const drawn = drag.widths[column.id] ?? head.getBoundingClientRect().width;
    if (column.id === spare) {
      styles.set(head, "width", "unset");
      styles.set(head, "min-width", px(Math.min(drawn, column.minWidth ?? 0)));
      styles.set(head, "max-width", "unset");
      return;
    }
    const width = column.id === id ? drag.width : drawn;
    total += width;
    setWidth(styles, head, width, column.resizable !== false);
    if (column.id !== id) return;
    for (const body of table.tBodies) {
      for (const row of body.rows) {
        const cell = row.cells[index];
        if (cell?.colSpan === 1) cell.dataset.columnDragged = "";
      }
    }
  });
  table.dataset.columnDrag = "";
  // With no column to take the spare space, a full-width table would stretch them all.
  if (spare === undefined) styles.set(table, "width", px(total));
  if (extent === undefined) return;
  // A table that gets narrower than its scroll position would pull the columns from the pointer.
  if (spare === undefined) styles.set(table, "--column-drag-extent", px(extent));
  else styles.set(table, "min-width", px(extent));
}

function clear({ table, styles }: Drag) {
  styles.release();
  delete table.dataset.columnDrag;
  for (const cell of table.querySelectorAll<HTMLElement>("[data-column-dragged]")) {
    delete cell.dataset.columnDragged;
  }
}

/**
 * Drags a column by writing to the header cells, without a React render: that would render every
 * row. `shown` are the visible columns and `widths` the ones that have a width.
 */
export function useColumnDrag(
  shown: readonly Column[],
  widths: ColumnWidths,
  layout: ColumnSizing | undefined,
) {
  const current = React.useRef<Drag>(undefined);
  React.useLayoutEffect(() => {
    const drag = current.current;
    if (!drag) return;
    const { released } = drag;
    const done = released
      ? layout?.widths !== released.widths ||
        layout.held !== released.held ||
        layout.fits !== released.fits
      : !shown.some(({ id }) => id === drag.id);
    if (done) {
      current.current = undefined;
      clear(drag);
    } else {
      // Something else rendered meanwhile, perhaps with new rows.
      hold(drag, shown, widths);
    }
  });

  return {
    /** Moves the column to `width`. The first call of a drag holds the other columns still. */
    drag(id: string, table: HTMLTableElement, width: number) {
      const active = current.current;
      if (active && active.id === id && active.table === table && !active.released) {
        const change = width - active.width;
        active.width = width;
        const head = table.tHead?.rows[0]?.cells[shown.findIndex((column) => column.id === id)];
        if (head) setWidth(active.styles, head, width, true);
        if (table.style.width.startsWith("calc(")) {
          active.styles.set(table, "width", px(parseFloat(table.style.width.slice(5)) + change));
        }
        return;
      }
      const drawn = drawnWidths(table, shown);
      const extent = isScrolled(table) ? table.getBoundingClientRect().width : undefined;
      if (active) clear(active);
      const next = { id, table, widths: drawn, styles: new HeldStyles(), extent, width };
      current.current = next;
      hold(next, shown, widths);
    },
    /** Ends the drag: saves the column's width, or without `save` puts it back. */
    drop(save: boolean) {
      const drag = current.current;
      if (!drag || drag.released) return;
      if (!save || !layout) {
        current.current = undefined;
        clear(drag);
        return;
      }
      drag.released = layout;
      // What is on screen is already right, so rendering it can wait for the viewer's next input.
      React.startTransition(() => layout.onWidthChange(drag.id, drag.width, drag.widths));
    },
  };
}
