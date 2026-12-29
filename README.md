# Omnisuite

## Packages

| Package                                                          | Purpose                                                        | Guide                                           |
| ---------------------------------------------------------------- | -------------------------------------------------------------- | ----------------------------------------------- |
| [@omnisuite/ui](packages/ui/README.md)                           | React and Effect UI components, styles and theme tokens.       | [Integration](docs/packages/ui.md)              |
| [@omnisuite/calendar-core](packages/calendar-core/README.md)     | Headless ranges, resource trees and event layout.              | [Integration](docs/packages/calendar-core.md)   |
| [@omnisuite/calendar-react](packages/calendar-react/README.md)   | Controlled React agenda grouped by local date.                 | [Integration](docs/packages/calendar-react.md)  |
| [@omnisuite/calendar-effect](packages/calendar-effect/README.md) | Effect UI calendars, Gantt boards and resource weeks.          | [Integration](docs/packages/calendar-effect.md) |
| [@omnisuite/calendar-sample](packages/calendar-sample/README.md) | Private fixtures and query clients for demos and tests.        | [Integration](docs/packages/calendar-sample.md) |
| [@omnisuite/table-builder](packages/table-builder/README.md)     | React tables with framework-independent filters and URL state. | [Integration](docs/packages/table-builder.md)   |

`calendar-sample` is private. The other packages have npm release targets.
The guides cover the workspace APIs. Check your installed version before using a new export.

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
2. To release, run `pnpm version-packages` on a release branch and merge it into `main` through a PR.
3. On the updated `main`, run `pnpm changeset tag` and `git push --follow-tags`. Only maintainers can
   push release tags, and Publish refuses a tag whose commit is not on `main`.
4. A package tag such as `@omnisuite/ui@0.5.0` publishes only that exact package version.
   A `v*` tag publishes all missing versions. The workflow uses npm trusted publishing in the `npm`
   environment, so it needs no token. Each package lists `ganbaruhq/omnisuite` and `publish.yml`
   as its trusted publisher on npmjs.com.
5. A tag is released only when its Publish run is green. If it fails, fix the cause (for ENEEDAUTH,
   the package's trusted publisher) and re-run the failed job for that tag. Do not delete, move or
   re-create release tags. A re-run for a version older than npm's `latest` publishes under the
   `backport` dist-tag.

## Consuming `@omnisuite/ui`

- Inside a workspace, the package resolves to TypeScript source in `src/`.
- When published, it resolves to the built `dist/`.
- Import `@omnisuite/ui/globals.css` once. It declares `@source` for its own components.

## Consuming `@omnisuite/table-builder`

- `@omnisuite/table-builder/core` has no React code; it imports only react-querybuilder's React-free
  subpaths (such as `react-querybuilder/formatQuery`), so filter adapters and URL parsing can use it alone.
- `@omnisuite/table-builder/react` holds the UI, built from `@omnisuite/ui` components, including `QueryBuilder`.
- Import `@omnisuite/table-builder/styles.css` once, after `@omnisuite/ui/globals.css`. It declares `@source`
  for its own components.

The React components use Vercel UI SDK. See [the migration guide](docs/react-ui-sdk.md) for API changes from Base UI.
