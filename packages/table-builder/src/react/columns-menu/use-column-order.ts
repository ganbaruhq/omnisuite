import * as React from "react";
import type { ColumnDef } from "../../core/columns.ts";
import { isFlag } from "./storage.ts";
import type { ColumnVisibilityOptions } from "./use-column-visibility.ts";
import { usePreference, usePreferenceId } from "./use-preference.ts";

export interface ColumnOrderOptions<C extends ColumnDef<never>> extends ColumnVisibilityOptions {
  readonly columns: readonly C[];
  /** Leading columns that stay pinned and cannot be moved or hidden in the menu. */
  readonly pinnedStart?: number;
  /** Initially pinned, movable columns. */
  readonly defaultPins?: readonly string[];
}

export interface ColumnOrdering {
  readonly columnBorders: boolean;
  readonly onColumnBordersChange: (enabled: boolean) => void;
  readonly pins: readonly string[];
  readonly onChange: (ids: string[]) => void;
  readonly onPin: (id: string) => void;
  readonly onReset: () => void;
}

const empty: readonly string[] = [];

const isList = (value: unknown): value is readonly string[] =>
  Array.isArray(value) && value.every((id) => typeof id === "string");

/** Return the ordered table columns and the matching props for ColumnsMenu. */
export function useColumnOrder<C extends ColumnDef<never>>({
  columns,
  tableId,
  columnsStorage,
  pinnedStart = 0,
  defaultPins = empty,
}: ColumnOrderOptions<C>) {
  const id = usePreferenceId(tableId, columnsStorage);
  const prefix = id === null ? null : `table-builder:${id}`;
  const [ids, saveOrder] = usePreference(prefix && `${prefix}:order`, empty, isList);
  const [pins, savePins] = usePreference(prefix && `${prefix}:pins`, defaultPins, isList);
  const [columnBorders, onColumnBordersChange] = usePreference(
    prefix && `${prefix}:column-borders`,
    false,
    isFlag,
  );
  const layout = React.useMemo(() => {
    const start = Math.max(0, pinnedStart);
    const locked = columns.slice(0, start);
    const movable = columns.slice(start);
    const ranks = new Map(ids.map((id, index) => [id, index]));
    const pinned = new Set(pins);
    movable.sort(
      (a, b) =>
        Number(pinned.has(b.id)) - Number(pinned.has(a.id)) ||
        (ranks.get(a.id) ?? ids.length) - (ranks.get(b.id) ?? ids.length),
    );
    const pinnedIds = [...locked, ...movable.filter(({ id }) => pinned.has(id))].map(
      ({ id }) => id,
    );
    return { columns: [...locked, ...movable], pinnedIds, movable };
  }, [columns, pinnedStart, ids, pins]);
  const ordering: ColumnOrdering = {
    columnBorders,
    onColumnBordersChange,
    pins,
    onChange: saveOrder,
    onPin: (id) => savePins(pins.includes(id) ? pins.filter((pin) => pin !== id) : [...pins, id]),
    onReset: () => {
      saveOrder();
      savePins();
    },
  };
  return {
    columnBorders,
    columns: layout.columns,
    pinnedIds: layout.pinnedIds,
    menu: { columns: layout.movable, ordering },
  };
}
