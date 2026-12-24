import {
  applyColumnChoices,
  columnChoices,
  type ColumnVisibility,
} from "../../core/column-visibility.ts";
import type { ColumnDef } from "../../core/columns.ts";

/** The part of `localStorage` the column choices use. */
export type ChoiceStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

type Columns = readonly Pick<ColumnDef<never>, "id" | "hideable" | "defaultHidden">[];

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const isFlag = (value: unknown): value is boolean => typeof value === "boolean";

/** The browser's `localStorage`, or `undefined` on the server or where the browser denies it. */
export function browserStorage(): ChoiceStorage | undefined {
  try {
    return typeof window === "undefined" ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

/**
 * Every column's visibility: the choices saved under `key` over each column's declared default.
 * A missing, unreadable or malformed entry gives the defaults.
 */
export function loadColumnVisibility(
  storage: ChoiceStorage | undefined,
  key: string,
  columns: Columns,
): Record<string, boolean> {
  let saved: unknown;
  try {
    const raw = storage?.getItem(key);
    saved = raw == null ? undefined : JSON.parse(raw);
  } catch {
    saved = undefined;
  }
  return applyColumnChoices(columns, isRecord(saved) ? saved : {});
}

/**
 * Saves only the columns whose visibility differs from their declared default, and removes the
 * entry when none does. A storage that throws leaves the choices unsaved.
 */
export function saveColumnVisibility(
  storage: ChoiceStorage | undefined,
  key: string,
  columns: Columns,
  visibility: ColumnVisibility,
): void {
  const choices = columnChoices(columns, visibility);
  try {
    if (Object.keys(choices).length === 0) storage?.removeItem(key);
    else storage?.setItem(key, JSON.stringify(choices));
  } catch {
    // Quota exceeded or storage denied: the choices last until the page reloads.
  }
}

/** What a saved column preference holds. */
export type Preference = readonly string[] | boolean | Readonly<Record<string, unknown>>;

/** An empty list explicitly unpins all columns. A missing preference uses the table defaults. */
export function readPreference<T>(
  storage: ChoiceStorage | undefined,
  key: string,
  valid: (value: unknown) => value is T,
): T | undefined {
  try {
    const value: unknown = JSON.parse(storage?.getItem(key) ?? "null");
    if (valid(value)) return value;
  } catch {
    // Invalid JSON or storage denied.
  }
  return undefined;
}

export function writePreference(
  storage: ChoiceStorage | undefined,
  key: string,
  value?: Preference,
): void {
  try {
    if (value === undefined) storage?.removeItem(key);
    else storage?.setItem(key, JSON.stringify(value));
  } catch {
    // The in-memory preference still applies.
  }
}
