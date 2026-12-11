import { useTable, type DisplayColumnDef, type RowData } from "@tanstack/react-table";
import * as React from "react";
import { Table, TableHeader, TableRow } from "@omnisuite/ui/components/table";
import type { ColumnDef } from "../../core/columns.ts";
import type { SortSlice } from "../state/sort-slice.ts";
import { Body, SkeletonBody } from "./body.tsx";
import { features } from "./features.ts";
import { HeaderCell } from "./header-cell.tsx";
import { useScreen } from "./use-screen.ts";
import { visibleColumns } from "./visibility.ts";

/** A column declaration whose cell renders React content. */
export type DataTableColumn<Row> = ColumnDef<Row, React.ReactNode>;

export interface DataTableProps<Row extends RowData> {
  /** The columns, in order. An actions menu is an ordinary last column. */
  readonly columns: readonly DataTableColumn<Row>[];
  /** The rows to show, already filtered, sorted and paged by the server. */
  readonly rows: readonly Row[];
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
  onRowClick,
  loading = false,
  skeletonRows = 5,
  empty,
  toolbar,
  footer,
  columnVisibility,
  sort,
  ...labels
}: DataTableProps<Row>) {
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

  const waiting = loading && rows.length === 0;
  return (
    <div data-slot="data-table" className="flex w-full min-w-0 flex-col gap-3">
      {toolbar}
      <Table aria-busy={loading || undefined} {...labels}>
        <TableHeader>
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id}>
              {group.headers.map((header) => (
                <HeaderCell
                  key={header.id}
                  table={table}
                  header={header}
                  sortable={sortable.has(header.column.id)}
                  sort={sort}
                />
              ))}
            </TableRow>
          ))}
        </TableHeader>
        {waiting ? (
          <SkeletonBody columns={table.getVisibleLeafColumns().length} rows={skeletonRows} />
        ) : (
          <Body table={table} onRowClick={onRowClick} />
        )}
      </Table>
      {!loading && rows.length === 0 && empty}
      {footer}
    </div>
  );
}
