import type { SortKey, TableConfig } from "./config.ts";

/** Whether the header can sort by this id: it names a column declared `sortable`. */
export const isSortable = (config: TableConfig, id: string): boolean =>
  config.columns.some((column) => column.id === id && column.sortable === true);

/** The order while the viewer has picked none: the declared `defaultSort`, or the server's. */
export const defaultSort = (config: TableConfig): readonly SortKey[] => config.defaultSort ?? [];

/** Keeps the keys that name sortable columns, each id once. */
export function sanitizeSort(config: TableConfig, sort: readonly SortKey[]): readonly SortKey[] {
  const seen = new Set<string>();
  return sort.filter(({ id }) => {
    if (seen.has(id) || !isSortable(config, id)) return false;
    seen.add(id);
    return true;
  });
}

export const sameSort = (a: readonly SortKey[], b: readonly SortKey[]): boolean =>
  a.length === b.length &&
  a.every((key, index) => key.id === b[index]?.id && key.desc === b[index]?.desc);

/** `-joined,name`: ids joined by commas, `-` for descending. */
export const encodeSort = (sort: readonly SortKey[]): string =>
  sort.map(({ id, desc }) => (desc ? `-${id}` : id)).join(",");

/** The reverse of `encodeSort`, unchecked. Anything but text gives no keys. */
export const decodeSort = (raw: unknown): readonly SortKey[] =>
  typeof raw !== "string"
    ? []
    : raw.split(",").flatMap((part) => {
        const desc = part.startsWith("-");
        const id = desc ? part.slice(1) : part;
        return id === "" ? [] : [{ id, desc }];
      });
