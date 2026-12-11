---
"@omnisuite/ui": patch
---

`ButtonGroup` keeps the outer corners on a `Select` or `Combobox` that ends the group. Both render a hidden form input (`data-slot="…-form-input"`, now a `<textarea>`) after their trigger; the group counted it as its last child, so the visible trigger lost its right-hand radius. Hidden form inputs, including the `type="hidden"` one a `multiple` control adds per selected value, are now skipped, as popups already were. So is a popup that is pre-rendered `hidden` while its trigger is hovered, which used to square the trigger's corners until it was opened.
