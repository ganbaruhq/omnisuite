import { sameJson } from "../json.ts";
import type { TableConfig } from "../config.ts";
import { initialState, type TableState } from "../state.ts";
import { SECTIONS } from "./sections.ts";
import type { RawSearch, TableSearch } from "./section.ts";

/** The URL search keys a table owns. A page keeps its own keys beside them. */
export const TABLE_SEARCH_KEYS: readonly (keyof TableSearch)[] = [
  "view",
  ...SECTIONS.flatMap((section) => section.keys),
];

const isRecord = (raw: unknown): raw is RawSearch =>
  typeof raw === "object" && raw !== null && !Array.isArray(raw);

/**
 * The table state in a URL search object, for the page's `validateSearch`. Unknown fields and
 * malformed values are dropped; it never throws.
 */
export function parseTableSearch<C extends TableConfig>(config: C, raw: unknown): TableState<C> {
  const search = isRecord(raw) ? raw : {};
  const id = typeof search.view === "number" ? String(search.view) : search.view;
  const view =
    typeof id === "string" && config.views && Object.hasOwn(config.views, id)
      ? config.views[id]
      : undefined;
  const source = view ? { ...view, ...search } : search;
  return SECTIONS.reduce(
    (state, section) => section.parse(config, source, state),
    view ? { ...initialState(config), view: String(id) } : initialState(config),
  );
}

/** The table's URL search keys for a state, with defaults left out. */
export const toTableSearch = <C extends TableConfig>(
  config: C,
  state: TableState<C>,
): TableSearch => {
  const result = Object.assign(
    {},
    ...SECTIONS.map((section) => section.write(config, state)),
  ) as TableSearch;

  if (state.view && config.views && Object.hasOwn(config.views, state.view)) {
    const saved = parseTableSearch(config, config.views[state.view]);
    if (sameJson(saved.filters, state.filters) && sameJson(saved.sort, state.sort)) {
      const { filters: _filters, sort: _sort, ...paging } = result;
      return { ...paging, view: state.view };
    }
  }
  return result;
};
