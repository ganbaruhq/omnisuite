import type { Meta, StoryObj } from "@storybook/react-vite";

import { Badge } from "@omnisuite/ui/components/badge";
import { Button } from "@omnisuite/ui/components/button";
import { Text } from "@omnisuite/ui/components/text";
import {
  ColumnsMenu,
  DataTable,
  useColumnVisibility,
  useColumnOrder,
  type DataTableColumn,
} from "@omnisuite/table-builder/react";

import { MEMBERS, type Member } from "./fixtures";

const meta = {
  title: "Table Builder/Columns",
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const joined = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });

const COLUMNS: readonly DataTableColumn<Member>[] = [
  { id: "name", label: "Name", hideable: false },
  { id: "email", label: "Email", minScreen: "md" },
  { id: "role", label: "Role", minScreen: "md" },
  {
    id: "status",
    label: "Status",
    cell: (member) => (
      <Badge color={member.status === "active" ? "success" : "gray"}>{member.status}</Badge>
    ),
  },
  { id: "seats", label: "Seats", minScreen: "md", defaultHidden: true },
  {
    id: "joined",
    label: "Joined",
    minScreen: "lg",
    cell: (member) => joined.format(new Date(member.joined)),
  },
  {
    id: "actions",
    label: "Actions",
    hideable: false,
    cell: (member) => (
      <Button variant="ghost" size="sm">
        Open {member.name.split(" ")[0]}
      </Button>
    ),
  },
];

function MembersTable({ columnsStorage }: { columnsStorage?: false }) {
  const visibility = useColumnVisibility({
    columns: COLUMNS,
    tableId: "storybook-members",
    columnsStorage,
  });
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <DataTable
        aria-label="Members"
        columns={COLUMNS}
        rows={MEMBERS}
        getRowId={(member) => member.id}
        columnVisibility={visibility.columnVisibility}
        empty={null}
        toolbar={
          <div className="flex justify-end">
            <ColumnsMenu columns={COLUMNS} {...visibility} />
          </div>
        }
      />
      <Text variant="secondary" size="sm">
        {columnsStorage === false
          ? "Column choices last until the story reloads."
          : "Column choices are saved under table-builder:storybook-members:columns; reload the story to see them kept."}
      </Text>
    </div>
  );
}

/**
 * Hide and show columns from the "Columns" menu, then reload: the choices are kept. Seats starts
 * hidden; Name and Actions can't be hidden. Narrow screens still hide `md` and `lg` columns.
 */
export const Default: Story = {
  render: () => <MembersTable />,
};

/** A table that turns storage off: the choices are forgotten on reload. */
export const Unsaved: Story = {
  render: () => <MembersTable columnsStorage={false} />,
};

function OrderedMembers() {
  const options = { columns: COLUMNS, tableId: "storybook-ordered-members" };
  const visibility = useColumnVisibility(options);
  const order = useColumnOrder({ ...options, defaultPins: ["name"] });
  return (
    <div className="mx-auto max-w-md">
      <DataTable
        aria-label="Members"
        columns={order.columns}
        pinnedIds={order.pinnedIds}
        columnBorders={order.columnBorders}
        rows={MEMBERS}
        getRowId={(member) => member.id}
        columnVisibility={visibility.columnVisibility}
        empty={null}
        toolbar={<ColumnsMenu {...order.menu} {...visibility} />}
      />
    </div>
  );
}

/** Drag the handles or press Up and Down. Pin a column, then scroll horizontally. */
export const Ordered: Story = { render: () => <OrderedMembers /> };
