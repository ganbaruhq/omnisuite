# @omnisuite/calendar-react

Controlled React 19 calendar views: the Omnisuite Agenda list and a capacity timeline. Import the Tailwind source after `@omnisuite/ui/globals.css` and place the agenda inside a scrolling container for sticky dates.

```tsx
import { Agenda, agendaRange } from "@omnisuite/calendar-react";
import "@omnisuite/calendar-react/styles.css";

const period = { anchor: "2026-12-12", view: "week" } as const;
export const requestDates = agendaRange(period);

export const example = (
  <Agenda
    {...period}
    timeZone="Asia/Ho_Chi_Minh"
    events={[{ id: "1", title: "Class", start: "2026-12-12T11:00Z", end: "2026-12-12T13:00Z" }]}
    emptyDay="No classes"
  />
);
```

`from` and `to` are inclusive ISO dates. Pass ISO instants with offsets for events. The list groups and sorts them in the specified time zone. Use `renderEvent(event, time)` for custom rows. The parent owns period navigation and data loading. Week, month and year views are supported.

## Capacity timeline

`CapacityTimeline` shows resources that can each run a limited number of events at once. Events over a resource's `capacity` show in a separate red row under it.

```tsx
import { CapacityTimeline } from "@omnisuite/calendar-react";

export const accounts = (
  <CapacityTimeline
    label="Zoom accounts"
    start="2026-12-14T08:00+07:00"
    end="2026-12-14T18:00+07:00"
    timeZone="Asia/Ho_Chi_Minh"
    resources={[{ id: "main", title: "Main campus", capacity: 2 }]}
    events={[
      {
        id: "1",
        title: "Class",
        resourceIds: ["main"],
        start: "2026-12-14T09:00+07:00",
        end: "2026-12-14T11:00+07:00",
      },
    ]}
  />
);
```

Events claim slots in start order, and in input order when they start together. One that starts while the resource is full is over the limit for its whole length and holds no slot. Omit `capacity` for no limit.

The previous resource timeline API is only in version 0.1.

[Integration guide](../../docs/packages/calendar-react.md)
