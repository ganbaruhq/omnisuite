# [@omnisuite/calendar-react](../../packages/calendar-react/README.md)

## Load a week

Use React 19 and the 0.2 agenda API. Load `@omnisuite/ui/globals.css` before `@omnisuite/calendar-react/styles.css`. Give the parent a bounded height and vertical scrolling so the date headers can stick.

Keep the anchor as a local date. With Monday as the first day, `agendaRange({ anchor: "2026-12-12", view: "week" })` returns December 7 through December 13 inclusive. For a timestamp API, request events overlapping local midnight on December 7 up to, but excluding, local midnight on December 14. Convert both boundaries in the display zone.

## Customize rows

```tsx
import { Agenda, type AgendaEvent } from "@omnisuite/calendar-react";

export function Classes({ events }: { events: readonly AgendaEvent[] }) {
  return (
    <div className="max-h-96 overflow-y-auto">
      <Agenda
        anchor="2026-12-12"
        view="week"
        timeZone="Asia/Ho_Chi_Minh"
        events={events}
        empty="No classes this week"
        emptyDay="No classes today"
        invalid="Check the class dates"
        renderEvent={(event, time) => (
          <span>
            {time} · {event.title}
          </span>
        )}
      />
    </div>
  );
}
```

Use stable IDs and timestamps with offsets. Event ends are exclusive. Omit `emptyDay` to hide gaps between occupied dates. Use `today` to fix the highlighted date in tests. The parent handles loading and network errors separately from invalid event data.

Run `pnpm --filter @omnisuite/calendar-react typecheck` from the workspace root.
