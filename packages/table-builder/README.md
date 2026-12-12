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
