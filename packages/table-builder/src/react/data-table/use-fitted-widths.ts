import * as React from "react";
import { clampColumnWidth, type ColumnWidths } from "../../core/column-sizing.ts";
import type { ColumnDef } from "../../core/columns.ts";
import { contentWidths } from "./content-width.ts";

/** How long the rows stay the same before they are measured again. */
const SETTLE_MS = 150;

type Fitted = Pick<ColumnDef<never>, "id" | "minWidth" | "maxWidth" | "resizable">;

/**
 * While `enabled`, the width at which each visible column fits its header and mounted rows, within
 * its limits. Rows that mount later can widen a column but not narrow it, so scrolling doesn't make
 * the columns jump back and forth. `undefined` until there is a table to measure.
 */
export function useFittedWidths(
  root: React.RefObject<HTMLElement | null> | undefined,
  enabled: boolean,
  visible: readonly ColumnDef<never>[],
  wraps: Readonly<Record<string, boolean>>,
): ColumnWidths | undefined {
  const [fitted, setFitted] = React.useState<ColumnWidths>();
  // A page may render something else in the table's place while it loads.
  const [element, setElement] = React.useState<HTMLElement | null>(null);
  React.useLayoutEffect(() => setElement(root?.current ?? null));
  // What the widths depend on besides the rows. A change measures from scratch.
  const key = JSON.stringify(
    visible.map(({ id, minWidth, maxWidth, resizable }) => [
      { id, minWidth, maxWidth, resizable },
      wraps[id] === true,
    ]),
  );
  React.useLayoutEffect(() => {
    if (!enabled || !element) return;
    const columns = (JSON.parse(key) as [Fitted, boolean][]).map(([column]) => column);
    let widest: Record<string, number> | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const measure = () => {
      const table = element.querySelector("table");
      // Skeleton rows say nothing about the content.
      if (!table || table.getAttribute("aria-busy") === "true") return;
      if (table.hasAttribute("data-column-drag")) return;
      const previous = widest;
      const drawn = contentWidths(
        table,
        columns.map((_, index) => index),
      );
      const next = Object.fromEntries(
        columns.map((column, index) => {
          const width = drawn[index]!;
          const fit = column.resizable === false ? width : clampColumnWidth(column, width);
          return [column.id, Math.max(fit, previous?.[column.id] ?? 0)];
        }),
      );
      if (previous && columns.every(({ id }) => previous[id] === next[id])) return;
      widest = next;
      setFitted(next);
    };
    measure();
    const observer = new MutationObserver(() => {
      clearTimeout(timer);
      // The first rows fit before they are painted.
      if (widest) timer = setTimeout(measure, SETTLE_MS);
      else measure();
    });
    observer.observe(element, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["aria-busy", "data-column-drag"],
    });
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [element, enabled, key]);
  return enabled ? fitted : undefined;
}
