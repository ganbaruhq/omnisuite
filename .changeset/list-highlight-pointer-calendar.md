---
"@omnisuite/ui": minor
---

`ListHighlight` gains a pointer/focus targeting mode (`{ mode: "pointer", selector }`): it follows the row under the pointer, falls back to the row with keyboard focus (`:focus-visible`) when the pointer leaves, and fades out over anything else. A `ref` gives a `ListHighlightHandle` whose `hide()` makes the next row jump into place instead of gliding. `Calendar` now draws its hover highlight with it, still `data-omnisuite-slot="calendar-highlight"`, and drops its own hook (`hooks/use-calendar-highlight`): it still glides across months, follows Tab, arrows and PageDown, jumps when the months turn, skips disabled days and touch, and only fades under reduced motion, now on the shared `moderate` motion tier. `Calendar` props are unchanged.
