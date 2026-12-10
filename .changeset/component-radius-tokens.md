---
"@omnisuite/ui": minor
---

Add component radius tokens. `rounded-popover` shapes popup surfaces (popover, dropdown menu and
submenu, select and combobox lists), `rounded-item` the rows in them, the list highlight, command
items and sidebar menu buttons, and `rounded-tooltip` tooltips. Set `--popover-radius`,
`--item-radius` or `--tooltip-radius` in a theme to change one family. Unset, they keep today's
values from `--radius`, resolved on the element itself, so `data-theme="flat"` on any subtree still
squares them.
