---
"@omnisuite/calendar-core": minor
---

`timelineWindowOf` takes an optional range, and gives the window of that part of the timeline:
a renderer that shows a long range can load it a piece at a time, each piece under the key it
would have as a timeline of its own.
