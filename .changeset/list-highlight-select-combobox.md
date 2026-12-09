---
"@omnisuite/ui": minor
---

The React `Select` and `Combobox` draw one highlight that glides to the highlighted option, by pointer and by arrow keys, like `DropdownMenu`, instead of each option painting its own background. It appears already in place when the list opens, stays on its option while the list scrolls, follows a combobox's highlight to the first match as you type, and hides when no enabled option is highlighted; with `prefers-reduced-motion` it moves without gliding and only fades. Options sit 2px apart, also inside groups, and keep their highlighted text colour and `data-highlighted` attribute. The React `Combobox` now defaults `autoHighlight` to `true`, so typing highlights the first match; pass `autoHighlight={false}` for the previous behaviour, in which filtering out the highlighted option clears the highlight. Other props are unchanged, and Effect UI components are unchanged.
