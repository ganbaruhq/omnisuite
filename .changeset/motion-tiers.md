---
"@omnisuite/ui": minor
---

Add three motion tiers: `fast` 80ms, `moderate` 160ms and `slow` 240ms, with exits one tier faster (60ms, 120ms and 160ms), and the `ease-out-fluid` curve. They are theme variables (`--transition-duration-fast`, `--transition-duration-fast-exit`, …, `--ease-out-fluid`), Tailwind utilities (`duration-fast`, `duration-fast-exit`, `duration-moderate`, `duration-slow`, …, `ease-out-fluid`) and JS constants in `@omnisuite/ui/lib/ui-interaction-motion` (`MOTION_DURATION`, `MOTION_EXIT_DURATION`, `EASE_OUT_FLUID`). Anything on a tier closes on its exit time by itself: while an element is `data-closed` or `data-ending-style`, `duration-fast`, `duration-moderate` and `duration-slow` (and `duration-(--transition-duration-fast)` and so on) run 60ms, 120ms and 160ms. The React `DropdownMenu`, `Select`, `Combobox` and `CommandDialog` popups now open in 80ms and close in 60ms with the same fade and zoom. Props are unchanged.
