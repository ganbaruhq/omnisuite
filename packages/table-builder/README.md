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
