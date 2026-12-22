import type { Meta } from "@storybook/react-vite";
import { expect, it } from "vite-plus/test";

type StoryModule = { readonly default: Meta; readonly [name: string]: unknown };
const tableBuilder = import.meta.glob<StoryModule>("./*.stories.tsx", { eager: true });
const stories = (module: StoryModule) =>
  Object.keys(module)
    .filter((name) => name !== "default" && name !== "__namedExportsOrder")
    .sort();

it("every @omnisuite/table-builder story sits under Table Builder and follows the global theme", () => {
  expect(Object.keys(tableBuilder)).not.toEqual([]);
  for (const module of Object.values(tableBuilder)) {
    expect(module.default.title).toMatch(/^Table Builder\/[^/]+$/);
    expect(module.default.globals?.theme).toBeUndefined();
  }
});

it("the query builder shows each of its modes", () => {
  const module = tableBuilder["./query-builder.stories.tsx"];
  expect(module?.default.title).toBe("Table Builder/Query Builder");
  if (module) expect(stories(module)).toEqual(["Advanced", "Command", "Modes"]);
});

it("the data table shows its rows, loading and both kinds of empty", () => {
  const module = tableBuilder["./data-table.stories.tsx"];
  expect(module?.default.title).toBe("Table Builder/Data Table");
  if (module) expect(stories(module)).toEqual(["Default", "Empty", "Loading", "NoMatches"]);
});

it("the filter chip bar shows its URL round trip and a translation", () => {
  const module = tableBuilder["./chip-bar.stories.tsx"];
  expect(module?.default.title).toBe("Table Builder/Filter Chip Bar");
  if (module) expect(stories(module)).toEqual(["Default", "FromLink", "SavedView", "Vietnamese"]);
});

it("the pager shows page/size and cursor tables empty, on one page, on many and loading", () => {
  const module = tableBuilder["./pager.stories.tsx"];
  expect(module?.default.title).toBe("Table Builder/Pager");
  if (module)
    expect(stories(module)).toEqual([
      "Cursor",
      "CursorEmpty",
      "CursorLoading",
      "CursorOnePage",
      "Pages",
      "PagesEmpty",
      "PagesFromLink",
      "PagesLoading",
      "PagesOnePage",
      "Vietnamese",
    ]);
});

it("the date range filter shows its default and a linked range", () => {
  const module = tableBuilder["./date-range.stories.tsx"];
  expect(module?.default.title).toBe("Table Builder/Date Range");
  if (module) expect(stories(module)).toEqual(["Default", "FromLink"]);
});

it("the columns menu shows saved and unsaved choices", () => {
  const module = tableBuilder["./columns.stories.tsx"];
  expect(module?.default.title).toBe("Table Builder/Columns");
  if (module) expect(stories(module)).toEqual(["Default", "Ordered", "Unsaved"]);
});

it("the lookup filters show a search, a link and failing sources", () => {
  const module = tableBuilder["./lookup.stories.tsx"];
  expect(module?.default.title).toBe("Table Builder/Lookup Filters");
  if (module) expect(stories(module)).toEqual(["Default", "FailingSources", "FromLink"]);
});

it("the sort story shows a default sort and a linked one", () => {
  const module = tableBuilder["./sort.stories.tsx"];
  expect(module?.default.title).toBe("Table Builder/Sort");
  if (module) expect(stories(module)).toEqual(["Default", "FromLink"]);
});

it("the browser filter shows a browser-filtered table and a mixed one", () => {
  const module = tableBuilder["./browser-filter.stories.tsx"];
  expect(module?.default.title).toBe("Table Builder/Browser Filter");
  if (module) expect(stories(module)).toEqual(["Browser", "Mixed"]);
});

it("infinite scroll shows both API kinds, from page 1 and from a mid-list link", () => {
  const module = tableBuilder["./infinite.stories.tsx"];
  expect(module?.default.title).toBe("Table Builder/Infinite Scroll");
  if (module) {
    expect(stories(module)).toEqual([
      "Cursor",
      "CursorFromLink",
      "PageSize",
      "PageSizeFromLink",
      "Vietnamese",
    ]);
  }
});
