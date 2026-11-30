---
"@omnisuite/calendar-core": minor
---

`@omnisuite/calendar-core` adds `pointerSlotOf`, which turns a pointer's position over a measured
lane into slots from the lane's inline start, so a drag follows the pointer under `dir="rtl"`
instead of being mirrored; it is undefined over a lane without width. `describePreviewInEnglish`
keeps one date formatter per time zone.
