# @omnisuite/ui

## 0.13.0

### Minor Changes

- ee93752: `Badge` now defaults to the `sm` size. Pass `size="md"` to keep the previous size.
- 8b8472e: Add AlignUI-style vertical resize wrapper and corner handle to `Textarea` (with `simple`, `containerClassName`, and `footer` props), keeping `InputGroupTextarea` plain. Add `ghost-destructive`, `ghost-success`, and `success` `Button` variants plus `--shadow-button-success-focus`.

## 0.12.0

### Minor Changes

- 3df74ce: Match the Mira dialog: 24rem default width, 1rem padding, and a tighter header and close button.

  Add `--surface-padding`, the padding of cards, layer cards, drawers and toasts. `--dialog-padding` and `--sheet-padding` follow it and can be set on their own.

### Patch Changes

- Remove the outline from `pill-color` and `color` badges and strengthen their fill. Flatten `Card` and `LayerCard` to a hairline border, and lift a `LayerCard` when its `data-stretched-link` is hovered.

## 0.11.0

### Minor Changes

- f17d2bc: Form fields no longer look disabled at rest. `Input`, `Textarea`, `Select`, `NativeSelect`, `InputGroup`, `Combobox` (chips included) and `InputOTP` sit on a clean surface with a hairline contact shadow, and the border of all but `InputOTP` firms up under the pointer. They used to share one grey tint with their disabled state. Disabled fields are now flat and grey with `text-muted-foreground` text instead of 50% opacity, so their value stays readable; a disabled `InputGroup` or chips `Combobox` now shows that state on the whole field. Search boxes inside `Combobox` and `Command` popups keep the quiet tint. React and Effect components share the change.

  `globals.css` adds the theme tokens `--field`, `--field-disabled` and `--input-hover`, with the utilities `bg-field`, `bg-field-disabled` and `border-input-hover`. The field shadow is `--shadow-2xs`, so `data-theme="flat"` still removes it.

- f17d2bc: Add `components/chart`, the shadcn chart component on Recharts 3: `ChartContainer`, `ChartTooltip`, `ChartLegend` and their content components.

### Patch Changes

- f17d2bc: A sidebar menu button's text changes color together with its background, without a fade.
- b5848b5: Name the types of `ChartTooltip` and `ChartLegend`, so apps can build declarations from the source.

## 0.10.0

### Minor Changes

- b6e2771: Add `Callout`, a borderless tinted notice box with `neutral`, `info`, `warning` and `destructive` tones.

### Patch Changes

- f2091ee: `ButtonGroup` and `ButtonGroupText` round their outer corners with `rounded-control`, so a theme's control radius reaches grouped buttons such as the table's filter chips.
- 1a7e46d: A toast's action is an outlined button under the text, lined up with it. The toast icon has no frame and lines up with the title. `data: { variant: "no-icon" }` shows a toast without an icon.

## 0.9.1

### Patch Changes

- Make FancyButton respect the theme's control radius, including large and icon buttons and their inner highlights.
- dc61757: Draw the `SidebarMenuSubButton` focus ring inside the button, so the sub-menu's collapsing wrappers no longer clip it.

## 0.9.0

### Minor Changes

- c196f91: Add InlineCopyText for copying plain or formatted values with a button that appears on hover and keyboard focus and stays visible on touchscreens.
- 0bfb65a: Add SheetBleed for full-width rows, such as a sticky tab bar, inside a padded sheet body.

### Patch Changes

- 5a59fb3: Render InlineCopyText's plain text in its own element, so a narrow container can shorten it while the copy button stays visible.
- 96b74ab: Open the mobile sidebar sheet at 14rem and keep it at the sidebar width on small screens.
- df1d070: Use a neutral 3px focus ring for form controls, including select triggers and grouped inputs. Customize the light and dark colors with `--ring-neutral` and the width with `--input-focus-width`.
- ca4484a: Give small badges a 4px gap between icon and label, the same as medium and large badges.

## 0.8.0

### Minor Changes

- 3ffae5b: Add a `[data-theme]` shadcn token bridge (deriving Omnisuite surface/badge/invert tokens and resetting nested radius/control overrides) and ship the `olive` (Lyra) theme preset.

## 0.7.0

### Minor Changes

- 73f1211: Extract button and control size scale into CSS design tokens (`--control-height-{xs,sm,default,md,lg}`, `--control-px-{xs,sm,default,md,lg}`, and `--control-font-size`), preserving default dimensions while allowing themes such as `data-theme="maia"` or apps to scale buttons and form controls together.

## 0.6.0

### Minor Changes

- 899bfc0: Add an opt-in shadcn Maia theme (`data-theme="maia"`): neutral palette, Figtree, pill controls and large-radius cards. New `rounded-control`, `rounded-control-lg` and `rounded-card` radius tokens (default look unchanged), and `--font-family-sans` to swap the typeface per subtree.
- 0339b36: Add `WorkspaceSwitcher` (`@omnisuite/ui/components/workspace-switcher`) for switching workspaces from a sidebar header, and use the `sidebar-primary` token for active sidebar menu and sub-menu items.

## 0.5.3

### Patch Changes

- 1c28c8c: Share menu spacing tokens across dropdowns and command popovers. Align inline search, section headings and compact rows with the small button size.
- 1c28c8c: Keep secondary buttons filled on hover and when expanded, using the secondary theme colors.

## 0.5.2

### Patch Changes

- Expose the Mira table cell inset as a spacing token and allow the pager to inherit padding from a card footer.

## 0.5.1

### Patch Changes

- 1d09f1a: Use a consistent 2 px focus ring for form fields. Command search shares the input group focus ring around the field and its icon.

  React buttons, inputs and input groups use the small size by default. The filter chip's remove button matches the new height.

  The Add Filter button uses a compact F keycap with the standard trailing icon spacing.

## 0.5.0

### Minor Changes

- 01ad7eb: `Button` text is `text-xs/relaxed` (12px) at every size, the same as the form controls (`Input`, `Select`, `NativeSelect`, `Combobox`), so a button beside a field reads alike. `default`, `sm`, `md` and `lg` were `text-sm` (14px); heights, padding and icon sizes are unchanged.
- ab9e336: `DropdownMenu` rows (items, checkbox and radio items, and submenu triggers) are `text-xs` (12px), the same size as `Button`, `Select`, `Combobox` and `Command`, so a menu reads like the button that opens it and the lists beside it. They were `text-sm` (14px); row height, padding and icon sizes are unchanged.
- 064592b: Add `DataTable` to `@omnisuite/table-builder/react`, a table driven by column declarations on TanStack Table 9 in manual mode: it never filters, sorts or pages the `rows` it is given. A page declares each column once as a `DataTableColumn` (`id`, `label`, optional `cell` renderer, `hideable`, `sortable` and `minScreen`), and a column shows only on screens from its `minScreen` (`sm`, `md` or `lg`) up. With `onRowClick`, rows are focusable and open on click or Enter, while clicks on a control inside the row, such as an actions menu in the last column, stay with that control. While `loading` with no rows the table shows skeleton rows, and with no rows it shows the page's `empty` content. `toolbar`, `footer` and `columnVisibility` are there for the filter bar, the pager and the "Columns" menu. `@omnisuite/table-builder/core` adds the React-free `ColumnDef` type and the `Screen`, `screenAt` and `isShownAt` breakpoint helpers, and `/react` adds `useScreen`. `@omnisuite/ui` adds `Table` (`@omnisuite/ui/components/table`: `Table`, `TableHeader`, `TableBody`, `TableFooter`, `TableRow`, `TableHead`, `TableCell`, `TableCaption`), a React-only kit table whose rows marked `data-clickable` get a pointer and a focus outline.
- 064592b: Add `@omnisuite/table-builder`, the home of the data table and its filters, with two entry points: `@omnisuite/table-builder/core`, which has no React code and imports react-querybuilder only from its React-free core, `@react-querybuilder/core` (it re-exports that package's `formatQuery`), and `@omnisuite/table-builder/react`, the UI built from `@omnisuite/ui` components. Import `@omnisuite/table-builder/styles.css` once, after `@omnisuite/ui/globals.css`.

  **Breaking:** `QueryBuilder` moves from `@omnisuite/ui` to `@omnisuite/table-builder/react`, with no re-export left behind. Import `QueryBuilder`, `QueryBuilderShadcn`, `shadcnControlElements` and the `QueryBuilderMode`, `QueryBuilderProps`, `Field`, `RuleGroupType`, `RuleType` and `ShadcnValueSelectorProps` types from `@omnisuite/table-builder/react`, and `formatQuery` from `@omnisuite/table-builder/core`. `@omnisuite/ui/components/query-builder` and `@omnisuite/ui/components/query-builder/index` are gone, `@omnisuite/ui` no longer depends on `react-querybuilder`, and `@omnisuite/ui/globals.css` no longer includes react-querybuilder's stylesheet or the query builder's rules, which are now in `@omnisuite/table-builder/styles.css`.

- 064592b: Add the footer `Pager` to `@omnisuite/table-builder/react` for tables declared `paging: "pages"`. It shows the rows on the page (`21–40 of 134`, or `20 rows` for a cursor API, which has no count), a "Rows per page" picker, `Page x/y` and first, previous, next and last buttons; a cursor table moves only to the API's previous or next cursor. While a page loads the rows stay, the summary shows a spinner and every control is disabled; with no rows the bar still shows, its buttons disabled. All text goes through the translator, and numbers follow its locale. `useTableState(...).paging.pages` holds the moves (`goToPage`, `goToCursor`, `setSize`) and `pagerProps(result)`, which builds the pager's props from what the API returned. Moving between pages pushes a history entry; a size change replaces it and goes back to page 1 or the first cursor. The page size lives in the URL as `size`, in `pages` mode only: left out at the default and dropped when the table doesn't declare it (`pageSizes`, default `10, 20, 50, 100`). `/core` adds the pure `goToPage`, `goToCursor` and `setPageSize` transitions. `@omnisuite/ui` adds `Spinner` (`@omnisuite/ui/components/spinner`), a React-only spinning loader that is a `status` named "Loading" and stops under reduced motion.
- ab9e336: `Table`'s header stands apart from its rows: `TableHeader` has a light `bg-muted/50` fill that stays the same under the pointer, and `TableHead` is `text-xs` (12px) in `text-muted-foreground`, like a sortable column's button. It was `text-sm` (14px) in `text-foreground` with no fill; the 40px height is unchanged.

### Patch Changes

- 5c844cd: `ButtonGroup` keeps the outer corners on a `Select` or `Combobox` that ends the group. Both render a hidden form input (`data-slot="…-form-input"`, now a `<textarea>`) after their trigger; the group counted it as its last child, so the visible trigger lost its right-hand radius. Hidden form inputs, including the `type="hidden"` one a `multiple` control adds per selected value, are now skipped, as popups already were. So is a popup that is pre-rendered `hidden` while its trigger is hovered, which used to square the trigger's corners until it was opened.
- a8a3da8: `Button` sits its icon closer to the label on the compact sizes, following shadcn's base-nova spacing for the same heights: `xs` and `sm` use `gap-1` (4px), `default` and `md` use `gap-1.5` (6px). `lg` keeps `gap-2`, as new-york-v4 does at 40px. Every size previously used an 8px gap (6px on `xs`), which read as loose beside a 16px icon on a 32px button.
- 5e57c18: `globals.css` loads Inter's Latin and Vietnamese letters from one bundled font file (98 KB) instead of three (221 KB). On some screens the separate files rendered at different heights, so "ờ" and "ạ" came out shorter than "o" and "a". The family is still `"Inter Variable"`, and other alphabets still load from Fontsource when used.
- ab9e336: Match the icon size and spacing of `SelectTrigger` to `Button` at each control size in React and Effect.
- ab9e336: `FilterChipBar`'s editor popovers no longer add their own padding around an editor, whose list or calendar already brings it. An editor opened from "+ Filter" moves to the field's chip once the field is set, instead of following the "+ Filter" button as the new chip pushes it along, and keeps its place while it closes. The date range editor draws a divider between its presets and its calendar. A `CommandSeparator` inside a `CommandList` spans the full width of the `Command`; the list used to clip it 4px short on each side. A `Popover` no longer flashes back to full size for a frame as it finishes closing.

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
