---
"@omnisuite/table-builder": patch
---

Dragging a column no longer renders the rows: the widths go straight to the header cells, at most
once per frame, and saving the width renders only rows whose cells change. A drag starts from the
border without a jump, also below the column's minimum width, and keeps a scrolled table in place.
`useColumnSizes` also returns `cells`, a stable array for memoized rows. `ColumnResize.drop` now
takes whether to save.
