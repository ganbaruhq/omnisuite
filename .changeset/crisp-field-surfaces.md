---
"@omnisuite/ui": minor
---

Form fields no longer look disabled at rest. `Input`, `Textarea`, `Select`, `NativeSelect`, `InputGroup`, `Combobox` (chips included) and `InputOTP` sit on a clean surface with a hairline contact shadow, and the border of all but `InputOTP` firms up under the pointer. They used to share one grey tint with their disabled state. Disabled fields are now flat and grey with `text-muted-foreground` text instead of 50% opacity, so their value stays readable; a disabled `InputGroup` or chips `Combobox` now shows that state on the whole field. Search boxes inside `Combobox` and `Command` popups keep the quiet tint. React and Effect components share the change.

`globals.css` adds the theme tokens `--field`, `--field-disabled` and `--input-hover`, with the utilities `bg-field`, `bg-field-disabled` and `border-input-hover`. The field shadow is `--shadow-2xs`, so `data-theme="flat"` still removes it.
