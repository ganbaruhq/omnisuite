import type { Header, RowData } from "@tanstack/react-table";
import { TableHead } from "@omnisuite/ui/components/table";
import type { Table, features } from "./features.ts";

export function HeaderCell<Row extends RowData>({
  table,
  header,
}: {
  table: Table<Row>;
  header: Header<typeof features, Row, unknown>;
}) {
  return (
    <TableHead>{header.isPlaceholder ? null : <table.FlexRender header={header} />}</TableHead>
  );
}
