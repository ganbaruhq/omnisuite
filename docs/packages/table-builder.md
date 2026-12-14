# [@omnisuite/table-builder](../../packages/table-builder/README.md)

## Round-trip a bookmarked table

Define one `TableConfig` for the route, UI and data adapter. Declare columns and filters separately. A filter can target a field that has no visible column. Avoid reserved filter names such as `sort`, `page`, `cursor`, `size` and `filters`.

1. Pass the router's search object to `parseTableSearch(config, raw)`. Unknown fields and malformed values are dropped.
2. Use the parsed state to render controls and request rows. Keep unrelated page state, such as the selected tab, outside the table.
3. When writing the URL, remove the keys in `TABLE_SEARCH_KEYS` from the old search object, then merge in `toTableSearch(config, state)`. It omits defaults. Simply merging into the old object can restore a cleared filter.

## Choose pagination

| Setting    | Default                                      | Alternative                        |
| ---------- | -------------------------------------------- | ---------------------------------- |
| `paging`   | `infinite` loads more rows                   | `pages` shows a footer pager       |
| `pageBy`   | `page` requests a page and size with a total | `cursor` uses continuation tokens  |
| `pageSize` | 20 rows                                      | Set the initial page or batch size |

Choose the control based on the interaction and the request format based on the API. Assign distinct `tableId` values when a route hosts multiple tables. Set `columnsStorage: false` to disable local column preferences.

## Bookmark the visible batch

Pass `onFirstVisibleRowChange={infinite.syncVisibleRow}` to `DataTable` alongside `rows={infinite.rows}`, where `infinite` is the defined `table.paging.infinite` slice. For a virtual list, call `infinite.syncVisibleRow(index)` with the zero-based first visible index in those rows, excluding overscan.

Scrolling across a batch boundary replaces the URL's `page` or `cursor`. Keep scroll reset disabled for these router writes. Prefetching leaves the address alone. A reload or shared link opens the start of that batch, and `LoadEarlier` can fetch preceding rows. Without the callback, the URL continues to track the first loaded batch.

## Use an external virtualizer

For an external query cache, start the query at `paging.position.startPage` and include that starting page in the cache key. Call `paging.position.reportPage(page)` with the request for the first visible row. It replaces the URL while keeping the starting page stable. An external link or history navigation supplies a fresh starting page.

Pass only the mounted rows to `DataTable` with a stable `getRowId` and a `virtualWindow`. Its `start` is the first mounted index in the loaded rows, including overscan. Its `offset` counts rows before the loaded range. Supply the full row count in `total`, the measured spacer heights in `paddingTop` and `paddingBottom`, and the virtualizer's `measureRow` ref. The parent scroll container owns both axes.

## Verify a reset

Open a filtered URL, clear the filter, then reload. The filter should remain cleared and unrelated query parameters should survive. Run `pnpm --filter @omnisuite/table-builder typecheck` for the package types.

### Readable table links

Use `parseTableQuery(query, defaultParseSearch)` and
`stringifyTableSearch(search, defaultStringifySearch)` at the router boundary.
Pass the complete parsed search to `parseTableSearch(config, search)` in route
validation. It reads only declared fields and returns typed filters. Use
`toTableSearch` for navigation. Choose field names distinct from page-owned keys.

For example, `?channel=email&channel=sms&time=2026-11-03~2026-11-12&page=4`
selects two channels and a date range. Presets use their own IDs. Existing
JSON and JSURL2 `filters` links still open. Explicit nested filters take
precedence over matching flat keys.

Set `views: { admins: { filters: { role: ["admin"] } } }` on a table to
resolve `?view=admins`. The application supplies saved filters and sort by ID.
Pagination retains the ID. Editing the filters or sort writes the resulting
values into the URL. Unknown IDs are ignored.

For a standalone advanced query builder, initialize the draft with
`parseQueryHash(location.hash)` and write `stringifyQueryHash(draft)` as the
fragment. This uses the whole fragment. The Base64URL payload is readable by
anyone with the link. Validate fields and operators before running a draft.
