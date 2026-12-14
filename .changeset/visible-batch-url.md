---
"@omnisuite/table-builder": minor
---

Pass `onFirstVisibleRowChange={infinite.syncVisibleRow}` to DataTable to keep the visible page or cursor in the URL without adding history entries or discarding loaded rows.

DataTable also accepts a measured virtual window with spacer heights, absolute row numbers and a sticky header. External query caches can use `paging.position` to keep their opening request stable while the reader scrolls.
