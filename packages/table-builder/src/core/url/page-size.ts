import type { TableConfig } from "../config.ts";
import { resolvePaging } from "../paging.ts";
import { numberFrom } from "./number.ts";

/**
 * The `size` key, in `pages` mode only: one of the table's declared sizes. Infinite mode has a
 * fixed batch size, so there it reads nothing.
 */
export function parsePageSize(config: TableConfig, raw: unknown): number | undefined {
  const { mode, sizes } = resolvePaging(config);
  if (mode !== "pages") return undefined;
  const size = numberFrom(raw);
  return size !== undefined && sizes.includes(size) ? size : undefined;
}

/** The `size` key for a size, left out at the default and in infinite mode. */
export function writePageSize(config: TableConfig, size: number): { readonly size?: number } {
  const paging = resolvePaging(config);
  return paging.mode === "pages" && size !== paging.size ? { size } : {};
}
