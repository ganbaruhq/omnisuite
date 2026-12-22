import type { ColumnOrdering } from "./use-column-order.ts";
import { OrderedColumnsMenu } from "./ordered-columns-menu.tsx";
import { IconLayoutColumns } from "@tabler/icons-react";
import { Button } from "@omnisuite/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@omnisuite/ui/components/dropdown-menu";
import type { ColumnVisibility } from "../../core/column-visibility.ts";
import type { ColumnDef } from "../../core/columns.ts";
import { useMessages } from "../provider.tsx";

export interface ColumnsMenuProps {
  /** Pass the menu props from useColumnOrder to enable dragging and pinning. */
  readonly ordering?: ColumnOrdering;
  /** Without ordering only hideable columns are listed. */
  readonly columns: readonly ColumnDef<never>[];
  /** Every column's visibility, from `useColumnVisibility`. A missing id counts as shown. */
  readonly columnVisibility: ColumnVisibility;
  /** Shows or hides a column. */
  readonly onColumnVisibilityChange: (id: string, visible: boolean) => void;
}

/**
 * The "Columns" menu: a checkbox per hideable column. It stays open while the viewer toggles
 * several columns. The screen-width rule still applies to a column the viewer shows.
 */
export function ColumnsMenu({
  columns,
  ordering,
  columnVisibility,
  onColumnVisibilityChange,
}: ColumnsMenuProps) {
  const { text } = useMessages();
  if (ordering)
    return (
      <OrderedColumnsMenu
        columns={columns}
        ordering={ordering}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={onColumnVisibilityChange}
      />
    );
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" />}>
        <IconLayoutColumns data-icon="inline-start" aria-hidden="true" />
        {text("table-builder.columns.menu")}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {columns
          .filter((column) => column.hideable !== false)
          .map((column) => (
            <DropdownMenuCheckboxItem
              key={column.id}
              value={column.id}
              checked={columnVisibility[column.id] !== false}
              onCheckedChange={(checked) => onColumnVisibilityChange(column.id, checked)}
            >
              {column.label}
            </DropdownMenuCheckboxItem>
          ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
