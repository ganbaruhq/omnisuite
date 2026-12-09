---
"@omnisuite/ui": minor
---

The React `Command` list draws one `ListHighlight` that glides to the selected item (`data-selected="true"`), by pointer and by arrow keys, instead of each item painting its own background. It appears already in place, moves to the newly selected item as filtering adds and removes items, hides when nothing matches, never sits on a disabled item, and stays on its item while the list scrolls; with `prefers-reduced-motion` it moves without gliding and only fades. Items sit 2px apart and keep their `data-selected` attribute and selected text colour. `ListHighlight` now measures rows to the subpixel, so it fits rows of fractional height (such as 31.5px) exactly. Props are unchanged.
