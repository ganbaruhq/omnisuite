# @omnisuite/calendar-core

Build timeline ranges and resource layouts without a rendering framework. Install `@omnisuite/calendar-core` and `effect` for the Effect example below.

```ts
import { timelineView, decodeTimeline } from "@omnisuite/calendar-core";
import { Effect } from "effect";

export const board = Effect.gen(function* () {
  const view = yield* timelineView({
    anchor: "2026-10-28T09:30Z",
    preset: "day",
    timeZone: "America/New_York",
  });
  return yield* decodeTimeline({
    ...view,
    resources: [{ id: "101", title: "Room 101" }],
    events: [],
  });
});
```

[Integration guide](../../docs/packages/calendar-core.md)
