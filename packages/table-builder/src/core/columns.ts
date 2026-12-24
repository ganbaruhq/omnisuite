import type { Screen } from "./breakpoints.ts";

/**
 * A table column, declared once by the page. The header, the "Columns" menu and sort all read it.
 *
 * `Cell` is what the renderer returns; `/core` has no React, so `/react` fixes it to `ReactNode`
 * (`DataTableColumn`).
 */
export interface ColumnDef<Row, Cell = unknown> {
  /** Unique within the table; the key for column visibility and sort. */
  readonly id: string;
  /** The header text, also the column's name in the "Columns" menu. */
  readonly label: string;
  /**
   * Renders the row's cell. Without it the cell shows `row[id]` when that is a string or a
   * number. On small screens, moving details of hidden columns into the first cell is this
   * renderer's job.
   */
  readonly cell?: (row: Row) => Cell;
  /** Whether the viewer may hide the column from the "Columns" menu. Defaults to `true`. */
  readonly hideable?: boolean;
  /**
   * Whether a hideable column starts hidden until the viewer shows it from the "Columns" menu.
   * Defaults to `false`. A column that isn't hideable always shows.
   */
  readonly defaultHidden?: boolean;
  /** Whether the header sorts the table (server-side). Defaults to `false`. */
  readonly sortable?: boolean;
  /** The narrowest screen the column shows on. Defaults to `sm`, every screen. */
  readonly minScreen?: Screen;
  /**
   * The starting width in pixels, padding included. Without it the column fits its content.
   * Leave at least one column without a width, so the table still fills its container.
   */
  readonly width?: number;
  /** The narrowest the column gets, in pixels. Without it a viewer can resize down to 64. */
  readonly minWidth?: number;
  /** The widest its content or a viewer makes the column, in pixels. Resizing stops at 1000 without it. */
  readonly maxWidth?: number;
  /** Whether the viewer may resize the column, in a table with a `columnSizing`. Defaults to `true`. */
  readonly resizable?: boolean;
  /** Whether the cells' text wraps until the viewer chooses otherwise. Defaults to `false`. */
  readonly wrap?: boolean;
}
