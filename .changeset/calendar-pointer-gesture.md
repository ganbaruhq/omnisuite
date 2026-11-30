---
"@omnisuite/calendar-effect": minor
---

The board, the time grid and the day grid follow a drag with one internal pointer gesture, and
`@dnd-kit/dom` is no longer a dependency. Dragging behaves the same on all three:

- the dragged event keeps its place, greyed out, under the preview of where it would go;
- above or below the calendar, the preview holds at the nearest edge while the view scrolls, and a
  release drops the event there;
- beside the calendar, over the hours axis or the resource column, the gesture has no destination,
  and a release cancels it with `invalid-target`, leaving the event where it was.
