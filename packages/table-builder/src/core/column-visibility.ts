import type { ColumnDef } from "./columns.ts";

type Column = Pick<ColumnDef<never>, "id" | "hideable" | "defaultHidden">;

/** Which columns the viewer shows, by id: `false` hides a column. */
export type ColumnVisibility = Readonly<Record<string, boolean>>;

const hideable = (column: Column) => column.hideable !== false;
const shownByDefault = (column: Column) => !hideable(column) || column.defaultHidden !== true;

/** The `localStorage` key that holds a table's column choices. */
export function columnsStorageKey(tableId: string): string {
  return `table-builder:${tableId}:columns`;
}

/**
 * The viewer's column choices: only the hideable columns whose visibility differs from their
 * declared default. A column missing from `visibility` is at its default.
 */
export function columnChoices(
  columns: readonly Column[],
  visibility: ColumnVisibility,
): Record<string, boolean> {
  const choices: Record<string, boolean> = {};
  for (const column of columns) {
    const shown = visibility[column.id];
    if (hideable(column) && shown !== undefined && shown !== shownByDefault(column)) {
      choices[column.id] = shown;
    }
  }
  return choices;
}

/**
 * Every column's visibility: the viewer's `choices` over each column's declared default. A
 * column added since the choices were made shows its default; a choice for a removed column,
 * for a column that isn't hideable, or that isn't a boolean is ignored.
 */
export function applyColumnChoices(
  columns: readonly Column[],
  choices: Readonly<Record<string, unknown>>,
): Record<string, boolean> {
  return Object.fromEntries(
    columns.map((column) => {
      const choice = Object.hasOwn(choices, column.id) ? choices[column.id] : undefined;
      return [
        column.id,
        hideable(column) && typeof choice === "boolean" ? choice : shownByDefault(column),
      ];
    }),
  );
}
