---
"@omnisuite/table-builder": minor
---

Show a "Columns" button by default on a `DataTable` with a `tableId`. `useTableColumns` returns the same choices as one `layout`, so a page can place `ColumnsMenu` anywhere; `layout={false}` hides the button. Tables without a `tableId` are unchanged.

Add a wrap choice per column and resizable columns, turned on with "Resize columns" in the menu. Choices are saved in `localStorage`. Columns can declare `width`, `minWidth`, `maxWidth`, `resizable` and `wrap`; `useColumnSizing` provides this part alone.
