import type { PinColumn } from "./use-pinned-columns.ts";
import { IconArrowDown, IconArrowUp } from "@tabler/icons-react";
import type { Header, RowData } from "@tanstack/react-table";
import { Button } from "@omnisuite/ui/components/button";
import { TableHead } from "@omnisuite/ui/components/table";
import type { SortSlice } from "../state/sort-slice.ts";
import type { Table, features } from "./features.ts";

export function HeaderCell<Row extends RowData>({
  table,
  header,
  pinned,
  sortable,
  className,
  sort,
}: {
  table: Table<Row>;
  pinned: ReturnType<PinColumn>;
  header: Header<typeof features, Row, unknown>;
  /** The column is declared `sortable`. */
  sortable: boolean;
  className?: string | undefined;
  /** The table's sort; without it no header sorts. */
  sort: SortSlice | undefined;
}) {
  const content = header.isPlaceholder ? null : <table.FlexRender header={header} />;
  if (!sortable || sort === undefined || header.isPlaceholder) {
    return (
      <TableHead {...pinned} scope="col" className={className}>
        {content}
      </TableHead>
    );
  }
  const { id } = header.column;
  // Only the first key's column is marked: ARIA expects one sorted header at a time.
  const first = sort.sort[0];
  const desc = first?.id === id ? first.desc : undefined;
  const Arrow = desc ? IconArrowDown : IconArrowUp;
  return (
    <TableHead
      {...pinned}
      scope="col"
      className={className}
      aria-sort={desc === undefined ? undefined : desc ? "descending" : "ascending"}
    >
      {/* Pulls the button's padding back, so its text lines up with the column's cells. */}
      <span className="-ml-2 inline-flex">
        <Button variant="ghost" size="sm" onClick={() => sort.toggle(id)}>
          {content}
          {desc !== undefined && <Arrow data-icon="inline-end" aria-hidden="true" />}
        </Button>
      </span>
    </TableHead>
  );
}
