import * as React from "react";
import { clampColumnWidth, type ColumnWidths } from "../../core/column-sizing.ts";
import type { ColumnDef } from "../../core/columns.ts";
import { contentWidths } from "./content-width.ts";

/** How long the rows stay the same before they are measured again. */
const SETTLE_MS = 150;

type Fitted = Pick<ColumnDef<never>, "id" | "minWidth" | "maxWidth" | "resizable">;

/**
 * For each visible column in `fitting`, the width at which it fits its header and mounted rows,
 * within its limits. Rows that mount later can widen a column but not narrow it, so scrolling doesn't make
 * the columns jump back and forth. `undefined` with no column to fit, or until there is a table to measure.
 */
export function useFittedWidths(
  root: React.RefObject<HTMLElement | null> | undefined,
  fitting: ReadonlySet<string>,
  visible: readonly ColumnDef<never>[],
  wraps: Readonly<Record<string, boolean>>,
): ColumnWidths | undefined {
  const [fitted, setFitted] = React.useState<ColumnWidths>();
  // The widest each column has been, and what it was measured under. Changing one column's fit
  // doesn't start the others over.
  const widest = React.useRef(new Map<string, { under: string; width: number }>());
  // A page may render something else in the table's place while it loads.
  const [element, setElement] = React.useState<HTMLElement | null>(null);
  React.useLayoutEffect(() => setElement(root?.current ?? null));
  const enabled = visible.some(({ id }) => fitting.has(id));
  // What the widths depend on besides the rows. A column whose entry changes is measured anew.
  const key = JSON.stringify(
    visible.map(({ id, minWidth, maxWidth, resizable }) => [
      { id, minWidth, maxWidth, resizable },
      wraps[id] === true,
      fitting.has(id),
    ]),
  );
  React.useLayoutEffect(() => {
    if (!element) return;
    const columns = (JSON.parse(key) as [Fitted, boolean, boolean][]).flatMap(
      ([column, wrap, fit], index) =>
        fit ? [{ ...column, index, under: JSON.stringify([column, wrap]) }] : [],
    );
    for (const id of widest.current.keys()) {
      if (!columns.some((column) => column.id === id)) widest.current.delete(id);
    }
    if (columns.length === 0) return;
    let measured = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const measure = () => {
      const table = element.querySelector("table");
      // Skeleton rows say nothing about the content.
      if (!table || table.getAttribute("aria-busy") === "true") return;
      if (table.hasAttribute("data-column-drag")) return;
      const drawn = contentWidths(
        table,
        columns.map(({ index }) => index),
      );
      const next = Object.fromEntries(
        columns.map((column, position) => {
          const width = drawn[position]!;
          const fit = column.resizable === false ? width : clampColumnWidth(column, width);
          const before = widest.current.get(column.id);
          const grown = Math.max(fit, before?.under === column.under ? before.width : 0);
          widest.current.set(column.id, { under: column.under, width: grown });
          return [column.id, grown];
        }),
      );
      measured = true;
      setFitted((previous) =>
        JSON.stringify(previous) === JSON.stringify(next) ? previous : next,
      );
    };
    measure();
    const observer = new MutationObserver(() => {
      clearTimeout(timer);
      // The first rows fit before they are painted.
      if (measured) timer = setTimeout(measure, SETTLE_MS);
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
  }, [element, key]);
  return enabled ? fitted : undefined;
}
