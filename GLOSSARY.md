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

**Drop area**
The part of a calendar where a released event lands: the day columns of the time grid, the lanes of a board, the days of a day grid. It ends where they stop showing, under sticky headings and beside a sticky axis or resource column.
_Avoid_: dropzone, target area

**Edge hold**
Above or below the drop area, the pointer counts as at its nearest edge that shows: the preview stays on the first or last slot, row or week while the view scrolls, and a release drops the event there.
_Avoid_: clamp (in prose)

**No destination**
Beside the drop area (over the hours axis, the resource column, or off the calendar), the gesture has nowhere to go. The preview disappears, and a release cancels the gesture with `invalid-target`, so the event stays where it was.
_Avoid_: outside, invalid drop

**Dragged original**
The event's own rendering during a gesture on it. It keeps its place, greyed out like a disabled control (`draggedOriginal` in `host.ts`), under the preview, and lets the pointer through.
_Avoid_: ghost, placeholder

## UI motion and lists

**Motion tier**
One step of the UI's duration scale: `fast` (80ms), `moderate` (160ms) and `slow` (240ms), all on the `ease-out-fluid` curve. Whatever closes on a tier runs that tier's exit time, one step faster (60ms, 120ms, 160ms). The tiers exist as theme variables, Tailwind utilities (`duration-fast`, …) and JS constants (`MOTION_DURATION`, `MOTION_EXIT_DURATION`).
_Avoid_: speed, timing preset

**ListHighlight**
The single decorative element that marks the targeted row of a list and glides between rows, instead of each row painting its own background. It finds its row by an attribute (`data-highlighted`, cmdk's `data-selected="true"`, a segment's `data-checked`) or by pointer and keyboard focus (a calendar's days), hides on disabled rows and after a touch, and jumps instead of gliding when it appears. React only; Effect UI rows keep their own background.
_Avoid_: hover background, selection indicator (except a segmented control's)

**List root**
The element a ListHighlight sits in as a direct child, and measures rows against: a menu popup, a select's or combobox's list, cmdk's list sizer, a segmented control, a calendar. It is positioned and a stacking context, so the highlight can sit under the rows; rows inside it are 2px apart.
_Avoid_: container, wrapper
