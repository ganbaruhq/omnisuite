# Glossary

Terms the packages use with one fixed meaning.

## Calendar editing

**PointerGesture**
The module in `@omnisuite/calendar-effect` (`src/pointer-gesture.ts`) that follows a pointer press from start to finish for every calendar:

- the start rule (`dragStart`);
- following the pointer, release and cancel (Escape, window blur);
- swallowing the click after a drop;
- scrolling while dragging;
- keeping focus on the dragged event.

Calendars do not handle pointer events themselves. Each supplies a locator.
_Avoid_: drag-and-drop library, sensor

**Locator**
The adapter one calendar gives to PointerGesture. It reads that calendar's DOM:

- `pick`: finds which event a press landed on, and whether the press resizes it;
- `started` / `moved` / `released`: turns pointer positions into the calendar's own facts, such as days, minutes or a resource row;
- `scrollArea`: optional; names the area that scrolls while dragging.

The locator knows the calendar's layout but nothing about the pointer lifecycle.
_Avoid_: handler, sensor

**Start rule**
When a press becomes a drag:

- mouse: after it moves `dragStart.mouseDistance` pixels;
- touch and pen: after a `dragStart.holdDelay` hold, moving less than `dragStart.holdTolerance` pixels;
- resize handle: at once.

**Drop area**
The part of a calendar where a released event lands: the day columns of the time grid, the lanes of a board, the days of a day grid. It ends where they stop showing, under sticky headings and beside a sticky axis or resource column.
_Avoid_: dropzone, target area

**Edge hold**
Above or below the drop area, the pointer counts as at its nearest edge that shows: the preview stays on the first or last slot, row or week while the view scrolls, and a release drops the event there.
_Avoid_: clamp (in prose)

**No destination**
Beside the drop area (over the hours axis, the resource column, or off the calendar), the gesture has nowhere to go. The preview disappears, and a release cancels the gesture with `invalid-target`, so the event stays where it was.
_Avoid_: outside, invalid drop

**Dragged original**
The event's own rendering during a gesture on it. It keeps its place, greyed out like a disabled control (`draggedOriginal` in `host.ts`), under the preview, and lets the pointer through.
_Avoid_: ghost, placeholder

## UI motion and lists

**Motion tier**
One step of the UI's duration scale: `fast` (80ms), `moderate` (160ms) and `slow` (240ms), all on the `ease-out-fluid` curve. Whatever closes on a tier runs that tier's exit time, one step faster (60ms, 120ms, 160ms). The tiers exist as theme variables, Tailwind utilities (`duration-fast`, …) and JS constants (`MOTION_DURATION`, `MOTION_EXIT_DURATION`).
_Avoid_: speed, timing preset

**ListHighlight**
The single decorative element that marks the targeted row of a list and glides between rows, instead of each row painting its own background. It finds its row by an attribute (`data-highlighted`, cmdk's `data-selected="true"`, a segment's `data-checked`) or by pointer and keyboard focus (a calendar's days), hides on disabled rows and after a touch, and jumps instead of gliding when it appears. React only; Effect UI rows keep their own background.
_Avoid_: hover background, selection indicator (except a segmented control's)

**List root**
The element a ListHighlight sits in as a direct child, and measures rows against: a menu popup, a select's or combobox's list, cmdk's list sizer, a segmented control, a calendar. It is positioned and a stacking context, so the highlight can sit under the rows; rows inside it are 2px apart.
_Avoid_: container, wrapper

## Table builder

**Table config**
One static declaration of a table, made with `defineTable` in `@omnisuite/table-builder/core`: its columns, its filter fields, its default sort and its paging. The URL keys, the chip bar, the state hook and the page's adapter all read the same config, and `FilterValues<typeof config>` is inferred from it.
_Avoid_: table definition, schema

**Filter field**
One filterable value a table config declares: a `name` (its key in the URL's `filters` object), a label and a **filter kind**. A field is set or unset; a field with a `default` is never unset.
_Avoid_: filter column, criterion

**Filter kind**
What a filter field holds and how it behaves: `text`, `options`, `lookup` or `dateRange`. A kind fixes the field's operators, how a value is cleaned, written to the URL and labelled on its chip, and which editor opens. A new kind is one file plus one registry entry.
_Avoid_: filter type, variant

**Chip**
A set filter field in the chip bar, shown as `label | value | ×`. Its value opens the field's editor; a field with a default has no ×. Unset fields wait in the "+ Filter" menu.
_Avoid_: tag, pill, badge

**Source**
Data a filter field needs that the page loads, passed to the chip bar by field name: the list of a loaded `options` field, or a `lookup` field's asynchronous search and selected labels. A source never fetches on its own.
_Avoid_: provider, loader

**Adapter**
The page's `{request?, match?}` pair for one table. `request` turns the **table request** (filters, sort, page and `now`) into the API's params; `match(row, filters)` keeps a loaded row when it passes the fields filtered in the browser. A mixed table sends some fields through `request` and matches the rest.
_Avoid_: mapper, query builder

**Column layout**
Everything the viewer chose about one table's columns: visibility, order, pins, borders and **column sizing**. `useTableColumns` holds it, and it is saved in the browser only.
_Avoid_: column settings, column state

**Column sizing**
The part of a column layout that covers widths and wrapping, held by `useColumnSizing`. It has its own reset.
_Avoid_: column dimensions

**Paging mode**
How the viewer moves through rows: `infinite` (the default) loads the next **batch** at the end of the list; `pages` shows a footer pager. It is separate from the **page source**.
_Avoid_: pagination type

**Page source**
How the API pages, set by `pageBy`: `page` (a page number and size, with a total) or `cursor` (opaque `previous`/`next` cursors, with no count).
_Avoid_: paging kind

**Batch**
One response in infinite mode: the rows of one page, appended to the rows already loaded. The URL holds the first loaded page only, so loading more never changes it.
_Avoid_: chunk, page (in infinite mode)

**Label memory**
The labels of lookup results picked in one mounted chip bar, kept in memory only so a chip can show a name before the page's own label loads. It is never stored or written to the URL, and it goes when the bar unmounts.
_Avoid_: label cache
