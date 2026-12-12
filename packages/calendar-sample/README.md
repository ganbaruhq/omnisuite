# @omnisuite/calendar-sample

Private workspace fixtures for the calendar example and tests. Add `@omnisuite/calendar-sample` as a `workspace:*` dependency inside the monorepo. Import a subpath directly.

```ts
import { flatTimeline, sampleTimeline } from "@omnisuite/calendar-sample/sample-timeline";
import {
  sampleCalendarEvents,
  sampleCalendarTimeZone,
} from "@omnisuite/calendar-sample/sample-calendar";

console.log(
  flatTimeline.resources.length,
  sampleTimeline.events.length,
  sampleCalendarEvents.length,
  sampleCalendarTimeZone,
);
```

[Integration guide](../../docs/packages/calendar-sample.md)
