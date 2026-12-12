# [@omnisuite/calendar-core](../../packages/calendar-core/README.md)

## Choose a range

The anchor falls in the first slot. It does not center the view. For example, a Wednesday anchor with the day preset starts on Wednesday at local midnight.

| Preset | Slot | Default window |
| ------ | ---- | -------------- |
| hour   | PT1H | One day        |
| day    | P1D  | One week       |
| week   | P1W  | Four weeks     |
| month  | P1M  | One year       |

Override `visible` and `slotDuration` independently. Use `P1D` for local days and `PT24H` for elapsed time. A local day can span 23 or 25 hours.

## Load and validate events

Request events that overlap the half-open window. The overlap test is `event.start < range.end && event.end > range.start` after converting endpoints to instants. This includes stays that began before the window and excludes a checkout exactly at its start.

Match each event's `resourceIds` to resource IDs. Handle `TimelineInputError` in the Effect before rendering. For synchronous validation, use `timelineViewResult` and `decodeTimelineResult`. The README constructs an Effect, so run it through your application's Effect runtime to obtain the board.

## Verify locally

From the repository root, run `pnpm --filter @omnisuite/calendar-core typecheck`.
