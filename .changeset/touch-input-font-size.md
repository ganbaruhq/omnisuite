---
"@omnisuite/ui": minor
---

React input-like controls use 16px text on a touch screen (`pointer: coarse`) so iOS Safari no longer zooms the page when one gets focus: `Input`, `Textarea`, `SelectTrigger`, `NativeSelect`, `ComboboxInput`, `ComboboxChipsInput`, `CommandInput`, `InputGroupInput` and `InputGroupTextarea`. With a fine pointer, text sizes and `ControlSize` heights stay as they are. The class is exported as `controlTouchTextClasses` from `lib/recipes/control`. Effect UI components are unchanged.
