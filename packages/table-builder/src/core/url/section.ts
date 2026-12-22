import type { TableConfig } from "../config.ts";
import type { TableState } from "../state.ts";

/**
 * The table's part of the URL search, as the router's default JSON encoding gives it: objects and
 * numbers already parsed. Every key is optional; a value at its default is left out.
 */
export interface TableSearch {
  readonly view?: string;
  /** One object keyed by field name. */
  readonly filters?: Readonly<Record<string, unknown>>;
  /** Sort ids joined by commas, `-` for descending: `-createdAt,name`. */
  readonly sort?: string;
  /** Counted from 1. */
  readonly page?: number;
  readonly cursor?: string;
  readonly size?: number;
}

/** A raw search object: a router's parsed search, or anything else. */
export type RawSearch = Readonly<Record<string, unknown>>;

/** One part of the table's URL state. `search.ts` folds over every section. */
export interface UrlSection {
  readonly keys: readonly (keyof TableSearch)[];
  /** Reads its keys onto the state, dropping what it can't use. It never throws. */
  parse<C extends TableConfig>(config: C, raw: RawSearch, state: TableState<C>): TableState<C>;
  /** Its keys for the state, leaving out values at their defaults. */
  write<C extends TableConfig>(config: C, state: TableState<C>): TableSearch;
}
