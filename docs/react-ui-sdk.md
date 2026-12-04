# React UI SDK migration

The React components use `@ui-sdk/react` and `@ui-sdk/core` 0.1.0-beta.24. React and React DOM 19 are required. Existing `@omnisuite/ui/components/*` imports, theme recipes, control sizes and button status props remain available.

Import `@omnisuite/ui/globals.css` once. It includes UI SDK layer styles. Popups manage their own mounting and positioning; no portal or positioner wrapper is required.

| Previous API                            | UI SDK API                                                                                       |
| --------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `toast.add(options)`                    | `toast(options)`                                                                                 |
| `toast.close(id)`                       | `toast.dismiss(id)`                                                                              |
| `actionProps: { children, onClick }`    | `action: { label, onAction }`                                                                    |
| `<Toaster toastManager={manager} />`    | `<Toaster toaster={manager} />`                                                                  |
| `createToastManager()`                  | `createToaster()`                                                                                |
| `<TooltipProvider>`                     | Remove the provider; configure `delay` on `Tooltip`                                              |
| `<Drawer swipeDirection="down">`        | `<Drawer side="bottom">`                                                                         |
| `<Drawer swipeDirection="up">`          | `<Drawer side="top">`                                                                            |
| `<Checkbox indeterminate>`              | `<Checkbox checked="indeterminate">`                                                             |
| `Combobox defaultInputValue`            | `Combobox defaultQuery`                                                                          |
| `Combobox itemToStringLabel`            | Pass `{ value, label }` items                                                                    |
| `ComboboxList` item render function     | Use `<ComboboxList />` for styled filtered options, or a children function receiving `{ items }` |
| `ComboboxValue` receives selected array | Receives `{ value, labels, label }`; narrow `value` before using it                              |
| `ComboboxChip` infers its value         | Pass an explicit `value`                                                                         |
| Popup `anchor={ref}`                    | Pass an element, selector or virtual anchor with `getBoundingClientRect`                         |

`onCheckedChange` receives `boolean | "indeterminate"` for checkboxes. Boolean state setters should use `(checked) => setChecked(checked === true)`. Menu checkbox items require a `value`. Optional props should be omitted instead of explicitly passing `undefined`.

The migration removes the Base UI portal/provider exports. UI SDK manages popup lifecycle and toast regions. The Effect UI components retain their Effect runtime and UI kit; shared orientation and selected-tab selectors support both renderers.

UI SDK is in beta. Both SDK packages are pinned together. The workspace release-age exceptions name only these two versions, shadcn 4.24.0 and its registry 0.3.0.

UI SDK owns each primitive’s `data-slot`. Composed controls use `data-omnisuite-slot` for OmniSuite styling hooks, keeping focus rings, chip spacing and clear-button styling without overriding the SDK’s managed attributes.
