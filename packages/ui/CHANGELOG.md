# @omnisuite/ui

## 0.4.0

### Minor Changes

- 33c59e3: Add `Calendar` on UI SDK's calendar: single, multiple and range selection, one hover highlight that glides across months and follows keyboard focus, a range band drawn per day, struck-through unavailable days, an optional `detail` line per day and ISO week numbers. Sizes `sm`, `default` and `lg` set `--calendar-cell`.
- 1af432e: Add component radius tokens. `rounded-popover` shapes popup surfaces (popover, dropdown menu and
  submenu, select and combobox lists), `rounded-item` the rows in them, the list highlight, command
  items and sidebar menu buttons, and `rounded-tooltip` tooltips. Set `--popover-radius`,
  `--item-radius` or `--tooltip-radius` in a theme to change one family. Unset, they keep today's
  values from `--radius`, resolved on the element itself, so `data-theme="flat"` on any subtree still
  squares them.
- 6c1b947: The React `Command` list draws one `ListHighlight` that glides to the selected item (`data-selected="true"`), by pointer and by arrow keys, instead of each item painting its own background. It appears already in place, moves to the newly selected item as filtering adds and removes items, hides when nothing matches, never sits on a disabled item, and stays on its item while the list scrolls; with `prefers-reduced-motion` it moves without gliding and only fades. Items sit 2px apart and keep their `data-selected` attribute and selected text colour. `ListHighlight` now measures rows to the subpixel, so it fits rows of fractional height (such as 31.5px) exactly. Props are unchanged.
- 6c1b947: The React `DropdownMenu` draws one highlight that glides to the highlighted row, by pointer and by arrow keys, instead of each row painting its own background. It appears already in place when the menu opens, each submenu has its own while the parent row stays marked, and it hides on disabled rows, when the pointer leaves the menu and after a touch; with `prefers-reduced-motion` it moves without gliding and only fades. Rows sit 2px apart, while separators, group labels and groups keep their spacing, and rows keep their highlighted text colour and `data-highlighted` attribute. The part is `ListHighlight` (`@omnisuite/ui/components/list-highlight`), with its classes in `lib/recipes/list-highlight`; `omitClasses` in `lib/utils` drops classes from a recipe. Props are unchanged, and Effect UI components are unchanged.
- 6c1b947: `ListHighlight` gains a pointer/focus targeting mode (`{ mode: "pointer", selector }`): it follows the row under the pointer, falls back to the row with keyboard focus (`:focus-visible`) when the pointer leaves, and fades out over anything else. A `ref` gives a `ListHighlightHandle` whose `hide()` makes the next row jump into place instead of gliding. `Calendar` now draws its hover highlight with it, still `data-omnisuite-slot="calendar-highlight"`, and drops its own hook (`hooks/use-calendar-highlight`): it still glides across months, follows Tab, arrows and PageDown, jumps when the months turn, skips disabled days and touch, and only fades under reduced motion, with the same 200ms timing as before. `Calendar` props are unchanged.
- 6c1b947: The React `Select` and `Combobox` draw one highlight that glides to the highlighted option, by pointer and by arrow keys, like `DropdownMenu`, instead of each option painting its own background. It appears already in place when the list opens, stays on its option while the list scrolls, follows a combobox's highlight to the first match as you type, and hides when no enabled option is highlighted; with `prefers-reduced-motion` it moves without gliding and only fades. Options sit 2px apart, also inside groups, and keep their highlighted text colour and `data-highlighted` attribute. The React `Combobox` now defaults `autoHighlight` to `true`, so typing highlights the first match; pass `autoHighlight={false}` for the previous behaviour, in which filtering out the highlighted option clears the highlight. Other props are unchanged, and Effect UI components are unchanged.
- 6c1b947: Add three motion tiers: `fast` 80ms, `moderate` 160ms and `slow` 240ms, with exits one tier faster (60ms, 120ms and 160ms), and the `ease-out-fluid` curve. They are theme variables (`--transition-duration-fast`, `--transition-duration-fast-exit`, …, `--ease-out-fluid`), Tailwind utilities (`duration-fast`, `duration-fast-exit`, `duration-moderate`, `duration-slow`, …, `ease-out-fluid`) and JS constants in `@omnisuite/ui/lib/ui-interaction-motion` (`MOTION_DURATION`, `MOTION_EXIT_DURATION`, `EASE_OUT_FLUID`, typed by `MotionTier`). `EASE_OUT` is the same curve and is deprecated in favour of `EASE_OUT_FLUID`. Anything on a tier closes on its exit time by itself: while an element is `data-closed` or `data-ending-style`, `duration-fast`, `duration-moderate` and `duration-slow` (and `duration-(--transition-duration-fast)` and so on) run 60ms, 120ms and 160ms. The React `DropdownMenu`, `Select`, `Combobox` and `CommandDialog` popups now open in 80ms and close in 60ms with the same fade and zoom. Props are unchanged.
- e84fa8e: Replace Base UI with Vercel UI SDK in the React components, preserving OmniSuite theme recipes and custom button states. Update shadcn configuration and migrate the component catalog. Consumers must migrate toast calls, drawer sides, checkbox mixed state, and combobox value renderers; see docs/react-ui-sdk.md.
- 6c1b947: The React `SegmentedControl` draws its sliding indicator with the shared `ListHighlight`, with no visible change: same size, alignment, 200ms ease-in-out slide and `ControlSize` scale, for checked radios, `aria-current="page"` links and pressed toggles. The indicator keeps `data-slot="segmented-control-indicator"`. `ListHighlight` gains three optional settings: a `data-slot` of its own (default `list-highlight`) and other attributes, which pass through to the element, `alternatives` on an attribute target, for rows marked by more than one attribute, and `marks="selection"`, for a highlight that marks a state and so also shows on disabled rows and after a touch. Props are unchanged, and Effect UI components are unchanged.
- 736b63d: `Sidebar` takes `expandOnHover`. With `collapsible="icon"` on a pointer device, hovering the collapsed rail expands the fixed sidebar over the page without moving `SidebarInset`, and `SidebarMenuButton` tooltips are not mounted. It opens after 40ms, closes 120ms after the pointer leaves, stays open while a popup inside it is open, ignores the trigger, touch and resizing, and does not reopen under a pointer that just collapsed it.
- edc7570: Add `SidebarMenuCollapsible`, `SidebarMenuCollapsibleTrigger` and `SidebarMenuCollapsibleContent`
  for a menu item with a sub-menu. While the sidebar shows labels, the sub-menu folds under the item.
  Collapsed to icons, the item is highlighted while `active` says one of its sub-items is the current
  page, and the sub-menu opens in a flyout beside the rail on hover, click or keyboard. The current
  sub-item is scrolled into view when the flyout opens and as soon as the sidebar starts to expand,
  and following a link closes the flyout.
- 6c1b947: React input-like controls use 16px text on a touch screen (`pointer: coarse`) so iOS Safari no longer zooms the page when one gets focus: `Input`, `Textarea`, `SelectTrigger`, `NativeSelect`, `ComboboxInput`, `ComboboxChipsInput`, `CommandInput`, `InputGroupInput` and `InputGroupTextarea`. With a fine pointer, text sizes and `ControlSize` heights stay as they are. The class is exported as `controlTouchTextClasses` from `lib/recipes/control`. Effect UI components are unchanged.

### Patch Changes

- 71d15f5: Popups grow out of their trigger and stay put while they open. `DropdownMenu`, `Select`, `Combobox`, `Popover` and `Tooltip` content scale from the anchor's center on the side they open on (`--arrow-offset`), as Base UI does, instead of the popup's aligned corner, so an end-aligned menu wider than its trigger no longer grows diagonally. The content also sets `transition-none`: its open and close motion is a keyframe animation, and the `duration-*` class otherwise transitioned every property, so UI SDK's second placement pass slid the popup sideways and its origin with it. The React `ComboboxEmpty` takes space only while the list is empty, and `ComboboxList` drops its padding then: UI SDK always renders the empty message and marks it, not the content, with `data-empty`, so the forced `block` left a blank band above the results.
- e907f35: The sidebar content no longer reserves a scrollbar gutter, menu buttons use the `rounded-md`
  radius, and the resize rail is promoted to its own layer. Dropdown menus size to their items, at
  least as wide as the trigger, and items no longer wrap.
- 5d993d1: A menu or popover opened from a toolbar or button group keeps its corners, shadow and borders. UI
  SDK renders the open popup beside its trigger, so the toolbar's and button group's segment styles
  squared it, dropped its shadow and gave it a left border, and a split button's trigger lost its
  rounded end while its menu was open. A new `child:` variant targets a container's own children
  without popups.

## 0.3.0

### Minor Changes

- Publish the Effect UI components: `@omnisuite/ui/effect/components/*` and `@omnisuite/ui/effect/lib/*`,
  with `@effect/ui`, `@effect/ui-kit` and `effect` as optional peers. Adds the flat theme
  (`data-theme="flat"`: no radius, no shadows) and shadow tokens in `globals.css`.

## 0.2.0

### Minor Changes

- f6805b5: Add `Command` and `QueryBuilder` (react-querybuilder with shadcn controls) components, avatar color variants and badge, toast refinements, and overscroll containment for the page and scroll areas.
- 3e55316: Give every form-row control the Button height scale, so the same `size` lines up across `Button`, `Input`, `InputGroup`, `SelectTrigger`, `NativeSelect`, `ComboboxInput` and `Toggle`: `xs` 24, `sm` 28, `default` 32, `md` 36, `lg` 40.

  Breaking:

  - The default height of `Input`, `InputGroup`, `SelectTrigger`, `NativeSelect`, `ComboboxInput`, `ComboboxChips` and `Toggle` grows from 28px to 32px. Pass `size="sm"` to keep 28px.
  - `size="sm"` on `SelectTrigger`, `NativeSelect` and `Toggle` is now 28px; the old 24px size is `xs`. `Toggle`'s `lg` is now 40px; the old 32px size is `default`.
  - `Input` takes `size` as a control size and no longer accepts the native numeric `size` attribute; set a width with `className`.

- 86be978: Add `SegmentedControl` and `SegmentedControlItem` for React: the segmented look and a sliding indicator, drawn through whichever primitive has the right behaviour (`render`) — a radio group for one value, links for navigation, a toggle group for a filter that can be cleared. `SegmentedRadioGroup` and `SegmentedRadio` are the radio group ready-made. Effect gets the same look as `segmentedControl.root` / `segmentedControl.item` and a `SegmentedRadioGroup`; there the checked segment paints its own pill and no indicator slides. Sizes follow the control scale (`xs` 24 · `sm` 28 · `default` 32 · `md` 36 · `lg` 40).
- 4f340f9: Publish the class recipes the React components now share with the workspace's Effect UI components,
  as framework-free modules under `@omnisuite/ui/lib/recipes/*`: `avatar`, `badge`, `breadcrumb`,
  `button-group`, `card`, `combobox`, `drawer`, `dropdown-menu`, `empty`, `input-group`, `input-otp`,
  `kbd`, `layer-card`, `page`, `popover`, `radio-group`, `separator`, `sheet`, `sidebar`, `skeleton`,
  `slider`, `status-dot`, `tag`, `toggle-group`, `toggle` and `toolbar`. `sidebar` also exports the
  sidebar's sizes, timing, easing and mobile breakpoint (`sidebarDefaultWidthPx`, `sidebarWidthMobile`,
  `sidebarWidthIcon`, `sidebarAnimationDuration`, `sidebarEasing`, `sidebarMobileBreakpointPx`,
  `sidebarMobileQuery`). The React components render the same classes as before.
- 86be978: Add `Tabs`, `TabsList`, `TabsTrigger` and `TabsContent` for React, and `Tabs` for Effect, spaced as shadcn `base-mira` spaces them. `TabsList` takes `variant` (`default`, `line`) and a control `size`: a horizontal list is as tall as a `Button` of that size (`xs` 24, `sm` 28, `default` 32, `md` 36, `lg` 40).

### Patch Changes

- 91e9996: Remove the optional `@effect/ui`, `@effect/ui-kit` and `effect` peer dependencies. The published
  package ships no Effect code and has no `./effect` export, so nothing in it imports them. They come
  back as peers when the Effect components are published.
- 027e243: Add semantic color tokens for Badge and Avatar and enforce theme colors with shadcn lint.

## 0.1.0

### Minor Changes

- f62944b: Publish the UI components, TypeScript declarations, and Tailwind CSS for other applications.
