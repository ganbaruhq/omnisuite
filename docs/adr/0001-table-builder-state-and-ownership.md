# 1. Table builder: URL state, QueryBuilder's home, server-side sort and paging

Status: accepted (2026-12). Context: ERP-325 (decisions ERP-327 to ERP-337) and its OmniSuite spec, OS-119.

## Context

ERP pages need one data table with chip filters, header sort, paging and column visibility. Each page uses its own router and API, and some tables filter part of their rows in the browser.

## Decisions

1. **Table state lives in the page's URL, through kit helpers, with no router import.** `@omnisuite/table-builder/core` reads and writes the table's keys (`filters`, `sort`, `page`, `cursor`, `size`) with `parseTableSearch` and `toTableSearch`, in the router's default JSON encoding, leaving defaults out and dropping bad values. `useTableState` takes the page's `{search, navigate}` and never imports a router, so any router (or none) can host a table, and the page keeps its own keys. Column visibility is not URL state; it lives in `localStorage`.
2. **`QueryBuilder` moves from `@omnisuite/ui` into `@omnisuite/table-builder/react`, with no re-export left behind.** Filtering is the table builder's domain, and `@omnisuite/ui` drops its `react-querybuilder` dependency. `/core` uses react-querybuilder's model only through the React-free `@react-querybuilder/core`, and its `RuleGroupType` is never public: pages see `FilterValues<typeof config>`.
3. **Sort and paging are server-side; TanStack Table runs in manual mode.** `DataTable` never filters, sorts or pages its rows. A sortable column's header changes `TableRequest.sort` for the page's adapter, one column at a time; there is no comparator and no browser sort. Paging goes to the API as a page number or a cursor. The only browser-side row work is the adapter's `match`, a predicate the state hook applies to loaded rows.

## Consequences

- A page wires the table to its router once (`validateSearch` and `navigate`) and owns its API call through its adapter.
- A column is `sortable` only when its API can sort by it.
- A table that filters in the browser still pages through its API; `match` narrows only the rows already loaded.
