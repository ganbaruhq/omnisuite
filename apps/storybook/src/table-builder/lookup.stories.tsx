import * as React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "@omnisuite/ui/components/button";
import { defineTable, type FilterSources, type LookupLabel } from "@omnisuite/table-builder/core";
import { FilterChipBar, useTableState } from "@omnisuite/table-builder/react";

import { isUserId, useDirectorySearch, useProfileLabels, useWorkflows } from "./directory";
import { AddressBar, useFakeUrl } from "./fake-url";

const meta = {
  title: "Table Builder/Lookup Filters",
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const notifications = defineTable({
  columns: [],
  filters: [
    {
      kind: "lookup",
      name: "recipient",
      label: "Recipient",
      placeholder: "Name, email or user id",
    },
    // No `options`: the page loads the list and passes it through `sources`.
    { kind: "options", name: "workflow", label: "Workflow", max: 20 },
  ],
});

/** How long the fake APIs take, in milliseconds. */
const SEARCH_MS = 300;
const LOAD_MS = 500;

const FAILED: LookupLabel = { status: "failed" };

interface NotificationFiltersProps {
  readonly initialUrl?: string;
  /** Whether the page's own label lookup and workflow list work. */
  readonly sources?: "ok" | "failed";
}

/**
 * A page wiring a lookup over a fake directory, with a pasted-id row, and a workflow list it
 * loads. The searches the directory ran are listed under the bar.
 */
function NotificationFilters({ initialUrl = "", sources = "ok" }: NotificationFiltersProps) {
  const url = useFakeUrl(initialUrl, notifications);
  const table = useTableState(notifications, url);
  const [mounted, setMounted] = React.useState(true);
  const [searches, setSearches] = React.useState<readonly string[]>([]);
  const profileLabel = useProfileLabels(table.state.filters.recipient, LOAD_MS);
  const workflows = useWorkflows(sources, LOAD_MS);
  const onSearch = React.useCallback(
    (query: string) => setSearches((current) => [...current, query]),
    [],
  );
  const filterSources: FilterSources<typeof notifications> = {
    recipient: {
      useSearch: (typed) => useDirectorySearch(typed, SEARCH_MS, onSearch),
      selectedLabel: sources === "ok" ? profileLabel : () => FAILED,
      typedValue: (text) => (isUserId(text) ? text : undefined),
    },
    workflow: workflows,
  };
  return (
    <div className="flex flex-col items-start gap-4">
      {mounted ? (
        <FilterChipBar
          filters={table.filters}
          sources={filterSources}
          aria-label="Filter notifications"
        />
      ) : null}
      <Button variant="outline" onClick={() => setMounted((current) => !current)}>
        {mounted ? "Unmount the table" : "Mount the table"}
      </Button>
      <AddressBar url={url} />
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <dt>Searches</dt>
        <dd>
          <output aria-label="Searches">{searches.join(", ") || "(none)"}</output>
        </dd>
      </dl>
    </div>
  );
}

/** Search the directory (try "ada", "an" or "fail"), or paste an id such as `u-1007`. */
export const Default: Story = {
  render: () => <NotificationFilters />,
};

/**
 * Opened from a link: the recipient's chip shows "Loading…" until the page's label arrives, and
 * the workflows show raw until the list loads. `wf-legacy` is not in the list, so it stays raw.
 */
export const FromLink: Story = {
  render: () => (
    <NotificationFilters
      initialUrl={`?filters=${encodeURIComponent('{"recipient":"u-1002","workflow":["wf-2","wf-legacy"]}')}`}
    />
  ),
};

/**
 * The page's labels and the workflow list both fail. A picked recipient shows the label the
 * table remembers until it unmounts; a linked one shows its bare id with a tooltip.
 */
export const FailingSources: Story = {
  render: () => (
    <NotificationFilters
      sources="failed"
      initialUrl={`?filters=${encodeURIComponent('{"recipient":"u-1003-with-a-long-suffix"}')}`}
    />
  ),
};
