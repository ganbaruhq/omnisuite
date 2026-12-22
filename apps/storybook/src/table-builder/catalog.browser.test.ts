import type { Meta } from "@storybook/react-vite";
import { expect, it } from "vite-plus/test";

type StoryModule = { readonly default: Meta; readonly [name: string]: unknown };
const tableBuilder = import.meta.glob<StoryModule>("./*.stories.tsx", { eager: true });

it("every @omnisuite/table-builder story sits under Table Builder and follows the global theme", () => {
  expect(Object.keys(tableBuilder)).not.toEqual([]);
  for (const module of Object.values(tableBuilder)) {
    expect(module.default.title).toMatch(/^Table Builder\/[^/]+$/);
    expect(module.default.globals?.theme).toBeUndefined();
  }
});
