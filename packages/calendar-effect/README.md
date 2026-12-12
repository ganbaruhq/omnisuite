# @omnisuite/calendar-effect

Render calendars with Effect UI. Use the workspace package or a release with the matching exports. The peer dependencies are `@effect/ui` and `effect`. This example computes the current and next week for a read-only resource board.

```ts
import { steppedWeek, weekRangeOf } from "@omnisuite/calendar-effect/resource-week";

const zone = "Asia/Ho_Chi_Minh";
const anchor = "2026-10-28T09:30Z";
export const current = weekRangeOf(anchor, zone);
export const next = weekRangeOf(steppedWeek(anchor, 1, zone), zone);
```

[Integration guide](../../docs/packages/calendar-effect.md)
