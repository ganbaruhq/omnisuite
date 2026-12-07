# Omnisuite

Shared packages published to npm under the `@omnisuite` scope.

| Package                    | What it is                                                        |
| -------------------------- | ----------------------------------------------------------------- |
| `@omnisuite/ui`            | shadcn-based React components and theme (UI SDK, Tabler icons).   |
| `@omnisuite/calendar-core` | Headless calendar and resource timeline model (Effect, Temporal). |

`packages/` holds these published packages and two private workspace packages, which are never
published (`"private": true`):

- `packages/calendar-effect` (`@omnisuite/calendar-effect`): Effect UI bindings for
  `@omnisuite/calendar-core`: the headless `ResourceTimeline`, what a page needs to move it
  through time, and `@omnisuite/calendar-effect/gantt`, the same timeline drawn as a Gantt
  board. Like the Effect UI components under `@omnisuite/ui/effect/*`, it is workspace-only
  until Effect UI is released.
- `packages/calendar-sample` (`@omnisuite/calendar-sample`): the sample hostel board and
  the window and resource query clients that the calendar example shows.

`apps/` holds private tooling:

- `apps/storybook`: the React and Effect UI catalog, comparison stories, and Effect browser tests.
  Includes the benchmark form, collection pages and workspace shell.
- `apps/calendar-example`: a showcase and browser tests for the calendar packages, drawn with
  Effect UI.

`pnpm run check` runs the browser tests of Storybook and the calendar example (`test:browser`).

## Develop

```sh
pnpm install
pnpm --filter @omnisuite/calendar-example exec playwright install chromium
pnpm run check                               # lint, typecheck, unit and browser tests
pnpm storybook                               # http://localhost:6006
pnpm --filter @omnisuite/calendar-example dev
```

Packages declare explicit version ranges rather than `catalog:`, because the platform repo
includes this repo as a git submodule inside its own pnpm workspace.

Run `pnpm --filter @omnisuite/ui lint` after changing UI source. It uses Vite+ / Oxlint
with `@shadcn/lint`; `packages/ui/.oxlintrc.json` enables `shadcn/no-raw-colors`
to require theme colors. Component and theme discovery uses `packages/ui/components.json`.
Both workspace check commands include this lint step. Configure additional policies in
the same file; available rules: https://github.com/shadcn-ui/lint#rules.

## Release

1. In each PR that changes a published package, add a changeset: `pnpm changeset`.
2. To release, run `pnpm version-packages` and commit, then run `pnpm changeset tag` and `git push --follow-tags`.
3. The Publish workflow runs on the tag and publishes every package version not yet on npm. It uses npm trusted
   publishing, so it needs no token. Each package lists `ganbaruhq/omnisuite` and `publish.yml`
   as its trusted publisher on npmjs.com.

## Consuming `@omnisuite/ui`

- Inside a workspace, the package resolves to TypeScript source in `src/`.
- When published, it resolves to the built `dist/`.
- Import `@omnisuite/ui/globals.css` once. It declares `@source` for its own components.

The React components use Vercel UI SDK. See [the migration guide](docs/react-ui-sdk.md) for API changes from Base UI.

### Structural themes

Set `data-theme="maia"` on `<html>` or a container to use roomier cards, pill-shaped controls,
and a 36px default control height. Use `data-theme="flat"` for square corners and no elevation.
Both presets work in light and dark mode. Put the preset on `<html>` to include content portaled
to `document.body`.

You can also override these CSS variables on `:root` or a container after importing the theme:

| Tokens                                                 | Applies to                                                                                            |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `--card-spacing`, `--card-spacing-sm`, `--card-radius` | Card padding, gaps, and corners                                                                       |
| `--control-height`, `--control-px`                     | Default control height and horizontal padding. Add `-xs`, `-sm`, `-md`, or `-lg` for the other sizes. |
| `--control-radius`, `--control-radius-lg`              | Control corners, with a separate large size                                                           |
| `--control-text`, `--control-leading`                  | Button and toggle text, and mobile input text                                                         |
| `--control-text-xs`, `--control-leading-xs`            | Extra-small button and toggle text                                                                    |
| `--control-field-text`, `--control-field-leading`      | Select and desktop input text                                                                         |
| `--field-gap`                                          | Gap between a field’s label, control, and other content                                               |

### Prose measure

Add `typeset-prose` alongside `typeset` to cap the line length at `65ch`. Override
`--typeset-measure` on the article or an ancestor to set a different measure.
