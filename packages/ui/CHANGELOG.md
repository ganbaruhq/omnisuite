# @omnisuite/ui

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
