import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";

import { Empty, EmptyHeader, EmptyTitle } from "@omnisuite/ui/components/empty";
import { defineTable, formatMessage, type Translator } from "@omnisuite/table-builder/core";
import {
  DataTable,
  Pager,
  TableBuilderProvider,
  useTableState,
  type DataTableColumn,
} from "@omnisuite/table-builder/react";

import { AddressBar, useFakeUrl } from "./fake-url";
import type { Member } from "./fixtures";
import { fetchMembers, makeMembers } from "./pager-fixtures";

const meta = {
  title: "Table Builder/Pager",
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const COLUMNS: readonly DataTableColumn<Member>[] = [
  { id: "name", label: "Name" },
  { id: "email", label: "Email", minScreen: "md" },
  { id: "role", label: "Role", minScreen: "md" },
  { id: "status", label: "Status" },
];

const byPage = defineTable({ columns: COLUMNS, paging: "pages" });
const byCursor = defineTable({ columns: COLUMNS, paging: "pages", pageBy: "cursor" });

interface MembersPagerProps {
  /** How the API pages. */
  readonly pageBy: "page" | "cursor";
  /** How many members the API holds. */
  readonly total: number;
  /** How long a page takes to load, in ms. */
  readonly latency?: number;
  /** Holds the table in its loading state, with the first page's rows shown. */
  readonly stuckLoading?: boolean;
  readonly initialUrl?: string;
}

/** A page wiring the pager to its URL and a fake API. */
function MembersPager({
  pageBy,
  total,
  latency = 300,
  stuckLoading = false,
  initialUrl = "",
}: MembersPagerProps) {
  const url = useFakeUrl(initialUrl);
  const table = useTableState(pageBy === "page" ? byPage : byCursor, url);
  const members = React.useMemo(() => makeMembers(total), [total]);
  const page = table.request.page;
  const pageKey = JSON.stringify(page);
  const [loaded, setLoaded] = React.useState(() => ({
    key: pageKey,
    ...fetchMembers(members, page),
  }));
  const loading = stuckLoading || loaded.key !== pageKey;

  React.useEffect(() => {
    if (stuckLoading) return;
    const timer = setTimeout(
      () =>
        setLoaded((current) =>
          current.key === pageKey
            ? current
            : { key: pageKey, ...fetchMembers(members, JSON.parse(pageKey)) },
        ),
      latency,
    );
    return () => clearTimeout(timer);
  }, [latency, members, pageKey, stuckLoading]);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <DataTable
        aria-label="Members"
        columns={COLUMNS}
        rows={loaded.rows}
        getRowId={(member) => member.id}
        loading={loading}
        empty={
          <Empty>
            <EmptyHeader>
              <EmptyTitle>No members yet</EmptyTitle>
            </EmptyHeader>
          </Empty>
        }
        footer={
          table.paging.pages && (
            <Pager {...table.paging.pages.pagerProps(loaded.result)} loading={loading} />
          )
        }
      />
      <AddressBar url={url} />
    </div>
  );
}

/** Many pages: moving between pages pushes history; a size change replaces it and goes to page 1. */
export const Pages: Story = {
  render: () => <MembersPager pageBy="page" total={134} initialUrl="?tab=people" />,
};

/** Everything fits on one page: every move is disabled. */
export const PagesOnePage: Story = {
  render: () => <MembersPager pageBy="page" total={7} />,
};

/** No rows: the bar still shows `0 rows` and `Page 1/1`, with the buttons disabled. */
export const PagesEmpty: Story = {
  render: () => <MembersPager pageBy="page" total={0} />,
};

/** A page loading: the rows stay, the summary spins and every control is disabled. */
export const PagesLoading: Story = {
  render: () => <MembersPager pageBy="page" total={134} stuckLoading />,
};

/** Opened from a link with an undeclared size: it is dropped, and page 3 opens at 20 rows. */
export const PagesFromLink: Story = {
  render: () => <MembersPager pageBy="page" total={134} initialUrl="?page=3&size=30" />,
};

/** A cursor API has no count: the bar shows the rows and moves only back and forward. */
export const Cursor: Story = {
  render: () => <MembersPager pageBy="cursor" total={134} />,
};

export const CursorOnePage: Story = {
  render: () => <MembersPager pageBy="cursor" total={7} />,
};

export const CursorEmpty: Story = {
  render: () => <MembersPager pageBy="cursor" total={0} />,
};

export const CursorLoading: Story = {
  render: () => <MembersPager pageBy="cursor" total={134} stuckLoading />,
};

const VIETNAMESE: Readonly<Record<string, string>> = {
  "table-builder.pager.label": "Phân trang",
  "table-builder.pager.range": "{from}–{to} trên {total}",
  "table-builder.pager.rows": "{count} dòng",
  "table-builder.pager.size": "Số dòng",
  "table-builder.pager.page": "Trang {page}/{pages}",
  "table-builder.pager.first": "Trang đầu",
  "table-builder.pager.previous": "Trang trước",
  "table-builder.pager.next": "Trang sau",
  "table-builder.pager.last": "Trang cuối",
  "table-builder.pager.loading": "Đang tải…",
};

/** A page's translator: Vietnamese text, and numbers in the translator's locale. */
const vietnamese: Translator = {
  locale: "vi",
  t: (key, params) => {
    const template = VIETNAMESE[key];
    return template === undefined ? undefined : formatMessage(template, params);
  },
};

export const Vietnamese: Story = {
  render: () => (
    <TableBuilderProvider translator={vietnamese}>
      <MembersPager pageBy="page" total={2400} initialUrl="?page=2" />
    </TableBuilderProvider>
  ),
};
