---
"@omnisuite/ui": minor
---

The React `DropdownMenu` draws one highlight that glides to the highlighted row, by pointer and by arrow keys, instead of each row painting its own background. It appears already in place when the menu opens, each submenu has its own while the parent row stays marked, and it hides on disabled rows, when the pointer leaves the menu and after a touch; with `prefers-reduced-motion` it moves without gliding and only fades. Rows sit 2px apart, while separators, group labels and groups keep their spacing, and rows keep their highlighted text colour and `data-highlighted` attribute. The part is `ListHighlight` (`@omnisuite/ui/components/list-highlight`), with its classes in `lib/recipes/list-highlight`; `omitClasses` in `lib/utils` drops classes from a recipe. Props are unchanged, and Effect UI components are unchanged.
