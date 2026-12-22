import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";

import { Text } from "@omnisuite/ui/components/text";
import {
  defineTable,
  matchers,
  type FilterAdapter,
  type TableRequest,
} from "@omnisuite/table-builder/core";
import {
  DataTable,
  FilterChipBar,
  useTableState,
  type ChipBarFilters,
  type DataTableColumn,
  type InfiniteSlice,
} from "@omnisuite/table-builder/react";

import { AddressBar, useFakeUrl } from "./fake-url";
import { MEMBERS, type Member } from "./fixtures";

const meta = {
  title: "Table Builder/Browser Filter",
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const columns: readonly DataTableColumn<Member>[] = [
  { id: "name", label: "Name", hideable: false },
  { id: "email", label: "Email" },
  { id: "role", label: "Role" },
  { id: "status", label: "Status" },
];

const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "invited", label: "Invited" },
  { value: "suspended", label: "Suspended" },
] as const;

const members = defineTable({
  columns,
  filters: [
    { kind: "text", name: "name", label: "Name" },
    { kind: "options", name: "status", label: "Status", options: STATUS_OPTIONS },
    { kind: "text", name: "email", label: "Email", operator: "eq" },
  ],
});

/** Every field is matched in the browser, against rows loaded once. */
const browserAdapter: FilterAdapter<typeof members, Member> = {
  match: (member, filters) =>
    matchers.like(member.name, filters.name) &&
    matchers.in(member.status, filters.status) &&
    matchers.eq(member.email, filters.email),
};

const mixed = defineTable({
  columns,
  filters: [
    { kind: "options", name: "status", label: "Status", options: STATUS_OPTIONS },
    { kind: "text", name: "name", label: "Name" },
  ],
});

/** What the fake API takes. */
interface MemberListParams {
  readonly status_in?: readonly string[] | undefined;
}

const memberListParams = ({ filters }: TableRequest<typeof mixed>): MemberListParams => ({
  status_in: filters.status,
});

/** `status` goes to the server; `name` is matched in the browser. */
const mixedAdapter: FilterAdapter<typeof mixed, Member, MemberListParams> = {
  request: memberListParams,
  match: (member, filters) => matchers.like(member.name, filters.name),
};

/** The fake API: filters by status, as a server would. */
const listMembers = ({ status_in }: MemberListParams): readonly Member[] =>
  status_in === undefined ? MEMBERS : MEMBERS.filter((member) => status_in.includes(member.status));

const empty = <Text variant="secondary">No members match these filters.</Text>;

/** Loads every member at once, as a small list's API would. */
const loadAll = async () => ({ rows: MEMBERS, total: MEMBERS.length });

/** The fake API behind the mixed table: the server field goes in its params. */
const loadMixed = async (request: TableRequest<typeof mixed>) => {
  const rows = listMembers(memberListParams(request));
  return { rows, total: rows.length };
};

/** An infinite table: `paging.infinite.rows` are the loaded rows the adapter's `match` keeps. */
function MembersTable({
  filters,
  infinite,
}: {
  readonly filters: ChipBarFilters;
  readonly infinite: InfiniteSlice<Member> | undefined;
}) {
  return (
    <DataTable
      aria-label="Members"
      columns={columns}
      rows={infinite?.rows ?? []}
      loading={infinite?.loading !== undefined}
      empty={empty}
      toolbar={<FilterChipBar filters={filters} aria-label="Filter members" />}
    />
  );
}

function BrowserMembers() {
  const url = useFakeUrl("", members);
  const table = useTableState(members, url, { adapter: browserAdapter, load: loadAll });
  return (
    <div className="flex flex-col gap-4">
      <MembersTable filters={table.filters} infinite={table.paging.infinite} />
      <AddressBar url={url} />
    </div>
  );
}

function MixedMembers() {
  const url = useFakeUrl("", mixed);
  const table = useTableState(mixed, url, { adapter: mixedAdapter, load: loadMixed });
  const params = React.useMemo(() => memberListParams(table.request), [table.request]);
  return (
    <div className="flex flex-col gap-4">
      <MembersTable filters={table.filters} infinite={table.paging.infinite} />
      <AddressBar url={url} />
      <pre
        aria-label="Request"
        className="content-scrollbar overflow-auto rounded-lg border bg-muted/45 p-4 text-xs text-muted-foreground"
      >
        {JSON.stringify(params, null, 2)}
      </pre>
    </div>
  );
}

/** Every field is filtered in the browser: the state hook applies `match` to the loaded rows. */
export const Browser: Story = { render: () => <BrowserMembers /> };

/** Status is sent to the API (see the request); the hook matches the name in the loaded rows. */
export const Mixed: Story = { render: () => <MixedMembers /> };
