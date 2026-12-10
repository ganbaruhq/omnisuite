import type { TableConfig } from "../config.ts";
import { initialState, type TableState } from "../state.ts";
import { SECTIONS } from "./sections.ts";
import type { RawSearch, TableSearch } from "./section.ts";

/** The URL search keys a table owns. A page keeps its own keys beside them. */
export const TABLE_SEARCH_KEYS: readonly (keyof TableSearch)[] = SECTIONS.flatMap(
  (section) => section.keys,
);

const isRecord = (raw: unknown): raw is RawSearch =>
  typeof raw === "object" && raw !== null && !Array.isArray(raw);

/**
 * The table state in a URL search object, for the page's `validateSearch`. Unknown fields and
 * malformed values are dropped; it never throws.
 */
export function parseTableSearch<C extends TableConfig>(config: C, raw: unknown): TableState<C> {
  const search = isRecord(raw) ? raw : {};
  return SECTIONS.reduce(
    (state, section) => section.parse(config, search, state),
    initialState(config),
  );
}

/** The table's URL search keys for a state, with defaults left out. */
export const toTableSearch = <C extends TableConfig>(
  config: C,
  state: TableState<C>,
): TableSearch =>
  Object.assign({}, ...SECTIONS.map((section) => section.write(config, state))) as TableSearch;
