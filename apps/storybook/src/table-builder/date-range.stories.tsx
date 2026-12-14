import type { Meta, StoryObj } from "@storybook/react-vite";

import { defineTable, resolveDateRange } from "@omnisuite/table-builder/core";
import { FilterChipBar, useTableState } from "@omnisuite/table-builder/react";

import { AddressBar, useFakeUrl } from "./fake-url";

const meta = {
  title: "Table Builder/Date Range",
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const activity = defineTable({
  columns: [],
  filters: [
    {
      kind: "dateRange",
      name: "time",
      label: "Time",
      presets: [
        { id: "24h", label: "Last 24 hours", hours: 24 },
        { id: "7d", label: "Last 7 days", hours: 168 },
        { id: "30d", label: "Last 30 days", hours: 720 },
        { id: "90d", label: "Last 90 days", hours: 2160 },
      ],
      default: "30d",
      max: "today",
    },
    { kind: "text", name: "topic", label: "Topic", operator: "eq" },
  ],
});
const [time] = activity.filters;
const timeZone = new Intl.DateTimeFormat().resolvedOptions().timeZone;

/**
 * A page wiring the bar to its URL. Under it, what an adapter would send: the days become
 * instants in the viewer's time zone only when the request is built.
 */
function ActivityFilters({ initialUrl = "" }: { readonly initialUrl?: string }) {
  const url = useFakeUrl(initialUrl, activity);
  const table = useTableState(activity, url);
  const { filters, now } = table.request;
  return (
    <div className="flex flex-col gap-4">
      <FilterChipBar filters={table.filters} aria-label="Filter activity" />
      <AddressBar url={url} />
      <pre
        aria-label="Request"
        className="content-scrollbar overflow-auto rounded-lg border bg-muted/45 p-4 text-xs text-muted-foreground"
      >
        {JSON.stringify(
          {
            time: filters.time,
            timeZone,
            resolved: resolveDateRange(filters.time, time, now, timeZone),
          },
          null,
          2,
        )}
      </pre>
    </div>
  );
}

/** Presets 24h/7d/30d/90d, the last 30 days by default, and no days after today. */
export const Default: Story = {
  render: () => <ActivityFilters />,
};

/** Opened from a link holding a custom range of days. */
export const FromLink: Story = {
  render: () => (
    <ActivityFilters
      initialUrl={`?filters=${encodeURIComponent('{"time":{"from":"2026-11-02","to":"2026-11-08"}}')}`}
    />
  ),
};
