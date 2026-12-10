import type { TableConfig } from "./config.ts";
import type { FilterValues } from "./filters/types.ts";
import type { TableRequest } from "./request.ts";

/**
 * A table's filter adapter: app code beside the API call. `request` turns the server-side
 * fields into the API's typed params, with no I/O; `match` keeps a loaded row when it passes the
 * fields filtered in the browser. A table may use either or both, field by field.
 */
export interface FilterAdapter<
  C extends TableConfig = TableConfig,
  Row = unknown,
  Params = unknown,
> {
  request?(request: TableRequest<C>): Params;
  match?(row: Row, filters: FilterValues<C>): boolean;
}

/** The loaded rows `match` keeps; the same array when the adapter has no `match`. */
export function matchRows<C extends TableConfig, Row, R extends Row>(
  adapter: FilterAdapter<C, Row>,
  rows: readonly R[],
  filters: FilterValues<C>,
): readonly R[] {
  const { match } = adapter;
  return match === undefined ? rows : rows.filter((row) => match(row, filters));
}

/** `values` behind a proxy that notes each field read into `read`. */
const tracked = <T extends object>(values: T, read: Set<string>): T =>
  new Proxy(values, {
    get(target, key, receiver) {
      if (typeof key === "string") read.add(key);
      return Reflect.get(target, key, receiver) as unknown;
    },
    has(target, key) {
      if (typeof key === "string") read.add(key);
      return Reflect.has(target, key);
    },
  });

/** Runs adapter code for the reads it makes; what it returns or throws doesn't matter. */
function probe(run: () => unknown): void {
  try {
    run();
  } catch {
    // An adapter may throw on a probe's values; the reads before it still count.
  }
}

/**
 * The declared filter fields neither `request` nor `match` reads, in declaration order, or
 * `undefined` while `match` has no row to read them with.
 *
 * `request` runs on the current request. `match` runs on the first loaded row twice: with the
 * current filters, and with every field unset, which reads past a field that rules the row out
 * when the matchers join with `&&`.
 */
export function unhandledFields<C extends TableConfig, Row>(
  config: C,
  adapter: FilterAdapter<C, Row>,
  request: TableRequest<C>,
  rows: readonly Row[],
): readonly string[] | undefined {
  const { request: toParams, match } = adapter;
  if (match !== undefined && rows.length === 0) return undefined;
  const read = new Set<string>();
  if (toParams !== undefined) {
    probe(() => toParams({ ...request, filters: tracked(request.filters, read) }));
  }
  if (match !== undefined) {
    const row = rows[0] as Row;
    probe(() => match(row, tracked(request.filters, read)));
    probe(() => match(row, tracked({} as FilterValues<C>, read)));
  }
  return (config.filters ?? []).map(({ name }) => name).filter((name) => !read.has(name));
}
