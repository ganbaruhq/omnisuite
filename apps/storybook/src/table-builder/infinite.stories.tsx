import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";

import { Button } from "@omnisuite/ui/components/button";
import { Text } from "@omnisuite/ui/components/text";
import { defineTable, type PageBy, type PageInput } from "@omnisuite/table-builder/core";
import {
  DataTable,
  FilterChipBar,
  InfiniteFooter,
  LoadEarlier,
  TableBuilderProvider,
  useTableState,
  type DataTableColumn,
} from "@omnisuite/table-builder/react";

import { AddressBar, useFakeUrl } from "./fake-url";
import { cursorApi, pageApi, type Ticket } from "./infinite-source";

interface Args {
  /** How long the fake API takes to answer, in ms. */
  readonly latency: number;
}

const meta = {
  title: "Table Builder/Infinite Scroll",
  parameters: { layout: "padded" },
  args: { latency: 600 },
  argTypes: { latency: { control: { type: "range", min: 0, max: 3000, step: 100 } } },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

const COLUMNS: readonly DataTableColumn<Ticket>[] = [
  { id: "number", label: "#", hideable: false },
  { id: "title", label: "Title", hideable: false },
  { id: "team", label: "Team", minScreen: "md" },
];

const config = (pageBy: PageBy) =>
  defineTable({
    tableId: `storybook-infinite-${pageBy}`,
    columns: COLUMNS,
    pageBy,
    filters: [{ kind: "text", name: "title", label: "Title" }],
  });
const TABLES = { page: config("page"), cursor: config("cursor") };

const pageLabel = (page: PageInput) =>
  page.kind === "page" ? `page ${page.page}` : `cursor ${page.cursor ?? "(first)"}`;

/**
 * A page wiring an infinite table to a fake API. The table scrolls in its own box; the sentinel
 * loads the next batch as the end comes into view.
 */
function Tickets({
  pageBy,
  latency,
  initialUrl = "",
}: Args & { readonly pageBy: PageBy; readonly initialUrl?: string }) {
  const url = useFakeUrl(initialUrl);
  const [failing, setFailing] = React.useState(false);
  const failingRef = React.useRef(failing);
  failingRef.current = failing;
  const [requests, setRequests] = React.useState<readonly string[]>([]);
  const load = React.useMemo(() => {
    const api = {
      latency,
      failing: () => failingRef.current,
      onRequest: (page: PageInput) => setRequests((all) => [...all, pageLabel(page)]),
    };
    return pageBy === "page" ? pageApi(api) : cursorApi(api);
  }, [latency, pageBy]);
  const table = useTableState(TABLES[pageBy], url, { load });
  const infinite = table.paging.infinite;
  if (infinite === undefined) return null;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <div className="h-[480px] overflow-auto rounded-lg border p-3">
        <DataTable
          aria-label="Tickets"
          columns={COLUMNS}
          rows={infinite.rows}
          getRowId={(ticket) => ticket.id}
          loading={infinite.loading !== undefined}
          empty={
            infinite.failed === "first" ? (
              <div className="flex flex-col items-center gap-2 py-6">
                <Text variant="error">The tickets didn't load.</Text>
                <Button variant="outline" onClick={infinite.retry}>
                  Try again
                </Button>
              </div>
            ) : (
              <Text variant="secondary" className="py-6 text-center">
                No tickets match these filters.
              </Text>
            )
          }
          toolbar={
            <>
              <FilterChipBar filters={table.filters} aria-label="Filter tickets" />
              <LoadEarlier infinite={infinite} />
            </>
          }
          footer={<InfiniteFooter infinite={infinite} />}
        />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={failing}
          onChange={(event) => setFailing(event.target.checked)}
        />
        The API fails every load
      </label>
      <AddressBar url={url} />
      <Text variant="secondary" size="sm">
        Requests: <output aria-label="Requests">{requests.join(", ")}</output>
      </Text>
    </div>
  );
}

/** A page/size API (134 rows, batches of 20), opened at page 1. */
export const PageSize: Story = {
  render: (args) => <Tickets {...args} pageBy="page" />,
};

/**
 * Opened from a link at page 4: rows 61–80, with "Load earlier rows" above them. Each earlier
 * batch moves the URL's page back, replacing the history entry.
 */
export const PageSizeFromLink: Story = {
  render: (args) => <Tickets {...args} pageBy="page" initialUrl="?tab=open&page=4" />,
};

/** A cursor API: no total, and "End of list" once there is no `next` cursor. */
export const Cursor: Story = {
  render: (args) => <Tickets {...args} pageBy="cursor" />,
};

/** Opened from a link at a mid-list cursor: "Load earlier rows" follows the API's `previous`. */
export const CursorFromLink: Story = {
  render: (args) => <Tickets {...args} pageBy="cursor" initialUrl="?tab=open&cursor=o60" />,
};

const VIETNAMESE = {
  "table-builder.infinite.loadMore": "Tải thêm",
  "table-builder.infinite.loadEarlier": "Tải các dòng trước",
  "table-builder.infinite.loading": "Đang tải…",
  "table-builder.infinite.shown": "Đã hiện {count} / {total}",
  "table-builder.infinite.shownNoTotal": "Đã hiện {count}",
  "table-builder.infinite.end": "Hết danh sách",
  "table-builder.infinite.failed": "Không tải được danh sách.",
};

/** The kit's text from a page's messages object, in the copy ERP-337 settled on. */
export const Vietnamese: Story = {
  render: (args) => (
    <TableBuilderProvider messages={VIETNAMESE}>
      <Tickets {...args} pageBy="page" initialUrl="?page=2" />
    </TableBuilderProvider>
  ),
};
