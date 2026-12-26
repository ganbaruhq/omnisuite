import type { ColumnDef } from "./columns.ts";

type Column = Pick<
  ColumnDef<never>,
  "id" | "width" | "minWidth" | "maxWidth" | "resizable" | "wrap"
>;

/** Column widths in pixels, by id. A missing column fits its content. */
export type ColumnWidths = Readonly<Record<string, number>>;

/** Whether each column's text wraps, by id. */
export type ColumnWraps = Readonly<Record<string, boolean>>;

/** The bounds of a column that declares no `minWidth` or `maxWidth`. */
export const COLUMN_MIN_WIDTH = 64;
export const COLUMN_MAX_WIDTH = 1000;

/** The `localStorage` keys that hold a table's widths, wrap choices and resize switch. */
export function columnSizingStorageKeys(tableId: string) {
  return {
    widths: `table-builder:${tableId}:widths`,
    held: `table-builder:${tableId}:held`,
    wraps: `table-builder:${tableId}:wraps`,
    fit: `table-builder:${tableId}:fit`,
    fits: `table-builder:${tableId}:fits`,
    resizing: `table-builder:${tableId}:resizing`,
  } as const;
}

/** The narrowest and widest a column may be set to. `minWidth` wins over a smaller `maxWidth`. */
export function columnWidthLimits({ minWidth, maxWidth }: Pick<Column, "minWidth" | "maxWidth">) {
  const min = minWidth ?? Math.min(COLUMN_MIN_WIDTH, maxWidth ?? COLUMN_MIN_WIDTH);
  return { min, max: Math.max(min, maxWidth ?? COLUMN_MAX_WIDTH) };
}

/** `width` in whole pixels, within the column's limits. */
export function clampColumnWidth(column: Column, width: number): number {
  const { min, max } = columnWidthLimits(column);
  return Math.min(max, Math.max(min, Math.round(width)));
}

const own = (choices: Readonly<Record<string, unknown>>, id: string) =>
  Object.hasOwn(choices, id) ? choices[id] : undefined;

const isWidth = (width: unknown): width is number =>
  typeof width === "number" && Number.isFinite(width) && width > 0;

function chosenWidth(column: Column, choices: Readonly<Record<string, unknown>>) {
  const width = own(choices, column.id);
  return column.resizable !== false && isWidth(width) ? clampColumnWidth(column, width) : undefined;
}

const declaredWidth = (column: Column) =>
  column.width === undefined ? undefined : clampColumnWidth(column, column.width);

/**
 * The width of every column that has one: the viewer's `choices` over each declared `width`. A
 * choice for a removed column, for a column that isn't resizable, or that isn't a positive
 * number is ignored; one outside the column's limits is brought back within them.
 */
export function applyColumnWidths(
  columns: readonly Column[],
  choices: Readonly<Record<string, unknown>>,
): Record<string, number> {
  const widths: Record<string, number> = {};
  for (const column of columns) {
    const width = chosenWidth(column, choices) ?? declaredWidth(column);
    if (width !== undefined) widths[column.id] = width;
  }
  return widths;
}

/**
 * The valid widths in `held`, which columns keep while another is resized. They are what the
 * browser drew, so the columns' limits don't apply, nor does `resizable`.
 */
export function heldColumnWidths(
  columns: readonly Pick<Column, "id">[],
  held: Readonly<Record<string, unknown>>,
): Record<string, number> {
  const widths: Record<string, number> = {};
  for (const { id } of columns) {
    const width = own(held, id);
    if (isWidth(width)) widths[id] = width;
  }
  return widths;
}

/** Only the widths worth saving: valid ones that differ from the column's declared `width`. */
export function columnWidthChoices(
  columns: readonly Column[],
  widths: ColumnWidths,
): Record<string, number> {
  const choices: Record<string, number> = {};
  for (const column of columns) {
    const width = chosenWidth(column, widths);
    if (width !== undefined && width !== declaredWidth(column)) choices[column.id] = width;
  }
  return choices;
}

/**
 * Whether each column wraps: the viewer's `choices` over each declared `wrap`. A choice for a
 * removed column, or that isn't a boolean, is ignored.
 */
export function applyColumnWraps(
  columns: readonly Column[],
  choices: Readonly<Record<string, unknown>>,
): Record<string, boolean> {
  return Object.fromEntries(
    columns.map((column) => {
      const wrap = own(choices, column.id);
      return [column.id, typeof wrap === "boolean" ? wrap : column.wrap === true];
    }),
  );
}

/** Whether each column fits its content: the viewer's `choices` over the switch for all, `fit`. */
export function applyColumnFits(
  columns: readonly Pick<Column, "id">[],
  choices: Readonly<Record<string, unknown>>,
  fit: boolean,
): Record<string, boolean> {
  return Object.fromEntries(
    columns.map(({ id }) => {
      const choice = own(choices, id);
      return [id, typeof choice === "boolean" ? choice : fit];
    }),
  );
}

/** Only the fit choices that differ from the switch for all columns. */
export function columnFitChoices(
  columns: readonly Pick<Column, "id">[],
  fits: Readonly<Record<string, boolean>>,
  fit: boolean,
): Record<string, boolean> {
  const applied = applyColumnFits(columns, fits, fit);
  return Object.fromEntries(columns.flatMap(({ id }) => (applied[id] === fit ? [] : [[id, !fit]])));
}

/** Only the wrap choices that differ from the column's declared `wrap`. */
export function columnWrapChoices(
  columns: readonly Column[],
  wraps: ColumnWraps,
): Record<string, boolean> {
  const applied = applyColumnWraps(columns, wraps);
  return Object.fromEntries(
    columns
      .filter((column) => applied[column.id] !== (column.wrap === true))
      .map((column) => [column.id, applied[column.id] === true]),
  );
}
