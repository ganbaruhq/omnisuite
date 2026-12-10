# UI Storybook

The shared React and Effect UI catalog, using the package's real components, fonts, Tailwind styles, and theme tokens.

From the repository root:

```sh
pnpm storybook
pnpm --filter @omnisuite/storybook build
pnpm --filter @omnisuite/calendar-example exec playwright install chromium
pnpm --filter @omnisuite/storybook test:browser
```

Development runs at http://localhost:6006. Static output is written to `apps/storybook/dist`.

Stories are grouped as `React/Components`, `React/Form`, `Effect/Components` and `Effect/Form`, plus `Table Builder` for `@omnisuite/table-builder`. Use the theme toolbar to switch any story between light and dark. Resize the preview to check the responsive drawer and sidebar.

Add React stories under `src/react/*.stories.tsx` and import components through `@omnisuite/ui/components/*`; do not duplicate their implementation here. Effect stories go under `src/effect`, described below. `@omnisuite/table-builder` stories go under `src/table-builder`, import `@omnisuite/table-builder/react`, and are titled `Table Builder/*`; that folder's `catalog.browser.test.ts` checks their titles and the Query builder's modes.

The component catalog has **39 paired components** (25 under Components, 14 under Form), with matching story names and content in both renderers. `catalog.browser.test.ts` checks the pairing, title groups, inherited mount plays, and absence of theme overrides. React-only Command, Fancy button, Native select, Text morph and Empty illustration stay under `React/Components`; the unpaired `React/Form/Form` and `React/Form/New collection` stay under `React/Form`. The former mixed Button/Group/Fancy, Input/Multiline, and Overlays examples have dedicated component files.

Autodocs follows the theme toolbar too. Open overlays use iframe previews so dialogs, sheets and popovers cannot cover the docs page.

Effect stories live under `src/effect`, import `@omnisuite/ui/effect/components/*`, and mount through `EffectMount` (`BrowserHost.mount` in a React effect, interrupted on unmount; a mount that fails is logged). They inherit the same theme decorator. Keep `strict` and `exactOptionalPropertyTypes` inherited from the root tsconfig.

| Story group                           | Components and behavior                                                                                                      |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `Effect/Form/New collection`          | Button, input, label, textarea, field, checkbox, switch, dialog, select, tooltip, toast                                      |
| `Effect/Components/Collection detail` | Badge, breadcrumb, card, button group, empty, input group, kbd, layer card, page, separator, skeleton, status dot, tag, text |
| `Effect/Form/Choice controls`         | Combobox, radio group, slider, toggle, toggle group, input OTP; validation through Field                                     |
| `Effect/Components/Collection list`   | Dropdown menus, nested popover, filter Sheet, row actions                                                                    |
| `Effect/Components/Workspace shell`   | Sidebar, collapsible navigation, avatar, toolbar, all composed pages                                                         |
| `Effect/Components/Drawer`            | Swipe handle and snap points                                                                                                 |
| `Effect/Form/New collection vs React` | Interactive React and Effect forms side by side                                                                              |

`test:browser` runs three Vitest browser projects with the same Playwright version as the calendar example:

- `effect-browser` runs every `src/**/*.browser.test.ts` file, except the touch ones, against portable stories: the behavioural tests of the composed Effect pages under `src/effect`, React/Effect comparisons next to them, and React-only tests (such as the ListHighlight and motion-tier tests) under `src/react`.
- `touch-browser` runs `src/**/*.touch.browser.test.ts` in a touch context (`pointer: coarse`, `hover: none`) from the first test on. Touch emulation can't be switched off again within a page, so coarse-pointer cases live in these files, not in the other projects.
- `storybook` uses `@storybook/addon-vitest` to render the complete catalog and run story `play` functions.

Put a test in `src/react` when it only covers React components, and in `src/effect` when it covers Effect UI or compares the two. All projects fail on Effect's logged “failed view” errors. The workspace `pnpm run check` includes all three; no separate Storybook server is required.

Effect API differences visible in these demos: Button busy status is consumer-owned; Tag selection/removal is consumer composition; Toast avatar/date/actions and async completion are composed through provider parts and a scoped Command. Effect Sidebar supports offcanvas and left/right; React additionally has rail resizing and other collapse/visual variants. Effect Sheet supports swipe dismissal. No component implementation or React class output is changed by this catalog.
