# @omnisuite/table-builder

## 0.4.3

### Patch Changes

- Updated dependencies [ee93752]
- Updated dependencies [8b8472e]
  - @omnisuite/ui@0.13.0

## 0.4.2

### Patch Changes

- Updated dependencies
- Updated dependencies [3df74ce]
  - @omnisuite/ui@0.12.0

## 0.4.1

### Patch Changes

- Updated dependencies [f17d2bc]
- Updated dependencies [f17d2bc]
- Updated dependencies [f17d2bc]
- Updated dependencies [b5848b5]
  - @omnisuite/ui@0.11.0

## 0.4.0

### Minor Changes

- dffadc5: Resizing a column no longer moves the others: each keeps the width it had, also after a reload,
  and only the last one takes the spare space. The resize handles are also wider, above all on
  touch screens.
- dffadc5: Add "Fit to content" to the "Columns" menu, which makes a column as wide as its header and rows: a
  switch for all columns, and a button on each one. It is on by default with `useColumnSizing`, and
  resizing a column turns it off for that column only.
- dffadc5: Export `useColumnSizes` and `ResizeHandle`, so a table that draws its own rows can resize and wrap
  its columns as `DataTable` does.

### Patch Changes

- dffadc5: Dragging a column no longer renders the rows: the widths go straight to the header cells, at most
  once per frame, and saving the width renders only rows whose cells change. A drag starts from the
  border without a jump, also below the column's minimum width, and keeps a scrolled table in place.
  `useColumnSizes` also returns `cells`, a stable array for memoized rows. `ColumnResize.drop` now
  takes whether to save.
- dffadc5: Show a column's resize handle only while it is hovered, focused or dragged, as a slightly thicker
  and darker header border, instead of an always visible line half a pixel beside the border. A drag adds a short bar
  on each side of it, and two quick drags no longer count as the double-click that fits the column.
- dffadc5: In a virtualised `DataTable`, pinned body cells no longer paint over the sticky header while scrolling.
- Updated dependencies [f2091ee]
- Updated dependencies [b6e2771]
- Updated dependencies [1a7e46d]
  - @omnisuite/ui@0.10.0

## 0.3.0

### Minor Changes

- 6488933: Write readable table filters, resolve saved views and share nested query drafts in URL fragments. Keep JSON and JSURL2 links readable.
- 9d4a4c1: Add optional drag and keyboard reordering, pinned columns and saved layouts to ColumnsMenu. DataTable and custom tables can share the same sticky column offsets.
- 5a59fb3: Show a "Columns" button by default on a `DataTable` with a `tableId`. `useTableColumns` returns the same choices as one `layout`, so a page can place `ColumnsMenu` anywhere; `layout={false}` hides the button. Tables without a `tableId` are unchanged.

  Add a wrap choice per column and resizable columns, turned on with "Resize columns" in the menu. Choices are saved in `localStorage`. Columns can declare `width`, `minWidth`, `maxWidth`, `resizable` and `wrap`; `useColumnSizing` provides this part alone.

- 6488933: Pass `onFirstVisibleRowChange={infinite.syncVisibleRow}` to DataTable to keep the visible page or cursor in the URL without adding history entries or discarding loaded rows.

  DataTable also accepts a measured virtual window with spacer heights, absolute row numbers and a sticky header. External query caches can use `paging.position` to keep their opening request stable while the reader scrolls.

### Patch Changes

- Updated dependencies [5a59fb3]
- Updated dependencies [c196f91]
- Updated dependencies [96b74ab]
- Updated dependencies [df1d070]
- Updated dependencies [0bfb65a]
- Updated dependencies [ca4484a]
  - @omnisuite/ui@0.9.0

## 0.2.4

### Patch Changes

- Updated dependencies [3ffae5b]
  - @omnisuite/ui@0.8.0

## 0.2.3

### Patch Changes

- Updated dependencies [73f1211]
  - @omnisuite/ui@0.7.0

## 0.2.2

### Patch Changes

- Add a gap before the keyboard shortcut hint in the add-filter button.
- Updated dependencies [899bfc0]
- Updated dependencies [0339b36]
  - @omnisuite/ui@0.6.0

## 0.2.1

### Patch Changes

- Expose the Mira table cell inset as a spacing token and allow the pager to inherit padding from a card footer.
- Updated dependencies
  - @omnisuite/ui@0.5.2

## 0.2.0

### Minor Changes

- 1d09f1a: table-builder: a `dateRange` field may leave out `default` (it starts unset, has a ×, and its editor a clear row) and `presets` (the editor shows the calendar alone, and a range may lie in the future unless `max` is set). A `lookup` field takes `multiple` (and `max`): its value is a list, its operator `in`, and its editor toggles picks and stays open with the picked values first.

  calendar-react: the agenda's "today" badge sits beside the day's date.

  table-builder: lookup sources can supply a specific search failure message.

  table-builder: an unset filter's editor shows the field name in the popover header.

### Patch Changes

- 1d09f1a: Use a consistent 2 px focus ring for form fields. Command search shares the input group focus ring around the field and its icon.

  React buttons, inputs and input groups use the small size by default. The filter chip's remove button matches the new height.

  The Add Filter button uses a compact F keycap with the standard trailing icon spacing.

- Updated dependencies [1d09f1a]
  - @omnisuite/ui@0.5.1

## 0.1.0

### Minor Changes

- 064592b: Add filtering in the browser, for tables whose rows are filtered fully or partly after they load. A table's filter adapter is app code, `FilterAdapter<typeof config, Row, Params>` = `{request?, match?}` from `@omnisuite/table-builder/core`: `request` turns the server-side fields into the API's params, and `match(row, filters)` keeps a loaded row when it passes the fields filtered in the browser, so a mixed table sends some fields to its API and matches the rest. `/core` adds the default matchers `matchers.like` (contains, ignoring case), `matchers.in` (membership, or any member of a list cell), `matchers.eq` (equality) and `matchers.between` (an instant, `Date`, ISO string or epoch ms, inside a resolved `{from, to?}` range, both ends included); each matches every row while its field is unset, so they join with `&&`. `matchRows(adapter, rows, filters)` applies `match` outside React. In `@omnisuite/table-builder/react`, `useTableState(config, location, { adapter })` applies `match` to the loaded rows itself, so server and browser tables share one path: with a `load` (infinite mode), `paging.infinite.rows` are already the loaded rows that pass `match`; a page that fetches `request` itself passes its rows through `match.rows(loaded)` (the same array without `match`, kept between renders while the rows and filters stay the same). It also warns once in development about a declared filter field that neither `request` nor `match` reads.
- 064592b: Add the filter chip bar and table state kept in the URL. `@omnisuite/table-builder/core` adds `defineTable`, a static table config with `columns`, a `filters` list of `text` and fixed `options` fields, and the paging options `paging` (`"infinite"` or `"pages"`), `pageBy` (`"page"` or `"cursor"`), `pageSizes` and `pageSize`; `FilterValues<typeof config>` is inferred from it, a field with a `default` being never empty. `parseTableSearch` and `toTableSearch` read and write the table's URL keys (one `filters` JSON object keyed by field name, plus `page` or `cursor`), leaving defaults out and dropping unknown or malformed values without failing, for the page to wire to its own router. `setFilter`, `clearFilter` and `resetFilters` are pure transitions that go back to the first page, and `TableRequest` is what an adapter gets. Text is a `Message` (a string, or `{key, params?, fallback}`), looked up in the page's translator, then its messages object, then the kit's English defaults under `table-builder.*` keys. `@omnisuite/table-builder/react` adds `useTableState`, which applies changes at once and writes the URL through the page's `navigate` (typed text after a debounce), `FilterChipBar`, which shows each set field as a `label | value | ×` chip with a "+ Filter" menu (F opens it, Backspace in its empty search removes the last chip) and Reset, and `TableBuilderProvider` for the translator and messages.
- 064592b: Add the "Columns" menu to `@omnisuite/table-builder/react`. `ColumnsMenu` lists each hideable column as a checkbox, and `useColumnVisibility({ columns, tableId?, columnsStorage? })` keeps the viewer's choices in `localStorage` under `table-builder:<tableId>:columns`, returning the `columnVisibility` that `DataTable` and `ColumnsMenu` take. Only the columns that differ from their declared default are stored, so a newly declared column shows its default and a removed one is ignored; a storage that can't be read or written falls back to the defaults. `tableId` defaults to the route's pathname, so two tables on one path must each declare one, and `columnsStorage: false` keeps the choices for the page view only. Column visibility is never written to the URL, and the screen-width rule still applies to a column the viewer shows. A column can now declare `defaultHidden` to start hidden until the viewer shows it. `@omnisuite/table-builder/core` adds the React-free `columnChoices`, `applyColumnChoices` and `columnsStorageKey` helpers and the `ColumnVisibility` type.
- 064592b: Add `DataTable` to `@omnisuite/table-builder/react`, a table driven by column declarations on TanStack Table 9 in manual mode: it never filters, sorts or pages the `rows` it is given. A page declares each column once as a `DataTableColumn` (`id`, `label`, optional `cell` renderer, `hideable`, `sortable` and `minScreen`), and a column shows only on screens from its `minScreen` (`sm`, `md` or `lg`) up. With `onRowClick`, rows are focusable and open on click or Enter, while clicks on a control inside the row, such as an actions menu in the last column, stay with that control. While `loading` with no rows the table shows skeleton rows, and with no rows it shows the page's `empty` content. `toolbar`, `footer` and `columnVisibility` are there for the filter bar, the pager and the "Columns" menu. `@omnisuite/table-builder/core` adds the React-free `ColumnDef` type and the `Screen`, `screenAt` and `isShownAt` breakpoint helpers, and `/react` adds `useScreen`. `@omnisuite/ui` adds `Table` (`@omnisuite/ui/components/table`: `Table`, `TableHeader`, `TableBody`, `TableFooter`, `TableRow`, `TableHead`, `TableCell`, `TableCaption`), a React-only kit table whose rows marked `data-clickable` get a pointer and a focus outline.
- 064592b: Add the `dateRange` filter kind. A field declares `presets` (`{id, label, hours}`, each counting back from now), a `default` preset id and an optional `max: "today"`, which keeps later days out of the picker only. Its value is `{preset}` or `{from, to}` as `YYYY-MM-DD` days in the viewer's time zone, both inclusive; a bad, unknown or reversed value falls back to the default. In the URL's `filters` object a preset is its id (`"7d"`) and a custom range is `{"from":…,"to":…}`, never instants, and the default is left out. `@omnisuite/table-builder/core` adds `resolveDateRange(value, field, now, timeZone)`, which an adapter calls when it builds a request: a preset gives only `from = now − hours`, so it keeps rolling, and a custom range gives the local start of `from` and the last millisecond of `to` in `timeZone`, keeping whole days across DST changes. In `FilterChipBar` the field's chip always shows, with no ×, and opens its presets beside a two-month calendar; a custom range's chip shows its days formatted in the translator's `locale`. The editor's text is under `table-builder.dateRange.*`.
- 064592b: Add server-side sort by column header. A column opts in with `sortable`, and a table may declare `defaultSort` (`{id, desc}[]`), which `defineTable` now rejects when it names a column that isn't sortable. Pass `sort={table.sort}` from `useTableState` to `DataTable`: a sortable column's header becomes a button that sorts by that column alone, cycling ascending → descending → the default, and the sorted header carries `aria-sort` and a direction arrow, which the default sort's column shows too. The table never sorts rows itself; the sort reaches the adapter as `TableRequest.sort`, so mark a column `sortable` only when the adapter sends that sort. In the URL, `sort` holds ids joined by commas with `-` for descending (`sort=-joined,name`); ids that aren't sortable columns are dropped and the default sort is left out. A sort change replaces the history entry and goes back to page 1 or the first cursor. `@omnisuite/table-builder/core` adds the pure `toggleSort` transition, and `SortSlice` gains `toggle(id)`.
- 064592b: Add infinite scroll, the default paging mode, to `@omnisuite/table-builder`. Pass `useTableState(config, location, { load })` a function that fetches one batch (`{ rows, total }` from a page/size API, `{ rows, next, previous }` from a cursor API) and `paging.infinite` keeps every loaded batch, appending the next one. `InfiniteFooter`, for `DataTable`'s `footer`, loads the next batch when its sentinel comes into view, keeps a "Load more" button as the keyboard fallback and the retry after a failed batch, shows skeleton rows while a batch loads, and shows "Showing 40 of 134" (or "Showing 40" without a total) and "End of list". When the first batch fails it shows the error and "Load more" as its retry; otherwise, with no rows it shows nothing, leaving the table's `empty` slot. The URL's `page`/`cursor` is the first loaded page: loading more never changes it, and `LoadEarlier`, shown above the rows when a link or reload opens the table at a later page, loads the page before it (page N−1 or the API's `previous` cursor) and moves the URL back, replacing the history entry. A filter or sort change starts again at the first page. The batch size is the table's `pageSize` (default 20). `/core` adds the `showEarlier` transition and the `Batch` type, and the text is under `table-builder.infinite.*`.
- 064592b: Add filters whose data the page loads. An `options` field declared without `options` takes its list at render from `FilterChipBar`'s new `sources` prop (`{status: "loading" | "ok" | "failed", options}`), keyed by field name and typed by `FilterSources<typeof config>`: until the list loads, values are kept and shown raw, and a loaded list always has a search box. The new `lookup` kind holds one value picked from the page's asynchronous search: its source passes `useSearch(typed)` (`{items: {value, label, detail?}[], hasMore, status}`), `selectedLabel(value)` (`{status, label?}`) and an optional `typedValue(text)` for a pasted id, shown as its own row. The kit debounces the search (`debounceMs`, default 300), waits for `minLength` characters (default 2) and shows the searching, too-short, no-match and failed text; a pick applies and closes. A lookup field takes any non-blank string, with an optional `isValid`, and filters with `eq`. The bar remembers the label of each result picked in it while it is mounted, in memory only, so a chip shows the page's label, then the remembered one, then the loading text, then the bare value with the full value in a tooltip; `onChange` stays value-only.
- 064592b: Add `@omnisuite/table-builder`, the home of the data table and its filters, with two entry points: `@omnisuite/table-builder/core`, which has no React code and imports react-querybuilder only from its React-free core, `@react-querybuilder/core` (it re-exports that package's `formatQuery`), and `@omnisuite/table-builder/react`, the UI built from `@omnisuite/ui` components. Import `@omnisuite/table-builder/styles.css` once, after `@omnisuite/ui/globals.css`.

  **Breaking:** `QueryBuilder` moves from `@omnisuite/ui` to `@omnisuite/table-builder/react`, with no re-export left behind. Import `QueryBuilder`, `QueryBuilderShadcn`, `shadcnControlElements` and the `QueryBuilderMode`, `QueryBuilderProps`, `Field`, `RuleGroupType`, `RuleType` and `ShadcnValueSelectorProps` types from `@omnisuite/table-builder/react`, and `formatQuery` from `@omnisuite/table-builder/core`. `@omnisuite/ui/components/query-builder` and `@omnisuite/ui/components/query-builder/index` are gone, `@omnisuite/ui` no longer depends on `react-querybuilder`, and `@omnisuite/ui/globals.css` no longer includes react-querybuilder's stylesheet or the query builder's rules, which are now in `@omnisuite/table-builder/styles.css`.

- 064592b: Add the footer `Pager` to `@omnisuite/table-builder/react` for tables declared `paging: "pages"`. It shows the rows on the page (`21–40 of 134`, or `20 rows` for a cursor API, which has no count), a "Rows per page" picker, `Page x/y` and first, previous, next and last buttons; a cursor table moves only to the API's previous or next cursor. While a page loads the rows stay, the summary shows a spinner and every control is disabled; with no rows the bar still shows, its buttons disabled. All text goes through the translator, and numbers follow its locale. `useTableState(...).paging.pages` holds the moves (`goToPage`, `goToCursor`, `setSize`) and `pagerProps(result)`, which builds the pager's props from what the API returned. Moving between pages pushes a history entry; a size change replaces it and goes back to page 1 or the first cursor. The page size lives in the URL as `size`, in `pages` mode only: left out at the default and dropped when the table doesn't declare it (`pageSizes`, default `10, 20, 50, 100`). `/core` adds the pure `goToPage`, `goToCursor` and `setPageSize` transitions. `@omnisuite/ui` adds `Spinner` (`@omnisuite/ui/components/spinner`), a React-only spinning loader that is a `status` named "Loading" and stops under reduced motion.

### Patch Changes

- ab9e336: `FilterChipBar`'s editor popovers no longer add their own padding around an editor, whose list or calendar already brings it. An editor opened from "+ Filter" moves to the field's chip once the field is set, instead of following the "+ Filter" button as the new chip pushes it along, and keeps its place while it closes. The date range editor draws a divider between its presets and its calendar. A `CommandSeparator` inside a `CommandList` spans the full width of the `Command`; the list used to clip it 4px short on each side. A `Popover` no longer flashes back to full size for a frame as it finishes closing.
- Updated dependencies [01ad7eb]
- Updated dependencies [5c844cd]
- Updated dependencies [a8a3da8]
- Updated dependencies [ab9e336]
- Updated dependencies [5e57c18]
- Updated dependencies [ab9e336]
- Updated dependencies [064592b]
- Updated dependencies [ab9e336]
- Updated dependencies [064592b]
- Updated dependencies [064592b]
- Updated dependencies [ab9e336]
  - @omnisuite/ui@0.5.0
