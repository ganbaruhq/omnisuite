# @omnisuite/table-builder

Use `/core` to validate URL state without React. Use `/react` for table controls, filter chips and the query builder. The React integration requires React 19 and React DOM 19.

```ts
import { parseTableSearch, toTableSearch, type TableConfig } from "@omnisuite/table-builder/core";

export function normalizeSearch(config: TableConfig, raw: unknown) {
  const state = parseTableSearch(config, raw);
  return toTableSearch(config, state);
}
```

In the React app, import both stylesheets once in this order.

```ts
import "@omnisuite/ui/globals.css";
import "@omnisuite/table-builder/styles.css";
```

[Table state and pagination guide](../../docs/packages/table-builder.md)

## The Columns button

Give a table a `tableId` and it shows a "Columns" button in its own row, under the
toolbar. Viewers can hide, reorder, pin, wrap and resize columns, and their choices
are saved in `localStorage` under that id.

```tsx
<DataTable tableId="members" columns={COLUMNS} rows={members} empty={null} />
```

To put the button somewhere else, call `useTableColumns` and pass its result to both
components. They can be anywhere on the page.

```tsx
const layout = useTableColumns({ tableId: "members", columns: COLUMNS, defaultPins: ["name"] });

<PageHeader actions={<ColumnsMenu layout={layout} />} />
<DataTable layout={layout} rows={members} empty={null} />
```

`useTableColumns` takes the same options as `useColumnOrder`. Leave the button out with
`layout={false}` or without a `tableId`. A table that already gets `columnVisibility`,
`pinnedIds`, `columnBorders` or `columnSizing` never adds a button of its own.

## Column order and pinning

The basic `ColumnsMenu` shows visibility choices. Pass the menu props from
`useColumnOrder` to also offer drag handles, arrow-key reordering, pinning,
column borders and a reset button.

```tsx
const options = { tableId: "members", columns };
const visibility = useColumnVisibility(options);
const order = useColumnOrder({ ...options, defaultPins: ["name"] });

<DataTable
  columns={order.columns}
  pinnedIds={order.pinnedIds}
  columnBorders={order.columnBorders}
  columnVisibility={visibility.columnVisibility}
  toolbar={<ColumnsMenu {...order.menu} {...visibility} />}
  rows={members}
  empty={null}
/>;
```

Set `pinnedStart` to lock leading columns, such as an action column. Use
`hideable: false` on those columns. Viewers can reorder within each group and
use the pin button to switch groups. Reset restores the declared order and
pins while retaining visibility and border choices. Pass `columnsStorage: false`
to both hooks for ephemeral preferences.

For a custom table, filter `order.columns` by screen and visibility first.
Call `const { tableRef, pin } = usePinnedColumns(visibleColumns, order.pinnedIds)`.
Set `ref={tableRef}` and `data-column-borders={order.columnBorders || undefined}`
on the table. Spread `pin(index, true)` on header cells and `pin(index)` on
data cells. Omit these props on full-width group or spacer rows.

## Column widths and wrapping

`tableId` and `useTableColumns` include this. With the separate hooks, call
`useColumnSizing` with the same options as the other column hooks, then pass
the result to both `DataTable` and `ColumnsMenu`. Viewers can then resize columns
from the header, after turning on "Resize columns" in the menu, and choose which ones wrap.

```tsx
const columnSizing = useColumnSizing(options);

<DataTable
  columnSizing={columnSizing}
  toolbar={<ColumnsMenu {...order.menu} {...visibility} columnSizing={columnSizing} />}
  {...rest}
/>;
```

It works without `useColumnOrder` too: pass `columns` to `ColumnsMenu` as usual.
Columns can declare their starting point and limits, all optional:

| Field       | Default           | Effect                                                      |
| ----------- | ----------------- | ----------------------------------------------------------- |
| `width`     | fits the content  | Starting width in pixels, padding included                  |
| `minWidth`  | 64 for resizing   | Narrowest the column gets                                   |
| `maxWidth`  | 1000 for resizing | Widest its content or a viewer makes it                     |
| `resizable` | `true`            | `false` removes the resize handle and ignores a saved width |
| `wrap`      | `false`           | Wraps the text until the viewer chooses otherwise           |

`width`, `minWidth`, `maxWidth` and `wrap` also apply without `useColumnSizing`.
See the [guide](../../docs/packages/table-builder.md#resize-and-wrap-columns) for
keyboard use, small screens and cells that hold components.
