import * as React from "react";
import {
  parseTableQuery,
  type TableConfig,
  stringifyTableSearch,
  TABLE_SEARCH_KEYS,
  type TableSearch,
} from "@omnisuite/table-builder/core";
import type { TableLocation } from "@omnisuite/table-builder/react";

type Search = Readonly<Record<string, unknown>>;

/** A search value as a router's default JSON encoding reads it: JSON when it parses, text otherwise. */
function parseValue(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

/** The reverse: text stays bare unless it would read back as something else. */
const stringifyValue = (value: unknown) =>
  typeof value === "string" && typeof parseValue(value) === "string"
    ? value
    : JSON.stringify(value);

export const parseSearch = (query: string): Search =>
  parseTableQuery(query, (rawQuery) =>
    Object.fromEntries(
      [...new URLSearchParams(rawQuery)].map(([key, raw]) => [key, parseValue(raw)]),
    ),
  );

export function stringifySearch(search: Search): string {
  return stringifyTableSearch(search, serialize);
}

function serialize(search: Search): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) {
    if (value !== undefined) params.set(key, stringifyValue(value));
  }
  const query = params.toString();
  return query === "" ? "" : `?${query}`;
}

export interface FakeUrl extends TableLocation {
  /** The query string, as the address bar shows it. */
  readonly href: string;
  /** How many history entries the page has made. */
  readonly entries: number;
  readonly lastWrite: "none" | "push" | "replace";
}

/**
 * An in-memory address bar standing in for the page's router. The page keeps its own keys (here
 * anything but the table's) beside the table's.
 */
export function useFakeUrl(initial = "", config?: TableConfig): FakeUrl {
  const [url, setUrl] = React.useState({
    href: initial,
    entries: 1,
    lastWrite: "none" as FakeUrl["lastWrite"],
  });
  const search = React.useMemo(() => parseSearch(url.href), [url.href]);
  const navigate = React.useCallback(
    (table: TableSearch, { replace }: { replace: boolean }) => {
      setUrl((current) => {
        const own = Object.entries(parseSearch(current.href)).filter(
          ([key]) =>
            !config?.filters?.some((field) => field.name === key) &&
            !(TABLE_SEARCH_KEYS as readonly string[]).includes(key),
        );
        return {
          href: stringifySearch({ ...Object.fromEntries(own), ...table }),
          entries: current.entries + (replace ? 0 : 1),
          lastWrite: replace ? "replace" : "push",
        };
      });
    },
    [config],
  );
  return { ...url, search, navigate };
}

/** The address bar, decoded so the `filters` value reads plainly. */
export function AddressBar({ url }: { readonly url: FakeUrl }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs text-muted-foreground">
      <dt>URL</dt>
      <dd>
        <output aria-label="URL search" className="font-mono break-all text-foreground">
          {decodeURIComponent(url.href) || "(empty)"}
        </output>
      </dd>
      <dt>History</dt>
      <dd>
        <output aria-label="History">
          {url.entries} {url.entries === 1 ? "entry" : "entries"}, last write: {url.lastWrite}
        </output>
      </dd>
    </dl>
  );
}
