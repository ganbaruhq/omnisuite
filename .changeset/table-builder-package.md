---
"@omnisuite/table-builder": minor
"@omnisuite/ui": minor
---

Add `@omnisuite/table-builder`, the home of the data table and its filters, with two entry points: `@omnisuite/table-builder/core`, which has no React code and imports react-querybuilder only from its React-free core, `@react-querybuilder/core` (it re-exports that package's `formatQuery`), and `@omnisuite/table-builder/react`, the UI built from `@omnisuite/ui` components. Import `@omnisuite/table-builder/styles.css` once, after `@omnisuite/ui/globals.css`.

**Breaking:** `QueryBuilder` moves from `@omnisuite/ui` to `@omnisuite/table-builder/react`, with no re-export left behind. Import `QueryBuilder`, `QueryBuilderShadcn`, `shadcnControlElements` and the `QueryBuilderMode`, `QueryBuilderProps`, `Field`, `RuleGroupType`, `RuleType` and `ShadcnValueSelectorProps` types from `@omnisuite/table-builder/react`, and `formatQuery` from `@omnisuite/table-builder/core`. `@omnisuite/ui/components/query-builder` and `@omnisuite/ui/components/query-builder/index` are gone, `@omnisuite/ui` no longer depends on `react-querybuilder`, and `@omnisuite/ui/globals.css` no longer includes react-querybuilder's stylesheet or the query builder's rules, which are now in `@omnisuite/table-builder/styles.css`.
