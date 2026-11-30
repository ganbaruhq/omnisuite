# Glossary

Terms the packages use with one fixed meaning.

## Calendar editing

**PointerGesture**
The module in `@omnisuite/calendar-effect` (`src/pointer-gesture.ts`) that follows a pointer press from start to finish for every calendar:

- the start rule (`dragStart`);
- following the pointer, release and cancel (Escape, window blur);
- swallowing the click after a drop;
- scrolling while dragging;
- keeping focus on the dragged event.

Calendars do not handle pointer events themselves. Each supplies a locator.
_Avoid_: drag-and-drop library, sensor

**Locator**
The adapter one calendar gives to PointerGesture. It reads that calendar's DOM:

- `pick`: finds which event a press landed on, and whether the press resizes it;
- `started` / `moved` / `released`: turns pointer positions into the calendar's own facts, such as days, minutes or a resource row;
- `scrollArea`: optional; names the area that scrolls while dragging.

The locator knows the calendar's layout but nothing about the pointer lifecycle.
_Avoid_: handler, sensor

**Start rule**
When a press becomes a drag:

- mouse: after it moves `dragStart.mouseDistance` pixels;
- touch and pen: after a `dragStart.holdDelay` hold, moving less than `dragStart.holdTolerance` pixels;
- resize handle: at once.
