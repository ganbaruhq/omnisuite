---
"@omnisuite/table-builder": patch
"@omnisuite/ui": patch
---

`FilterChipBar`'s editor popovers no longer add their own padding around an editor, whose list or calendar already brings it. An editor opened from "+ Filter" moves to the field's chip once the field is set, instead of following the "+ Filter" button as the new chip pushes it along, and keeps its place while it closes. The date range editor draws a divider between its presets and its calendar. A `CommandSeparator` inside a `CommandList` spans the full width of the `Command`; the list used to clip it 4px short on each side. A `Popover` no longer flashes back to full size for a frame as it finishes closing.
