import { cn } from "cn";
import { ResizeHandle } from "./resize-handle.tsx";
import type { ColumnResize, ColumnSize } from "./use-column-sizes.ts";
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
  size,
  resize,
  sortable,
  className,
  sort,
}: {
  table: Table<Row>;
  pinned: ReturnType<PinColumn>;
  size: ColumnSize | undefined;
  /** The viewer may resize columns. */
  resize: ColumnResize | undefined;
  header: Header<typeof features, Row, unknown>;
  /** The column is declared `sortable`. */
  sortable: boolean;
  className?: string | undefined;
  /** The table's sort; without it no header sorts. */
  sort: SortSlice | undefined;
}) {
  const text = header.isPlaceholder ? null : <table.FlexRender header={header} />;
  const handle = resize && size && size.column.resizable !== false && (
    <ResizeHandle column={size.column} resize={resize} />
  );
  // A header that can be narrower than its label cuts the label short instead of spilling over.
  const cut = Boolean(handle) || size?.sized === true;
  const content = cut ? <span className="block min-w-0 truncate">{text}</span> : text;
  const cell = {
    ...pinned,
    scope: "col",
    className: handle ? cn("relative", className) : className,
    style: { ...pinned.style, ...size?.headStyle },
    // Keeps the handle's name out of the column's.
    "aria-label": handle ? size.column.label : undefined,
  };
  if (!sortable || sort === undefined || header.isPlaceholder) {
    return (
      <TableHead {...cell}>
        {content}
        {handle}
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
      {...cell}
      aria-sort={desc === undefined ? undefined : desc ? "descending" : "ascending"}
    >
      {/* Pulls the button's padding back, so its text lines up with the column's cells. */}
      <span className={cut ? "-ml-2 flex" : "-ml-2 inline-flex"}>
        <Button
          variant="ghost"
          size="sm"
          className={cut ? "min-w-0 shrink" : undefined}
          onClick={() => sort.toggle(id)}
        >
          {content}
          {desc !== undefined && <Arrow data-icon="inline-end" aria-hidden="true" />}
        </Button>
      </span>
      {handle}
    </TableHead>
  );
}
