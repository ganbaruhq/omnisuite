# @omnisuite/ui

Shared components and theme for React and Effect UI. For a React 19 app with Tailwind CSS, install the package alongside React and React DOM.

```sh
pnpm add @omnisuite/ui react@19 react-dom@19
```

Load the stylesheet once in your application entry point. Import each component from its own module.

```tsx
import "@omnisuite/ui/globals.css";
import { Button } from "@omnisuite/ui/components/button";

export function SaveButton() {
  return <Button type="submit">Save changes</Button>;
}
```

[Component and styling guide](../../docs/packages/ui.md) · [UI SDK migration](../../docs/react-ui-sdk.md)
