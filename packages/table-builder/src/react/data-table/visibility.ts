import { isShownAt, type Screen } from "../../core/breakpoints.ts";
import type { ColumnDef } from "../../core/columns.ts";

/**
 * Which columns show, by id: a column shows when its screen-width rule allows it on `screen`
 * and the viewer's `columnVisibility` does not hide it (`false` hides; a missing id shows).
 */
export function visibleColumns(
  columns: readonly ColumnDef<never, unknown>[],
  screen: Screen,
  columnVisibility: Readonly<Record<string, boolean>> = {},
): Record<string, boolean> {
  return Object.fromEntries(
    columns.map((column) => [
      column.id,
      isShownAt(column, screen) && columnVisibility[column.id] !== false,
    ]),
  );
}
