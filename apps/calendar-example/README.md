# Calendar example

A hostel's rooms as a Gantt board, drawn with Effect UI by `@omnisuite/calendar-effect` on
`@omnisuite/calendar-core`. The page shows one board, "Front desk", with nested rooms and no end
in time. `src/props.ts` also has "Housekeeping", whose rooms load a page or a branch at a time,
and "Every bed", with hundreds of rows; swap either in from `src/main.ts`.

Under the board the page shows one sample calendar three ways, each read-only with Today, the
arrows and a view switch: a time grid (week or day, all-day events along the top), a day grid
(month, a week without a time axis, or a list), and an agenda (year, month or week).

```sh
pnpm --filter @omnisuite/calendar-example dev            # http://localhost:3002
pnpm --filter @omnisuite/calendar-example test:browser
```

The browser tests run the example in Chromium through Playwright. Install the browser once with
`pnpm --filter @omnisuite/calendar-example exec playwright install chromium`.

## What is in the example

| File                | What it holds                                                           |
| ------------------- | ----------------------------------------------------------------------- |
| `src/front-desk.ts` | The page: its model, its messages, and one call each to the parts below |
| `src/board.ts`      | The hostel's own words, slot labels and slot widths                     |
| `src/props.ts`      | The sample data and query clients each board starts with                |
| `src/mount.ts`      | Mounts a board in an element and returns what unmounts it               |
| `src/*-example.ts`  | Mounts the time grid, the day grid and the agenda on the sample events  |

## What a page builds on

From `@omnisuite/calendar-effect`, for the model and the update:

- `TimelineNavigation` is the state of a toolbar: `anchor`, `preset` and `timeZone`. Spread its
  fields into the page's model.
- `navigationViewOf(navigation)` gives the range and slot size that state shows, or the issues of
  an anchor or time zone that cannot be.
- `steppedAnchor(navigation, -1 | 1)` is the anchor of the window before or after.
- `TimelineExtent`, `extendedViewOf(navigation, extent)` and `extendedNavigation(model, edge)` are
  for a board that scrolls through time without end: the windows added before and after the
  anchored one, the one range over them with each window to load, and where to go when the viewer
  reaches an edge. Give `GanttBoard` a `reachedEdge` message and the view's `windows` as
  `loading.windows`; the "Every bed" board does.
- `rangeTextOf(view)` is the range as text; `instantOffsetOf(timeline, moment)` is where a moment
  is across the timeline, in percent.
- `watchStore(name, store, changed)` is a subscription that sends a message whenever a store the
  application owns, such as a query client, publishes.

From `@omnisuite/calendar-effect/gantt`, for the view:

- `GanttBoard(h, options)` draws the whole timeline: the sticky resource column and axis, group
  rows, event cards that move and resize when `props.editing` is given, the preview of an edit,
  the marker for `now`, and what loading says. A page gives it the timeline's props, the labels
  of slots and events, and optionally a tone and a detail for each event, the slots to shade,
  and the sentences that should name its own things (`words`).
- `GanttToolbar`, `GanttNavigation` and `SegmentedControl` draw the bar above it.
- `--gantt-sidebar`, `--gantt-row` and `--gantt-header` size the board; set them with
  `options.class`, such as `[--gantt-row:3rem]`.

A page that needs different markup draws the parts of the headless `ResourceTimeline` itself, as
`GanttBoard` does. Tailwind reads the board's classes from the package's source, so the app's
stylesheet names it: `@source "../../../packages/calendar-effect/src";`.

## Editing and loading

The calendar never changes the events itself. With `editing`, a released or confirmed edit is
emitted as a proposal; the page accepts it by supplying new events (here, by updating the query
cache) or ignores it. With `loading`, the board signals the window it shows and reports what the
application's coverage says about it; with `resourceLoading`, the top level of rooms is asked for
as the end of the list comes into view, and a parent's children when it is first expanded.
