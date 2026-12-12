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

## Verify a reset

Open a filtered URL, clear the filter, then reload. The filter should remain cleared and unrelated query parameters should survive. Run `pnpm --filter @omnisuite/table-builder typecheck` for the package types.
