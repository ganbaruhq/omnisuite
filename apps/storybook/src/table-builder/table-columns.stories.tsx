import type { Meta, StoryObj } from "@storybook/react-vite";

import { Text } from "@omnisuite/ui/components/text";
import {
  ColumnsMenu,
  DataTable,
  useColumnVisibility,
  useTableColumns,
  type DataTableColumn,
} from "@omnisuite/table-builder/react";

import { MEMBERS, type Member } from "./fixtures";

const meta = {
  title: "Table Builder/Table columns",
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const COLUMNS: readonly DataTableColumn<Member>[] = [
  { id: "name", label: "Name", hideable: false },
  { id: "email", label: "Email" },
  { id: "role", label: "Role" },
  { id: "status", label: "Status" },
];

const common = {
  "aria-label": "Members",
  rows: MEMBERS,
  getRowId: (member: Member) => member.id,
  empty: null,
};
const toolbar = <Text variant="secondary">Toolbar</Text>;

/** A `tableId` is enough: the button has its own row, and the choices are saved under the id. */
export const Default: Story = {
  render: () => (
    <DataTable {...common} tableId="storybook-table-columns" columns={COLUMNS} toolbar={toolbar} />
  ),
};

function MovedTable() {
  const layout = useTableColumns({
    tableId: "storybook-table-columns",
    columns: COLUMNS,
    defaultPins: ["name"],
  });
  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center justify-between">
        <Text as="h1" variant="heading" size="lg">
          Members
        </Text>
        <ColumnsMenu layout={layout} />
      </header>
      <DataTable {...common} layout={layout} toolbar={toolbar} />
    </div>
  );
}

/** With `useTableColumns` the page places the button anywhere, here beside its title. */
export const Moved: Story = { render: () => <MovedTable /> };

/** `layout={false}` leaves the button out. A table without a `tableId` has none either. */
export const Hidden: Story = {
  render: () => (
    <DataTable {...common} tableId="storybook-table-columns" columns={COLUMNS} layout={false} />
  ),
};

/** Without a `tableId` nothing names the saved choices, so there is no button. */
export const WithoutId: Story = {
  render: () => <DataTable {...common} columns={COLUMNS} toolbar={toolbar} />,
};

function SeparateHooks() {
  const options = { tableId: "storybook-table-columns", columns: COLUMNS };
  const visibility = useColumnVisibility(options);
  return (
    <DataTable
      {...common}
      {...options}
      columnVisibility={visibility.columnVisibility}
      toolbar={<ColumnsMenu columns={COLUMNS} {...visibility} />}
    />
  );
}

/** A page that already manages its columns keeps its one button, even with a `tableId`. */
export const OlderUsage: Story = { render: () => <SeparateHooks /> };
