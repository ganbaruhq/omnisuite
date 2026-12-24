import type { ColumnSize } from "./use-column-sizes.ts";
import type { PinColumn } from "./use-pinned-columns.ts";
import type { RowData } from "@tanstack/react-table";
import type * as React from "react";
import { Skeleton } from "@omnisuite/ui/components/skeleton";
import { TableBody, TableCell, TableRow } from "@omnisuite/ui/components/table";
import type { VirtualWindow } from "./data-table.tsx";
import type { Table } from "./features.ts";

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
  sizes,
  onRowClick,
  virtualWindow,
}: {
  pin: PinColumn;
  sizes: readonly ColumnSize[];
  table: Table<Row>;
  virtualWindow: VirtualWindow | undefined;
  onRowClick: ((row: Row) => void) | undefined;
}) {
  return (
    <TableBody>
      {virtualWindow && (
        <Spacer height={virtualWindow.paddingTop} columns={table.getVisibleLeafColumns().length} />
      )}
      {table.getRowModel().rows.map((row) => {
        const open = onRowClick && (() => onRowClick(row.original));
        return (
          <TableRow
            key={row.id}
            {...(virtualWindow && {
              ref: virtualWindow.measureRow,
              "data-index": virtualWindow.start + row.index,
              "aria-rowindex": virtualWindow.offset + virtualWindow.start + row.index + 2,
            })}
            {...(open && {
              tabIndex: 0,
              "data-clickable": "",
              onClick: (event: React.MouseEvent<HTMLTableRowElement>) => {
                if (opensRow(event)) open();
              },
              onKeyDown: (event: React.KeyboardEvent<HTMLTableRowElement>) => {
                if (event.key !== "Enter" || event.target !== event.currentTarget) return;
                event.preventDefault();
                open();
              },
            })}
          >
            {row.getVisibleCells().map((cell, index) => {
              const pinned = pin(index);
              const size = sizes[index]?.cell;
              return (
                <TableCell
                  {...pinned}
                  {...size}
                  {...(size?.style && { style: { ...pinned.style, ...size.style } })}
                  key={cell.id}
                >
                  <table.FlexRender cell={cell} />
                </TableCell>
              );
            })}
          </TableRow>
        );
      })}
      {virtualWindow && (
        <Spacer
          height={virtualWindow.paddingBottom}
          columns={table.getVisibleLeafColumns().length}
        />
      )}
    </TableBody>
  );
}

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
