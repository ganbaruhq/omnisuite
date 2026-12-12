# [@omnisuite/calendar-effect](../../packages/calendar-effect/README.md)

## Choose a view

| Import           | Use                                                                    |
| ---------------- | ---------------------------------------------------------------------- |
| Package root     | `Agenda` for a list, `DayGrid` for dates, or `TimeGrid` for time slots |
| Package root     | `ResourceTimeline` for custom resource rows and event placement        |
| `/gantt`         | `GanttBoard` and `GanttNavigation` for a timeline with controls        |
| `/resource-week` | `ResourceWeekBoard` for a read-only, seven-column schedule             |

## Navigate a resource week

Keep the anchor and display zone in page state. Pass an ISO instant with an offset to `weekRangeOf`. Its third argument is an ISO weekday, Monday by default. Use 7 for Sunday. The end is exclusive.

Move with `steppedWeek(anchor, -1, zone)` or `steppedWeek(anchor, 1, zone)`. Recompute the range and request overlapping events. Keep the same zone for both operations so a daylight saving change does not shift the board by an hour.

For incremental loading, the page owns requests, retries and caching. See the [sample query guide](calendar-sample.md) for the observer lifecycle.

## Verify locally

From the repository root, run `pnpm --filter @omnisuite/calendar-effect typecheck`.
