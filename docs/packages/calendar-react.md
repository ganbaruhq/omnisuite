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

## Show resources with a limit

Pass `CapacityTimeline` every event that overlaps the window. Whether an event is over the limit depends on what was running when it started, so also include events that overlap those already running at the window's start if the split must match other windows.

Keep the `resources` and `events` arrays stable between renders; the layout is recomputed when they change. Translate the board with `resourceHeader`, `capacityLabel`, `overflowLabel`, `empty` and `invalid`. Limit its height with `className`, such as `max-h-96`; the axis and the resource column stay in view while it scrolls. Events are tinted by default; `eventVariant="outline"` makes them white with a border. `renderEvent(event, { time, overLimit })` replaces the text of an event; keep it on one line.

### Move events

Set `onEventMove` to let events be dragged to another time or resource. Focus an event and press Enter to pick it up, the arrows to move it, Enter to drop it and Escape to cancel. The board never changes the events itself: apply the move to your data, or leave it alone to refuse it.

```tsx
<CapacityTimeline
  {...board}
  events={events}
  snap="PT15M"
  onEventMove={({ event, start, end, resourceIds, overLimit }) => {
    if (overLimit) return;
    setEvents((current) =>
      current.map((item) => (item.id === event.id ? { ...item, start, end, resourceIds } : item)),
    );
  }}
/>
```

`start` and `end` are UTC instants. Translate `moveHint` and `moveMessage` along with the other labels.

Run `pnpm --filter @omnisuite/calendar-react typecheck` from the workspace root.
