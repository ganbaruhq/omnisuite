import type { RowData } from "@tanstack/react-table";
import type * as React from "react";
import { Skeleton } from "@omnisuite/ui/components/skeleton";
import { TableBody, TableCell, TableRow } from "@omnisuite/ui/components/table";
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

export function Body<Row extends RowData>({
  table,
  onRowClick,
}: {
  table: Table<Row>;
  onRowClick: ((row: Row) => void) | undefined;
}) {
  return (
    <TableBody>
      {table.getRowModel().rows.map((row) => {
        const open = onRowClick && (() => onRowClick(row.original));
        return (
          <TableRow
            key={row.id}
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
            {row.getVisibleCells().map((cell) => (
              <TableCell key={cell.id}>
                <table.FlexRender cell={cell} />
              </TableCell>
            ))}
          </TableRow>
        );
      })}
    </TableBody>
  );
}

/** Placeholder rows, one skeleton per visible column, while the first rows load. */
export function SkeletonBody({ columns, rows }: { columns: number; rows: number }) {
  return (
    <TableBody aria-hidden>
      {Array.from({ length: rows }, (_, row) => (
        <TableRow key={row}>
          {Array.from({ length: columns }, (_, column) => (
            <TableCell key={column}>
              <Skeleton className="h-4 w-full" />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </TableBody>
  );
}
