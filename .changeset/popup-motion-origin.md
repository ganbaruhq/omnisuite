---
"@omnisuite/ui": patch
---

Popups grow out of their trigger and stay put while they open. `DropdownMenu`, `Select`, `Combobox`, `Popover` and `Tooltip` content scale from the anchor's center on the side they open on (`--arrow-offset`), as Base UI does, instead of the popup's aligned corner, so an end-aligned menu wider than its trigger no longer grows diagonally. The content also sets `transition-none`: its open and close motion is a keyframe animation, and the `duration-*` class otherwise transitioned every property, so UI SDK's second placement pass slid the popup sideways and its origin with it. The React `ComboboxEmpty` takes space only while the list is empty, and `ComboboxList` drops its padding then: UI SDK always renders the empty message and marks it, not the content, with `data-empty`, so the forced `block` left a blank band above the results.
