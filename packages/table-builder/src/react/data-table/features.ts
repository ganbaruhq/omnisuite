import {
  columnVisibilityFeature,
  tableFeatures,
  type ReactTable,
  type RowData,
} from "@tanstack/react-table";

/**
 * The TanStack features the table registers. There are no row models that filter, sort or
 * page: the server does that, and the table shows `rows` as given.
 */
export const features = tableFeatures({ columnVisibilityFeature });

export type Table<Row extends RowData> = ReactTable<typeof features, Row>;
