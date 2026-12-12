---
"@omnisuite/table-builder": minor
"@omnisuite/calendar-react": patch
---

table-builder: a `dateRange` field may leave out `default` (it starts unset, has a ×, and its editor a clear row) and `presets` (the editor shows the calendar alone, and a range may lie in the future unless `max` is set). A `lookup` field takes `multiple` (and `max`): its value is a list, its operator `in`, and its editor toggles picks and stays open with the picked values first.

calendar-react: the agenda's "today" badge sits beside the day's date.

table-builder: lookup sources can supply a specific search failure message.

table-builder: an unset filter's editor shows the field name in the popover header.
