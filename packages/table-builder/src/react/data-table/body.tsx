import type { ColumnSizes } from "./use-column-sizes.ts";
import type { PinColumn } from "./use-pinned-columns.ts";
import { FlexRender } from "@tanstack/react-table";
import type { RowData, Row as TableRowOf } from "@tanstack/react-table";
import * as React from "react";
import { Skeleton } from "@omnisuite/ui/components/skeleton";
import { TableBody, TableCell, TableRow } from "@omnisuite/ui/components/table";
import type { VirtualWindow } from "./data-table.tsx";
import type { Table, features } from "./features.ts";

/** What handles a click itself, so a click on it does not open the row. */
const INTERACTIVE =
  "a[href], button, input, select, textarea, label, summary, [contenteditable=''], [contenteditable=true], [tabindex], [role=button], [role=link], [role=checkbox], [role=switch], [role=menuitem], [role=option], [role=tab]";

/**
 * Whether a click inside the row opens it. React passes on events from portals (an actions
 * menu's popup) as if they came from inside the row, so they are skipped by DOM containment.
 */
function opensRow(event: React.MouseEvent<HTMLTableRowElement>): boolean {
  const row = event.currentTarget;
  if (!(event.target instanceof Element) || !row.contains(event.target)) return false;
  const control = event.target.closest(INTERACTIVE);
  return control === null || control === row || !row.contains(control);
}

function Spacer({ height, columns }: { height: number; columns: number }) {
  return height > 0 ? (
    <tr aria-hidden="true" style={{ height }}>
      <td colSpan={columns} className="p-0" />
    </tr>
  ) : null;
}

export function Body<Row extends RowData>({
  table,
  pin,
  cells,
  onRowClick,
  virtualWindow,
}: {
  pin: PinColumn;
  cells: ColumnSizes["cells"];
  table: Table<Row>;
  virtualWindow: VirtualWindow | undefined;
  onRowClick: ((row: Row) => void) | undefined;
}) {
  const visible = table.getVisibleLeafColumns();
  // The page's handler is often a new function on each render; the rows shouldn't be.
  const click = React.useRef(onRowClick);
  React.useLayoutEffect(() => {
    click.current = onRowClick;
  });
  const open = React.useCallback((row: Row) => click.current?.(row), []);
  return (
    <TableBody>
      {virtualWindow && (
        <Spacer height={virtualWindow.paddingTop} columns={table.getVisibleLeafColumns().length} />
      )}
      {table.getRowModel().rows.map((row) => (
        <BodyRow
          key={row.id}
          row={row}
          columns={visible}
          pin={pin}
          cells={cells}
          onOpen={onRowClick && open}
          measureRow={virtualWindow?.measureRow}
          index={virtualWindow && virtualWindow.start + row.index}
          offset={virtualWindow?.offset}
        />
      ))}
      {virtualWindow && (
        <Spacer
          height={virtualWindow.paddingBottom}
          columns={table.getVisibleLeafColumns().length}
        />
      )}
    </TableBody>
  );
}

interface BodyRowProps<Row extends RowData> {
  readonly row: TableRowOf<typeof features, Row>;
  /** Tells a row that its cells changed: a memoized row only sees its props. */
  readonly columns: unknown;
  readonly pin: PinColumn;
  readonly cells: ColumnSizes["cells"];
  readonly onOpen: ((row: Row) => void) | undefined;
  readonly measureRow: VirtualWindow["measureRow"] | undefined;
  /** The row's place in a virtual table, and that of the table's first row in the full list. */
  readonly index: number | undefined;
  readonly offset: number | undefined;
}

function BodyRowView<Row extends RowData>({
  row,
  pin,
  cells,
  onOpen,
  measureRow,
  index: position,
  offset = 0,
}: BodyRowProps<Row>) {
  return (
    <TableRow
      {...(position !== undefined && {
        ref: measureRow,
        "data-index": position,
        "aria-rowindex": offset + position + 2,
      })}
      {...(onOpen && {
        tabIndex: 0,
        "data-clickable": "",
        onClick: (event: React.MouseEvent<HTMLTableRowElement>) => {
          if (opensRow(event)) onOpen(row.original);
        },
        onKeyDown: (event: React.KeyboardEvent<HTMLTableRowElement>) => {
          if (event.key !== "Enter" || event.target !== event.currentTarget) return;
          event.preventDefault();
          onOpen(row.original);
        },
      })}
    >
      {row.getVisibleCells().map((cell, index) => {
        const pinned = pin(index);
        const size = cells[index];
        return (
          <TableCell
            {...pinned}
            {...size}
            {...(size?.style && { style: { ...pinned.style, ...size.style } })}
            key={cell.id}
          >
            <FlexRender cell={cell} />
          </TableCell>
        );
      })}
    </TableRow>
  );
}

/** Resizing a column renders the table, but not the rows whose cells stay the same. */
const BodyRow = React.memo(BodyRowView) as typeof BodyRowView;

/** Placeholder rows, one skeleton per visible column, while the first rows load. */
export function SkeletonBody({
  columns,
  rows,
  pin,
}: {
  pin: PinColumn;
  columns: number;
  rows: number;
}) {
  return (
    <TableBody aria-hidden>
      {Array.from({ length: rows }, (_, row) => (
        <TableRow key={row}>
          {Array.from({ length: columns }, (_, column) => (
            <TableCell {...pin(column)} key={column}>
              <Skeleton className="h-4 w-full" />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </TableBody>
  );
}
