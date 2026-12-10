import type { Meta, StoryObj } from "@storybook/react-vite";
import { IconDots, IconUsers } from "@tabler/icons-react";
import * as React from "react";

import { Badge } from "@omnisuite/ui/components/badge";
import { Button } from "@omnisuite/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@omnisuite/ui/components/dropdown-menu";
import {
  Empty as EmptyState,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@omnisuite/ui/components/empty";
import { Text } from "@omnisuite/ui/components/text";
import { DataTable, type DataTableColumn } from "@omnisuite/table-builder/react";

import { MEMBERS, type Member, type MemberStatus } from "./fixtures";

const meta = {
  title: "Table Builder/Data Table",
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const STATUS: Record<MemberStatus, { label: string; color: "success" | "gray" | "error" }> = {
  active: { label: "Active", color: "success" },
  invited: { label: "Invited", color: "gray" },
  suspended: { label: "Suspended", color: "error" },
};

const joined = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });

function memberColumns(act: (action: string) => void): readonly DataTableColumn<Member>[] {
  return [
    {
      id: "name",
      label: "Name",
      hideable: false,
      // The email column hides below `md`, so the name cell carries it there.
      cell: (member) => (
        <div className="flex flex-col">
          <Text as="span">{member.name}</Text>
          <Text as="span" variant="secondary" size="xs" className="md:hidden">
            {member.email}
          </Text>
        </div>
      ),
    },
    { id: "email", label: "Email", minScreen: "md" },
    { id: "role", label: "Role", minScreen: "md" },
    {
      id: "status",
      label: "Status",
      cell: (member) => (
        <Badge color={STATUS[member.status].color}>{STATUS[member.status].label}</Badge>
      ),
    },
    { id: "seats", label: "Seats", minScreen: "md" },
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
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="ghost" size="icon-sm" aria-label="Actions" />}
          >
            <IconDots />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => act(`Emailed ${member.name}`)}>Email</DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={() => act(`Removed ${member.name}`)}>
              Remove
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];
}

function MembersTable({
  rows = MEMBERS,
  loading = false,
  empty = null,
}: {
  rows?: readonly Member[];
  loading?: boolean;
  empty?: React.ReactNode;
}) {
  const [action, setAction] = React.useState("None");
  const columns = React.useMemo(() => memberColumns(setAction), []);
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <DataTable
        aria-label="Members"
        columns={columns}
        rows={rows}
        getRowId={(member) => member.id}
        onRowClick={(member) => setAction(`Opened ${member.name}`)}
        loading={loading}
        empty={empty}
      />
      <Text variant="secondary" size="sm">
        Last action:{" "}
        <output role="status" aria-label="Last action">
          {action}
        </output>
      </Text>
    </div>
  );
}

/** Text, badge, number and date cells, an actions column, row click, and `md`/`lg` columns. */
export const Default: Story = {
  render: () => <MembersTable />,
};

/** Skeleton rows until the first rows arrive. */
export const Loading: Story = {
  render: () => <MembersTable rows={[]} loading />,
};

/** The page supplies the empty content: here, a table with no data yet. */
export const Empty: Story = {
  render: () => (
    <MembersTable
      rows={[]}
      empty={
        <EmptyState>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <IconUsers />
            </EmptyMedia>
            <EmptyTitle>No members yet</EmptyTitle>
            <EmptyDescription>Invite someone to see them here.</EmptyDescription>
          </EmptyHeader>
        </EmptyState>
      }
    />
  ),
};

/** Here, filters that match nothing, with a way out. */
export const NoMatches: Story = {
  render: () => (
    <MembersTable
      rows={[]}
      empty={
        <EmptyState>
          <EmptyHeader>
            <EmptyTitle>No members match your filters</EmptyTitle>
            <EmptyDescription>Try other values, or clear the filters.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline">Clear filters</Button>
          </EmptyContent>
        </EmptyState>
      }
    />
  ),
};
