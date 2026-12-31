# @omnisuite/calendar-effect

## 0.2.13

### Patch Changes

- Updated dependencies [ee93752]
- Updated dependencies [8b8472e]
  - @omnisuite/ui@0.13.0

## 0.2.12

### Patch Changes

- Updated dependencies
- Updated dependencies [3df74ce]
  - @omnisuite/ui@0.12.0

## 0.2.11

### Patch Changes

- Updated dependencies [f17d2bc]
- Updated dependencies [f17d2bc]
- Updated dependencies [f17d2bc]
- Updated dependencies [b5848b5]
  - @omnisuite/ui@0.11.0

## 0.2.10

### Patch Changes

- Updated dependencies [f2091ee]
- Updated dependencies [b6e2771]
- Updated dependencies [1a7e46d]
  - @omnisuite/ui@0.10.0

## 0.2.9

### Patch Changes

- Updated dependencies
- Updated dependencies [dc61757]
  - @omnisuite/ui@0.9.1

## 0.2.8

### Patch Changes

- Updated dependencies [5a59fb3]
- Updated dependencies [c196f91]
- Updated dependencies [96b74ab]
- Updated dependencies [df1d070]
- Updated dependencies [0bfb65a]
- Updated dependencies [ca4484a]
  - @omnisuite/ui@0.9.0

## 0.2.7

### Patch Changes

- Updated dependencies [3ffae5b]
  - @omnisuite/ui@0.8.0

## 0.2.6

### Patch Changes

- Updated dependencies [73f1211]
  - @omnisuite/ui@0.7.0

## 0.2.5

### Patch Changes

- Updated dependencies [899bfc0]
- Updated dependencies [0339b36]
  - @omnisuite/ui@0.6.0

## 0.2.4

### Patch Changes

- Updated dependencies [1c28c8c]
- Updated dependencies [1c28c8c]
  - @omnisuite/ui@0.5.3

## 0.2.3

### Patch Changes

- Updated dependencies
  - @omnisuite/ui@0.5.2

## 0.2.2

### Patch Changes

- Updated dependencies [1d09f1a]
  - @omnisuite/ui@0.5.1

## 0.2.1

### Patch Changes

- Updated dependencies [01ad7eb]
- Updated dependencies [5c844cd]
- Updated dependencies [a8a3da8]
- Updated dependencies [ab9e336]
- Updated dependencies [5e57c18]
- Updated dependencies [ab9e336]
- Updated dependencies [064592b]
- Updated dependencies [ab9e336]
- Updated dependencies [064592b]
- Updated dependencies [064592b]
- Updated dependencies [ab9e336]
  - @omnisuite/ui@0.5.0

## 0.2.0

### Minor Changes

- 9cc96eb: The board, the time grid and the day grid follow a drag with one internal pointer gesture, and
  `@dnd-kit/dom` is no longer a dependency. Dragging behaves the same on all three:

  - the dragged event keeps its place, greyed out, under the preview of where it would go;
  - above or below the calendar, the preview holds at the nearest edge while the view scrolls, and a
    release drops the event there;
  - beside the calendar, over the hours axis or the resource column, the gesture has no destination,
    and a release cancels it with `invalid-target`, leaving the event where it was.

### Patch Changes

- Updated dependencies [33c59e3]
- Updated dependencies [1af432e]
- Updated dependencies [6c1b947]
- Updated dependencies [6c1b947]
- Updated dependencies [6c1b947]
- Updated dependencies [6c1b947]
- Updated dependencies [6c1b947]
- Updated dependencies [71d15f5]
- Updated dependencies [e84fa8e]
- Updated dependencies [6c1b947]
- Updated dependencies [736b63d]
- Updated dependencies [e907f35]
- Updated dependencies [edc7570]
- Updated dependencies [5d993d1]
- Updated dependencies [6c1b947]
  - @omnisuite/ui@0.4.0

## 0.1.0

### Minor Changes

- 0721f0e: First release of `@omnisuite/calendar-effect`, the Effect UI views over `@omnisuite/calendar-core`:
  `ResourceTimeline` and `GanttBoard` (with row and card windowing), `ResourceWeekBoard` (a week of
  resources as a grid of days), `TimeGrid`, `DayGrid` and `Agenda`.

### Patch Changes

- Updated dependencies
  - @omnisuite/ui@0.3.0
