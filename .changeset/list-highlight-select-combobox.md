---
"@omnisuite/ui": minor
---

The React `Select` and `Combobox` draw one highlight that glides to the highlighted option, by pointer and by arrow keys, like `DropdownMenu`, instead of each option painting its own background. It appears already in place when the list opens, stays on its option while the list scrolls, follows a combobox's highlight to the first match as you type (with `autoHighlight`), and hides when no enabled option is highlighted; with `prefers-reduced-motion` it moves without gliding and only fades. Options sit 2px apart, also inside groups, and keep their highlighted text colour and `data-highlighted` attribute. `ListHighlight` now matches rows with fractional widths exactly. Props are unchanged, and Effect UI components are unchanged.
