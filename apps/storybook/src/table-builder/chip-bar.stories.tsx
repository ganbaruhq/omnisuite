import type { Meta, StoryObj } from "@storybook/react-vite";

import { defineTable } from "@omnisuite/table-builder/core";
import { FilterChipBar, TableBuilderProvider, useTableState } from "@omnisuite/table-builder/react";

import { AddressBar, useFakeUrl } from "./fake-url";

const meta = {
  title: "Table Builder/Filter Chip Bar",
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const members = defineTable({
  columns: [],
  views: { admins: { filters: { role: ["admin"] } } },
  filters: [
    { kind: "text", name: "name", label: "Name" },
    {
      kind: "options",
      name: "status",
      label: "Status",
      default: ["active", "invited"],
      options: [
        { value: "active", label: "Active" },
        { value: "invited", label: "Invited" },
        { value: "suspended", label: "Suspended" },
      ],
    },
    {
      kind: "options",
      name: "role",
      label: "Role",
      max: 3,
      options: [
        { value: "owner", label: "Owner" },
        { value: "admin", label: "Admin" },
        { value: "engineer", label: "Engineer" },
        { value: "designer", label: "Designer" },
        { value: "analyst", label: "Analyst" },
        { value: "support", label: "Support" },
        { value: "sales", label: "Sales" },
        { value: "finance", label: "Finance" },
        { value: "legal", label: "Legal" },
      ],
    },
    { kind: "text", name: "email", label: "Email", operator: "eq", placeholder: "Exact address" },
  ],
});

/** A page wiring the bar to its URL: what the adapter gets is shown under it. */
function MembersFilters({ initialUrl = "" }: { readonly initialUrl?: string }) {
  const url = useFakeUrl(initialUrl, members);
  const table = useTableState(members, url);
  return (
    <div className="flex flex-col gap-4">
      <FilterChipBar filters={table.filters} aria-label="Filter members" />
      <AddressBar url={url} />
      <pre
        aria-label="Request"
        className="content-scrollbar overflow-auto rounded-lg border bg-muted/45 p-4 text-xs text-muted-foreground"
      >
        {JSON.stringify({ filters: table.request.filters, page: table.request.page }, null, 2)}
      </pre>
    </div>
  );
}

export const Default: Story = {
  render: () => <MembersFilters initialUrl="?tab=people&page=3" />,
};

/** Opened from a link: the URL's filters show as chips, and junk in it is dropped. */
export const FromLink: Story = {
  render: () => (
    <MembersFilters
      initialUrl={`?filters=${encodeURIComponent('{"name":"ada","role":["admin","nope"],"x":1}')}`}
    />
  ),
};

const VIETNAMESE = {
  "table-builder.filter.bar": "Bộ lọc",
  "table-builder.filter.add": "Lọc",
  "table-builder.filter.addMenu": "Thêm bộ lọc",
  "table-builder.filter.searchFields": "Lọc theo…",
  "table-builder.filter.fieldList": "Trường lọc",
  "table-builder.filter.noFields": "Không có trường nào khớp.",
  "table-builder.filter.edit": "{label}: {value}",
  "table-builder.filter.remove": "Bỏ lọc {label}",
  "table-builder.filter.clear": "Bỏ lọc",
  "table-builder.filter.reset": "Đặt lại",
  "table-builder.filter.more": "{first} +{count}",
  "table-builder.text.apply": "Áp dụng “{text}”",
  "table-builder.text.hint": "Nhập giá trị rồi nhấn Enter",
  "table-builder.options.search": "Tìm {label}",
  "table-builder.options.noResults": "Không có kết quả.",
};

/** The kit's text from a page's messages object. A translator would come first. */
export const Vietnamese: Story = {
  render: () => (
    <TableBuilderProvider messages={VIETNAMESE}>
      <MembersFilters />
    </TableBuilderProvider>
  ),
};

export const SavedView: Story = {
  render: () => <MembersFilters initialUrl="?view=admins" />,
};
