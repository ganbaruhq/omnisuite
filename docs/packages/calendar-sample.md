# [@omnisuite/calendar-sample](../../packages/calendar-sample/README.md)

## Reproduce a calendar edge case

Run `pnpm --filter @omnisuite/calendar-example dev` from the repository root. Use `flatTimeline` for a simple room list and `sampleTimeline` for the grouped hostel board. Display the week beginning 26 October 2026 in `America/New_York`. November 1 spans 25 hours. Check that room stays still align with local day boundaries.

For deterministic agenda tests, use `sampleCalendarNow` and `sampleCalendarTimeZone` from `/sample-calendar` alongside the event fixtures. A test based on the system clock can show an empty period.

## Simulate loading

1. Use `createWindowQueries` with a fetcher from `/window-queries`. Pass its `observe` to the calendar as `onLoadWindow`.
2. Subscribe to changes and read both `events` and `coverage` from `getSnapshot()`. Keep loaded events visible while the next window loads.
3. Call the cleanup returned by each observation when the window leaves view. A shared request can continue while another observer needs it.
4. After a failure, observe with `retry: true` on explicit retry. For paged resource trees, use `createResourceQueries` and `createSampleResourceFetch` from `/resource-queries`.

## Verify locally

From the repository root, run `pnpm --filter @omnisuite/calendar-sample typecheck`.
