import * as React from "react";

/** Attach the ref to the table and spread pin(index, isHeader) on its visible cells. */
export function usePinnedColumns(
  visible: readonly { readonly id: string }[],
  pinnedIds: readonly string[] = [],
) {
  const end = visible.findIndex(({ id }) => !pinnedIds.includes(id));
  const count = end < 0 ? visible.length : end;
  // Key the observer by the actual headers. Reordering can replace a header without changing the count.
  const keys = JSON.stringify(visible.slice(0, count).map((column) => column.id));
  const tableRef = React.useCallback(
    (table: HTMLTableElement | null) => {
      if (!table || keys === "[]") return;
      const headers = Array.from(table.tHead?.rows[0]?.cells ?? []).filter((cell) =>
        cell.hasAttribute("data-pinned"),
      );
      const measure = () => {
        const widths = headers.map((header) => header.getBoundingClientRect().width);
        let left = 0;
        widths.forEach((width, index) => {
          table.style.setProperty(`--pin-${index}`, `${left}px`);
          left += width;
        });
      };
      measure();
      if (typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(measure);
      headers.forEach((header) => observer.observe(header));
      return () => observer.disconnect();
    },
    [keys],
  );

  const total = visible.length;
  const pin = React.useCallback(
    (index: number, header = false) => {
      if (index >= count) return {};
      return {
        "data-pinned": index === count - 1 && count < total ? "end" : "",
        style: {
          position: "sticky" as const,
          left: `var(--pin-${index}, 0px)`,
          // Each header over the next: its resize handle reaches past its right border.
          zIndex: header ? 30 + count - index : 10,
        },
      };
    },
    [count, total],
  );
  return { tableRef, pin, count };
}

export type PinColumn = ReturnType<typeof usePinnedColumns>["pin"];
