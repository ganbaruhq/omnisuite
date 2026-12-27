# [@omnisuite/ui](../../packages/ui/README.md)

## Choose an entry point

| Subpath                                    | Contents                                              |
| ------------------------------------------ | ----------------------------------------------------- |
| `/components/*`                            | React components such as `button` and `popover`       |
| `/hooks/*` and `/lib/*`                    | React hooks and shared utilities                      |
| `/effect/components/*` and `/effect/lib/*` | Effect UI components and helpers                      |
| `/globals.css`                             | Shared styles, theme and Tailwind source declarations |

Use React 19 and React DOM 19 for React components. Effect consumers should match the package's optional peers for `effect`, `@effect/ui` and `@effect/ui-kit`. Check the matching Storybook example before porting a React interaction to Effect.

## Charts

`/components/chart` is the shadcn chart component. Compose Recharts parts inside `ChartContainer` and install `recharts` in your app for those imports, in the same version as this package's dependency.

- Name each series in a `ChartConfig` and give it a theme color such as `var(--chart-1)`. Draw it with `fill="var(--color-<key>)"`.
- Give the container a height, for example `min-h-52`, so the chart can measure itself.
- Set `accessibilityLayer` on the Recharts chart for keyboard and screen reader access.

## Diagnose missing styles

1. Confirm your app processes the global CSS with Tailwind and imports it once, before feature stylesheets.
2. Compare the same component and state in Storybook with `pnpm storybook`. If only the app looks different, check stylesheet order and app-level overrides.
3. If the workspace works but an installed build fails, check the package import. Workspace imports resolve to source and npm imports resolve to built files. Avoid importing from `src` or `dist` directly.

## Contribute a component

Use theme tokens for colors. Run `pnpm --filter @omnisuite/ui lint` and `pnpm verify-ui-package` from the repository root. See the [UI SDK guide](../react-ui-sdk.md) when migrating older consumers.
