# UI Storybook

Interactive stories for `@omnisuite/ui`, using the package's real components, fonts, Tailwind styles, and theme tokens.

From the repository root:

```sh
pnpm storybook
pnpm --filter @omnisuite/storybook build
```

Development runs at http://localhost:6006. Static output is written to `apps/storybook/dist`.

Use the theme toolbar to switch between light and dark. Use the viewport toolbar to check the responsive drawer and sidebar.

Stories are grouped by the library the component is built on:

- `src/react/*.stories.tsx`, titled `React/…`, import through `@omnisuite/ui/components/*`.
- `src/effect/*.stories.tsx`, titled `Effect/Components/…`, import through `@omnisuite/ui/effect/components/*`. Each story defines an Effect UI component and shows it with `EffectStory` from `src/effect/effect-story.tsx`, which mounts it into the React story and releases it when the story unmounts.

Do not duplicate a component's implementation here.
