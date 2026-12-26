import { useTable, type DisplayColumnDef, type RowData } from "@tanstack/react-table";
import * as React from "react";
import { Table, TableHeader, TableRow } from "@omnisuite/ui/components/table";
import type { ColumnDef } from "../../core/columns.ts";
import type { ColumnSizing } from "../columns-menu/use-column-sizing.ts";
import { ColumnsMenu } from "../columns-menu/columns-menu.tsx";
import { useTableColumns, type TableColumnsLayout } from "../columns-menu/use-table-columns.ts";
import type { SortSlice } from "../state/sort-slice.ts";
import { Body, SkeletonBody } from "./body.tsx";
import { features } from "./features.ts";
import { HeaderCell } from "./header-cell.tsx";
import { useColumnSizes } from "./use-column-sizes.ts";
import { useMeasuredRows } from "./use-measured-rows.ts";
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
  /**
   * Gives the table a "Columns" button in its own row under `toolbar`, and saves the viewer's
   * column choices in `localStorage` under this id. Ignored when the page manages the columns
   * itself, through `layout`, `columnVisibility`, `pinnedIds`, `columnBorders` or `columnSizing`.
   */
  readonly tableId?: string;
  /** `false` leaves out the "Columns" button and the saved choices of a table with a `tableId`. */
  readonly layout?: false;
  /** Leading pinned column ids, as returned by useColumnOrder. */
  readonly pinnedIds?: readonly string[];
  readonly columnBorders?: boolean;
  /**
   * The viewer's column widths and wrap choices, from `useColumnSizing`. While its
   * `resizing` is on, each `resizable` header has a resize handle. Without it the columns' declared widths and wrapping still apply.
   */
  readonly columnSizing?: ColumnSizing;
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

/** The props `useTableColumns` takes the place of. */
type LayoutKeys =
  | "columns"
  | "columnVisibility"
  | "pinnedIds"
  | "columnBorders"
  | "columnSizing"
  | "tableId"
  | "layout";

/** A table whose columns the page manages with `useTableColumns`. */
export type DataTableLayoutProps<Row extends RowData> = Omit<DataTableProps<Row>, LayoutKeys> & {
  /** The columns and the viewer's choices. The page renders `ColumnsMenu` where it wants it. */
  readonly layout: TableColumnsLayout<DataTableColumn<Row>>;
} & { readonly [Key in Exclude<LayoutKeys, "layout">]?: never };

function renderCell<Row>(column: DataTableColumn<Row>, row: Row): React.ReactNode {
  if (column.cell) return column.cell(row);
  const value: unknown = (row as Record<string, unknown>)[column.id];
  return typeof value === "string" || typeof value === "number" ? value : null;
}

/**
 * A table driven by column declarations. TanStack Table runs in manual mode: it never filters,
 * sorts or pages `rows`. A column shows only on screens from its `minScreen` up, and a
 * `sortable` column's header sorts through `sort`. With a `tableId` it also shows the "Columns"
 * button; with a `layout` the page places that button.
 */
export function DataTable<Row extends RowData>(
  props: DataTableProps<Row> | DataTableLayoutProps<Row>,
) {
  if (props.layout) {
    const { layout, tableId: _, ...rest } = props;
    return <TableView {...rest} {...tableProps(layout)} />;
  }
  const { layout, tableId, ...rest } = props;
  const managed =
    layout === undefined &&
    rest.columnVisibility === undefined &&
    rest.pinnedIds === undefined &&
    rest.columnBorders === undefined &&
    rest.columnSizing === undefined;
  // An id is required: falling back to the page's path would mix up two tables on one page.
  return managed && tableId ? (
    <ManagedTable {...rest} tableId={tableId} />
  ) : (
    <TableView {...rest} />
  );
}

type TableViewProps<Row extends RowData> = Omit<DataTableProps<Row>, "tableId" | "layout">;

function tableProps<Row extends RowData>({
  columns,
  columnVisibility,
  pinnedIds,
  columnBorders,
  columnSizing,
}: TableColumnsLayout<DataTableColumn<Row>>) {
  return { columns, columnVisibility, pinnedIds, columnBorders, columnSizing };
}

/** A table that keeps its own column choices, with the menu to make them. */
function ManagedTable<Row extends RowData>({
  tableId,
  columns,
  ...props
}: TableViewProps<Row> & { readonly tableId: string }) {
  const layout = useTableColumns({ tableId, columns });
  return (
    <TableView
      {...props}
      {...tableProps(layout)}
      menu={
        <div className="flex justify-end">
          <ColumnsMenu layout={layout} />
        </div>
      }
    />
  );
}

function TableView<Row extends RowData>({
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
  menu,
  footer,
  columnVisibility,
  pinnedIds,
  columnBorders,
  columnSizing,
  sort,
  ...labels
}: TableViewProps<Row> & { readonly menu?: React.ReactNode }) {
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

  const visible = table.getVisibleLeafColumns();
  const { tableRef, pin, count } = usePinnedColumns(visible, pinnedIds);
  const { sizes, cells, tableStyle, signature, resize } = useColumnSizes(
    columns,
    visible,
    columnSizing,
    // Pinned columns stay in view together, so on a small screen they share one column's room.
    screen === "sm" ? count : 0,
    root,
  );
  useMeasuredRows(root, virtualWindow?.measureRow, signature);
  const waiting = loading && rows.length === 0;
  return (
    <div
      ref={root}
      data-slot="data-table"
      className={`flex w-full min-w-0 flex-col gap-3 ${virtualWindow ? "shrink-0 [&>[data-slot=table-container]]:overflow-visible" : ""}`}
    >
      {toolbar}
      {menu}
      <Table
        ref={tableRef}
        data-column-borders={columnBorders || undefined}
        className={className}
        style={tableStyle}
        aria-rowcount={virtualWindow ? virtualWindow.total + 1 : undefined}
        aria-busy={loading || undefined}
        {...labels}
      >
        <TableHeader className={virtualWindow ? "sticky top-0 z-20 bg-muted" : undefined}>
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id} aria-rowindex={virtualWindow ? 1 : undefined}>
              {group.headers.map((header, index) => (
                <HeaderCell
                  pinned={pin(index, true)}
                  size={sizes[index]}
                  resize={resize}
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
          <SkeletonBody pin={pin} columns={visible.length} rows={skeletonRows} />
        ) : (
          <Body
            pin={pin}
            cells={cells}
            virtualWindow={virtualWindow}
            table={table}
            onRowClick={onRowClick}
          />
        )}
      </Table>
      {!loading && rows.length === 0 && empty}
      {footer}
    </div>
  );
}
