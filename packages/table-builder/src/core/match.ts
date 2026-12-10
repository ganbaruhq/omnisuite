import type { FilterOperator } from "./filters/types.ts";

/**
 * A date range resolved to instants, as `resolveDateRange` returns it: a preset has no `to`.
 * Both ends are included.
 */
export interface InstantRange {
  readonly from?: Date;
  readonly to?: Date;
}

/** A cell as text, or `undefined` when it holds nothing a text filter can compare. */
function cellText(cell: unknown): string | undefined {
  if (typeof cell === "string") return cell;
  if (typeof cell === "number" || typeof cell === "bigint" || typeof cell === "boolean") {
    return String(cell);
  }
  return undefined;
}

/** A cell as epoch milliseconds: a `Date`, an ISO string or a number; `NaN` otherwise. */
function cellTime(cell: unknown): number {
  if (cell instanceof Date) return cell.getTime();
  if (typeof cell === "string") return Date.parse(cell);
  if (typeof cell === "number") return cell;
  return Number.NaN;
}

/**
 * The default in-browser matcher for each public operator. Each takes the row's cell and the
 * field's value, and matches every row while the field is unset (`undefined`), so a page's
 * `match` can join them with `&&`.
 */
export const matchers = {
  /** The cell contains the text, ignoring case. */
  like: (cell: unknown, value: string | undefined): boolean =>
    value === undefined || (cellText(cell)?.toLowerCase().includes(value.toLowerCase()) ?? false),

  /** The cell is the value. A number cell compares as its digits. */
  eq: (cell: unknown, value: string | undefined): boolean =>
    value === undefined || cellText(cell) === value,

  /** The cell is one of the values or, for a list cell, holds one of them. */
  in: (cell: unknown, values: readonly string[] | undefined): boolean => {
    if (values === undefined || values.length === 0) return true;
    const cells: readonly unknown[] = Array.isArray(cell) ? cell : [cell];
    return cells.some((item) => {
      const text = cellText(item);
      return text !== undefined && values.includes(text);
    });
  },

  /** The cell's instant lies in the range, both ends included. */
  between: (cell: unknown, range: InstantRange | undefined): boolean => {
    if (range === undefined) return true;
    const time = cellTime(cell);
    if (Number.isNaN(time)) return false;
    return (
      (range.from === undefined || time >= range.from.getTime()) &&
      (range.to === undefined || time <= range.to.getTime())
    );
  },
} as const satisfies Record<FilterOperator, (cell: unknown, value: never) => boolean>;

/** The default matchers, by public operator name. */
export type Matchers = typeof matchers;
