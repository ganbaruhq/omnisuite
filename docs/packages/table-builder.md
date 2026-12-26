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

The table calls `measureRow` again for each mounted row when a column's width or wrapping changes, so the virtualizer sees the new heights.

## Place the Columns button

| Table                                              | Button                                      |
| -------------------------------------------------- | ------------------------------------------- |
| `tableId`                                          | Right-aligned row between toolbar and table |
| `layout={useTableColumns(...)}`                    | Wherever the page renders `ColumnsMenu`     |
| `layout={false}`, or no `tableId`                  | None                                        |
| `columnVisibility`, `pinnedIds` or the other hooks | Whatever the page renders, as before        |

The default button needs a `tableId` because the page's path can't tell two tables apart. `useTableColumns` combines `useColumnVisibility`, `useColumnOrder` and `useColumnSizing` and keeps their storage keys, so moving to it keeps saved choices. With a `layout`, leave `columns` off `DataTable`: the layout holds them.

## Resize and wrap columns

Pass the result of `useColumnSizing({ columns, tableId })` as `columnSizing` to `DataTable` and `ColumnsMenu`. Declare `width`, `minWidth`, `maxWidth`, `resizable` and `wrap` on a column to set its starting point and limits.

**Resize.** The handles are hidden until the viewer turns on "Resize columns" in the menu; widths already set still apply. Then drag a header's right edge, or focus it and press Left or Right. Hold Shift for larger steps; Home and End go to the limits. Double-click (without dragging) or Enter fits the column to its header and the rows on screen, within its limits, and Escape cancels a drag. "Reset widths and wrapping" in the menu goes back to the declared widths. None of these sort the table.

**Fit to content.** The menu's "Fit to content" switch does the same for every column at once and is saved under `table-builder:<tableId>:fit`. Rows that arrive later can widen a column but not narrow it. Turning it off brings back the widths from before. Each column in the menu also has its own fit button, next to the wrap one; those choices are saved under `:fits`, and using the switch for all clears them. Resizing a column by hand turns the fit off for that column only. The last resizable column still takes the space that is left. A table that draws its own rows passes `useColumnSizes` a ref to an element around the table.

**Spare space.** A column with a width keeps it exactly. Columns without one share the space that is left, until the viewer resizes a column. From then on every other column keeps the width it had, so a resize moves no other edges, and only the last resizable column takes the space that is left. Once that one is resized itself, a column after it takes the space; with none, the table is as wide as its columns. When every visible column declares a width, the table is also as wide as their sum, so leave one without a `width` to fill the container.

**Text.** A column on one line ends in an ellipsis when its text doesn't fit its width or `maxWidth`. A wrapped column without a width keeps at least 160 pixels, or its `minWidth`.

**Small screens.** No width takes more than 60% of the window, unless the column's `minWidth` asks for it. Below 768 pixels the pinned columns divide that 60% between them, so the rest of the table can still scroll into view. The saved width doesn't change, so it returns on a larger window.

**Storage.** Whether the handles show is saved under `table-builder:<tableId>:resizing`. Choices that differ from the declared columns are saved under `table-builder:<tableId>:widths` and `table-builder:<tableId>:wraps`, and the widths the other columns keep under `table-builder:<tableId>:held`. Unknown columns and invalid values are ignored, and widths are brought back within the column's limits. `columnsStorage: false` keeps them out of `localStorage`. "Reset widths and wrapping" in the menu clears all of these except whether the handles show; it leaves order, pins and visibility alone.

**Cells with components.** The ellipsis works for plain text, a plain `div` or `p`, `Text` and `InlineCopyText`, whose copy button stays in view. In your own flex or grid cell, give the element that holds the text `min-w-0 truncate`, or it is clipped without an ellipsis.

**Translations.** The new messages are `wrapLabel`, `wrap`, `noWrap`, `resetSizing`, `resizing`, `resize`, `resizeHint` and `width`, under `table-builder.columns.`.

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
