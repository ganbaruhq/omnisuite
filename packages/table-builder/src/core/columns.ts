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
}
