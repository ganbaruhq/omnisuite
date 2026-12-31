# @omnisuite/calendar-react

## 0.3.2

### Patch Changes

- Updated dependencies [ee93752]
- Updated dependencies [8b8472e]
  - @omnisuite/ui@0.13.0

## 0.3.1

### Patch Changes

- Updated dependencies
- Updated dependencies [3df74ce]
  - @omnisuite/ui@0.12.0

## 0.3.0

### Minor Changes

- f17d2bc: Add `CapacityTimeline`, a timeline of resources with a limit on how many events run at once. Events over a resource's limit show in a separate hatched row under it. Set `onEventMove` to move events by drag and drop or keyboard.

### Patch Changes

- Updated dependencies [f17d2bc]
- Updated dependencies [f17d2bc]
- Updated dependencies [f17d2bc]
- Updated dependencies [b5848b5]
  - @omnisuite/ui@0.11.0

## 0.2.8

### Patch Changes

- Updated dependencies [f2091ee]
- Updated dependencies [b6e2771]
- Updated dependencies [1a7e46d]
  - @omnisuite/ui@0.10.0

## 0.2.7

### Patch Changes

- Updated dependencies [5a59fb3]
- Updated dependencies [c196f91]
- Updated dependencies [96b74ab]
- Updated dependencies [df1d070]
- Updated dependencies [0bfb65a]
- Updated dependencies [ca4484a]
  - @omnisuite/ui@0.9.0

## 0.2.6

### Patch Changes

- Updated dependencies [3ffae5b]
  - @omnisuite/ui@0.8.0

## 0.2.5

### Patch Changes

- Updated dependencies [73f1211]
  - @omnisuite/ui@0.7.0

## 0.2.4

### Patch Changes

- Updated dependencies [899bfc0]
- Updated dependencies [0339b36]
  - @omnisuite/ui@0.6.0

## 0.2.3

### Patch Changes

- 1d09f1a: table-builder: a `dateRange` field may leave out `default` (it starts unset, has a ×, and its editor a clear row) and `presets` (the editor shows the calendar alone, and a range may lie in the future unless `max` is set). A `lookup` field takes `multiple` (and `max`): its value is a list, its operator `in`, and its editor toggles picks and stays open with the picked values first.

  calendar-react: the agenda's "today" badge sits beside the day's date.

  table-builder: lookup sources can supply a specific search failure message.

  table-builder: an unset filter's editor shows the field name in the popover header.

- Updated dependencies [1d09f1a]
  - @omnisuite/ui@0.5.1

## 0.2.2

### Patch Changes

- dd39348: Use compact agenda text and a small modern Badge with a green dot for today.

## 0.2.1

### Patch Changes

- 1da2e2f: Use Omnisuite layer card headers, table rows and the shared Badge with the host primary colors in Agenda.

## 0.2.0

### Minor Changes

- d7a1358: Port the read-only Agenda list to React. Group events by local day in a week, month or year, with sticky day headings, optional empty days and custom event rendering. This package now provides the agenda view only. Applications using the resource timeline from 0.1 should stay on that version.
