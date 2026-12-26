import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";

import { InlineCopyText } from "@omnisuite/ui/components/inline-copy-text";
import { Text } from "@omnisuite/ui/components/text";
import {
  ColumnsMenu,
  DataTable,
  useColumnSizing,
  useColumnOrder,
  useColumnVisibility,
  type DataTableColumn,
  type SortSlice,
} from "@omnisuite/table-builder/react";

import { MEMBERS, type Member } from "./fixtures";

const meta = {
  title: "Table Builder/Column sizing",
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const COLUMNS: readonly DataTableColumn<Member>[] = [
  { id: "name", label: "Name", sortable: true, hideable: false },
  {
    id: "email",
    label: "Email",
    cell: (member) => <InlineCopyText>{member.email}</InlineCopyText>,
  },
  {
    id: "notes",
    label: "Notes",
    width: 220,
    minWidth: 100,
    maxWidth: 400,
    cell: (member) => (
      <div className="flex flex-col">
        <Text as="span">
          {member.name} joined as {member.role.toLowerCase()} and looks after the shared workspace
        </Text>
        <Text as="span" variant="secondary" size="xs">
          {member.seats} seats in the current plan
        </Text>
      </div>
    ),
  },
  { id: "role", label: "Role" },
  { id: "status", label: "Status", resizable: false },
];

/** Sorts nothing: it only shows which header the viewer pressed. */
function useStorySort(): SortSlice {
  const [sort, setSort] = React.useState<SortSlice["sort"]>([]);
  return {
    sort,
    toggle: (id) => setSort((current) => [{ id, desc: current[0]?.desc === false }]),
  };
}

function MembersTable({ columnsStorage }: { columnsStorage?: false }) {
  const options = { columns: COLUMNS, tableId: "storybook-column-sizing", columnsStorage };
  const visibility = useColumnVisibility(options);
  const order = useColumnOrder({ ...options, defaultPins: ["name", "email"] });
  const columnSizing = useColumnSizing(options);
  const sort = useStorySort();
  return (
    <div className="mx-auto w-full max-w-5xl">
      <DataTable
        aria-label="Members"
        columns={order.columns}
        pinnedIds={order.pinnedIds}
        columnBorders={order.columnBorders}
        columnVisibility={visibility.columnVisibility}
        columnSizing={columnSizing}
        sort={sort}
        rows={MEMBERS}
        getRowId={(member) => member.id}
        empty={null}
        toolbar={
          <div className="flex justify-end">
            <ColumnsMenu {...order.menu} {...visibility} columnSizing={columnSizing} />
          </div>
        }
      />
    </div>
  );
}

/**
 * Turn on "Resize columns" in the "Columns" menu, then drag a header's right edge, or focus it and press Left and Right (Shift for larger steps, Home
 * and End for the limits). Double-click it or press Enter to fit the content, or
 * turn on "Fit to content" in the menu for every column. Wrap a column's text from the
 * "Columns" menu. Status can't be resized.
 */
export const Default: Story = { render: () => <MembersTable /> };

/** Widths and wrapping last until the story reloads. */
export const Unsaved: Story = { render: () => <MembersTable columnsStorage={false} /> };

function MenuWithoutOrdering() {
  const options = { columns: COLUMNS, tableId: "storybook-column-sizing-basic" };
  const visibility = useColumnVisibility(options);
  const columnSizing = useColumnSizing(options);
  return (
    <DataTable
      aria-label="Members"
      columns={COLUMNS}
      columnVisibility={visibility.columnVisibility}
      columnSizing={columnSizing}
      rows={MEMBERS}
      getRowId={(member) => member.id}
      empty={null}
      toolbar={<ColumnsMenu columns={COLUMNS} {...visibility} columnSizing={columnSizing} />}
    />
  );
}

/** Column sizing on its own, without ordering and pins. */
export const WithoutOrdering: Story = { render: () => <MenuWithoutOrdering /> };

/** The declared widths and wrapping apply without `useColumnSizing`; nothing can be resized. */
export const Declared: Story = {
  render: () => (
    <DataTable
      aria-label="Members"
      columns={COLUMNS.map((column) =>
        column.id === "notes" ? { ...column, wrap: true } : column,
      )}
      rows={MEMBERS}
      getRowId={(member) => member.id}
      empty={null}
    />
  ),
};
