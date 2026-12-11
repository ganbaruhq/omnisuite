import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";

import { defineTable, type SortKey } from "@omnisuite/table-builder/core";
import { DataTable, useTableState, type DataTableColumn } from "@omnisuite/table-builder/react";

import { AddressBar, useFakeUrl } from "./fake-url";
import { MEMBERS, type Member } from "./fixtures";

const meta = {
  title: "Table Builder/Sort",
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const joined = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });

const COLUMNS: readonly DataTableColumn<Member>[] = [
  { id: "name", label: "Name", sortable: true },
  { id: "email", label: "Email" },
  { id: "role", label: "Role" },
  {
    id: "joined",
    label: "Joined",
    sortable: true,
    cell: (member) => joined.format(new Date(member.joined)),
  },
];

const members = defineTable({
  columns: COLUMNS,
  defaultSort: [{ id: "joined", desc: true }],
});

/** Stands in for the API: the server sorts, never the table. */
function serverSort(rows: readonly Member[], sort: readonly SortKey[]): readonly Member[] {
  return rows.toSorted((a, b) => {
    for (const { id, desc } of sort) {
      const order = String(a[id as keyof Member]).localeCompare(String(b[id as keyof Member]));
      if (order !== 0) return desc ? -order : order;
    }
    return 0;
  });
}

/** A page wiring the header sort to its URL: what the adapter gets is shown under it. */
function MembersTable({ initialUrl = "" }: { readonly initialUrl?: string }) {
  const url = useFakeUrl(initialUrl);
  const table = useTableState(members, url);
  const rows = React.useMemo(() => serverSort(MEMBERS, table.request.sort), [table.request.sort]);
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <DataTable
        aria-label="Members"
        columns={COLUMNS}
        rows={rows}
        getRowId={(member) => member.id}
        sort={table.sort}
        empty={null}
      />
      <AddressBar url={url} />
      <pre
        aria-label="Request"
        className="content-scrollbar overflow-auto rounded-lg border bg-muted/45 p-4 text-xs text-muted-foreground"
      >
        {JSON.stringify({ sort: table.request.sort, page: table.request.page }, null, 2)}
      </pre>
    </div>
  );
}

/**
 * Name and Joined sort; newest first by default. A click cycles ascending → descending → the
 * default, and moves the page back to the first.
 */
export const Default: Story = {
  render: () => <MembersTable initialUrl="?tab=people&page=3" />,
};

/** Opened from a link: the URL's sort applies, and ids that aren't sortable are dropped. */
export const FromLink: Story = {
  render: () => <MembersTable initialUrl="?sort=email,-name" />,
};
