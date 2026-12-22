import { useTable, type DisplayColumnDef, type RowData } from "@tanstack/react-table";
import * as React from "react";
import { Table, TableHeader, TableRow } from "@omnisuite/ui/components/table";
import type { ColumnDef } from "../../core/columns.ts";
import type { SortSlice } from "../state/sort-slice.ts";
import { Body, SkeletonBody } from "./body.tsx";
import { features } from "./features.ts";
import { HeaderCell } from "./header-cell.tsx";
import { usePinnedColumns } from "./use-pinned-columns.ts";
import { useVisibleRow } from "./use-visible-row.ts";
import { useScreen } from "./use-screen.ts";
import { visibleColumns } from "./visibility.ts";

/** A column declaration whose cell renders React content. */
export type DataTableColumn<Row> = ColumnDef<Row, React.ReactNode> & {
  readonly headerClassName?: string;
};

/** A contiguous window of rows measured by the caller's virtualizer. */
export interface VirtualWindow {
  readonly total: number;
  readonly start: number;
  readonly offset: number;
  readonly paddingTop: number;
  readonly paddingBottom: number;
  readonly measureRow: (row: HTMLTableRowElement | null) => void;
}

export interface DataTableProps<Row extends RowData> {
  /** The columns, in order. An actions menu is an ordinary last column. */
  readonly columns: readonly DataTableColumn<Row>[];
  /** Leading pinned column ids, as returned by useColumnOrder. */
  readonly pinnedIds?: readonly string[];
  readonly columnBorders?: boolean;
  /** The rows to show, already filtered, sorted and paged by the server. */
  readonly rows: readonly Row[];
  /** Pass infinite.syncVisibleRow to keep the current batch in the URL while scrolling. */
  readonly onFirstVisibleRowChange?: (index: number) => void;
  /** Render only this window. The outer scroller owns both axes and the sticky header. */
  readonly virtualWindow?: VirtualWindow;
  readonly className?: string;
  /** A stable id per row. Defaults to the row's index. */
  readonly getRowId?: (row: Row) => string;
  /**
   * Opens a row. The row becomes focusable and opens on click or on Enter. Clicks on a
   * control inside the row (a link, a button, an actions menu) are left to that control.
   */
  readonly onRowClick?: (row: Row) => void;
  /** Shows skeleton rows while there are no rows yet; rows already shown stay. */
  readonly loading?: boolean;
  /** How many skeleton rows show while loading. Defaults to 5. */
  readonly skeletonRows?: number;
  /**
   * Shown under the header when there are no rows and nothing is loading. The page decides
   * what it says, e.g. "no data yet" or "no rows match your filters" with a way to clear them.
   */
  readonly empty: React.ReactNode;
  /** Above the table, e.g. the filter chip bar and the "Columns" menu. */
  readonly toolbar?: React.ReactNode;
  /** Under the table, e.g. the pager. */
  readonly footer?: React.ReactNode;
  /** The viewer's column choices: `false` hides a column. The screen-width rule still applies. */
  readonly columnVisibility?: Readonly<Record<string, boolean>>;
  /**
   * The sort, from `useTableState`. A `sortable` column's header then sorts the table (on the
   * server) by that column alone. Without it no header sorts.
   */
  readonly sort?: SortSlice;
  readonly "aria-label"?: string;
  readonly "aria-labelledby"?: string;
}

function renderCell<Row>(column: DataTableColumn<Row>, row: Row): React.ReactNode {
  if (column.cell) return column.cell(row);
  const value: unknown = (row as Record<string, unknown>)[column.id];
  return typeof value === "string" || typeof value === "number" ? value : null;
}

/**
 * A table driven by column declarations. TanStack Table runs in manual mode: it never filters,
 * sorts or pages `rows`. A column shows only on screens from its `minScreen` up, and a
 * `sortable` column's header sorts through `sort`.
 */
export function DataTable<Row extends RowData>({
  columns,
  rows,
  getRowId,
  onFirstVisibleRowChange,
  virtualWindow,
  className,
  onRowClick,
  loading = false,
  skeletonRows = 5,
  empty,
  toolbar,
  footer,
  columnVisibility,
  pinnedIds,
  columnBorders,
  sort,
  ...labels
}: DataTableProps<Row>) {
  const root = useVisibleRow(virtualWindow ? undefined : onFirstVisibleRowChange);
  const screen = useScreen();
  const tableColumns = React.useMemo(
    () =>
      columns.map((column): DisplayColumnDef<typeof features, Row> => ({
        id: column.id,
        header: column.label,
        cell: ({ row }) => renderCell(column, row.original),
      })),
    [columns],
  );
  const sortable = React.useMemo(
    () => new Set(columns.filter((column) => column.sortable === true).map((column) => column.id)),
    [columns],
  );
  const visibility = React.useMemo(
    () => visibleColumns(columns, screen, columnVisibility),
    [columns, screen, columnVisibility],
  );
  const table = useTable({
    features,
    columns: tableColumns,
    data: rows,
    ...(getRowId && { getRowId: (row: Row) => getRowId(row) }),
    state: { columnVisibility: visibility },
  });

  const { tableRef, pin } = usePinnedColumns(table.getVisibleLeafColumns(), pinnedIds);
  const waiting = loading && rows.length === 0;
  return (
    <div
      ref={root}
      data-slot="data-table"
      className={`flex w-full min-w-0 flex-col gap-3 ${virtualWindow ? "shrink-0 [&>[data-slot=table-container]]:overflow-visible" : ""}`}
    >
      {toolbar}
      <Table
        ref={tableRef}
        data-column-borders={columnBorders || undefined}
        className={className}
        aria-rowcount={virtualWindow ? virtualWindow.total + 1 : undefined}
        aria-busy={loading || undefined}
        {...labels}
      >
        <TableHeader className={virtualWindow ? "sticky top-0 z-10 bg-muted" : undefined}>
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id} aria-rowindex={virtualWindow ? 1 : undefined}>
              {group.headers.map((header, index) => (
                <HeaderCell
                  pinned={pin(index, true)}
                  key={header.id}
                  table={table}
                  header={header}
                  className={
                    columns.find((column) => column.id === header.column.id)?.headerClassName
                  }
                  sortable={sortable.has(header.column.id)}
                  sort={sort}
                />
              ))}
            </TableRow>
          ))}
        </TableHeader>
        {waiting ? (
          <SkeletonBody
            pin={pin}
            columns={table.getVisibleLeafColumns().length}
            rows={skeletonRows}
          />
        ) : (
          <Body pin={pin} virtualWindow={virtualWindow} table={table} onRowClick={onRowClick} />
        )}
      </Table>
      {!loading && rows.length === 0 && empty}
      {footer}
    </div>
  );
}
