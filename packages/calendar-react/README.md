# @omnisuite/calendar-react

A controlled React 19 port of the Omnisuite Agenda list. Import the Tailwind source after `@omnisuite/ui/globals.css` and place the agenda inside a scrolling container for sticky dates.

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

Version 0.2 provides the agenda only. Keep version 0.1 for the previous resource timeline API.

[Integration guide](../../docs/packages/calendar-react.md)
