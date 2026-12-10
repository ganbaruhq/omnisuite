---
"@omnisuite/ui": patch
---

A menu or popover opened from a toolbar or button group keeps its corners, shadow and borders. UI
SDK renders the open popup beside its trigger, so the toolbar's and button group's segment styles
squared it, dropped its shadow and gave it a left border, and a split button's trigger lost its
rounded end while its menu was open. A new `child:` variant targets a container's own children
without popups.
