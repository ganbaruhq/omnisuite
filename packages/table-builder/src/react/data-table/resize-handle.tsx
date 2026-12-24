import * as React from "react";
import type { ColumnDef } from "../../core/columns.ts";
import { useMessages } from "../provider.tsx";
import type { ColumnResize } from "./use-column-sizes.ts";

/** How far the pointer moves before a press resizes, so a double-click never does. */
const DRAG_DISTANCE = 3;
const STEP = 10;
const LARGE_STEP = 50;

const headOf = (handle: HTMLElement) => handle.closest("th")!;
const tableOf = (handle: HTMLElement) => handle.closest("table")!;
const widthOf = (handle: HTMLElement) => headOf(handle).getBoundingClientRect().width;

/**
 * The width at which the column's header and mounted cells fit on one line. Lifts the widths for
 * one synchronous measurement, so nothing is painted in between.
 */
function contentWidth(handle: HTMLElement): number {
  const head = headOf(handle);
  const table = tableOf(handle);
  const cells = Array.from(table.tBodies)
    .flatMap((body) => Array.from(body.rows))
    .map((row) => row.cells[head.cellIndex])
    // A virtual table's spacer is one cell across every column.
    .filter((cell) => cell !== undefined && cell.colSpan === 1);
  const elements = [table, head, ...cells] as HTMLElement[];
  const before = elements.map((element) => element.style.cssText);
  for (const element of elements) {
    element.style.width = element === table ? "max-content" : "auto";
    element.style.minWidth = "0";
    element.style.maxWidth = "none";
  }
  const width = Math.ceil(widthOf(handle));
  elements.forEach((element, index) => {
    element.style.cssText = before[index]!;
  });
  return width;
}

/** A header's right border: drag it, or focus it and use the arrow keys. */
export function ResizeHandle({
  column,
  resize,
}: {
  column: ColumnDef<never>;
  resize: ColumnResize;
}) {
  const { text } = useMessages();
  const ref = React.useRef<HTMLDivElement>(null);
  const press = React.useRef<{ x: number; from: number; width?: number }>(undefined);
  const [width, setWidth] = React.useState<number>();
  React.useEffect(() => {
    const head = headOf(ref.current!);
    const observer = new ResizeObserver(() =>
      setWidth(Math.round(head.getBoundingClientRect().width)),
    );
    observer.observe(head);
    return () => observer.disconnect();
  }, []);

  const clamp = (next: number) => {
    const { min, max } = resize.limits(column);
    return Math.min(max, Math.max(min, Math.round(next)));
  };
  const fit = (handle: HTMLElement) => resize.set(column.id, clamp(contentWidth(handle)));
  function release(handle: HTMLElement, save: boolean) {
    const moved = press.current?.width;
    press.current = undefined;
    if (moved === undefined) return;
    if (save) resize.set(column.id, moved);
    resize.drop(tableOf(handle));
  }
  function keyWidth(event: React.KeyboardEvent<HTMLElement>): number | undefined {
    const step = event.shiftKey ? LARGE_STEP : STEP;
    switch (event.key) {
      case "ArrowLeft":
        return widthOf(event.currentTarget) - step;
      case "ArrowRight":
        return widthOf(event.currentTarget) + step;
      case "Home":
        return 0;
      case "End":
        return Infinity;
      default:
        return undefined;
    }
  }

  // The server has no window to limit the width by; the width is unknown there anyway.
  const limits = width === undefined ? undefined : resize.limits(column);
  return (
    <div
      ref={ref}
      data-slot="column-resize-handle"
      role="separator"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label={text("table-builder.columns.resize", { label: column.label })}
      aria-valuenow={width}
      aria-valuemin={limits?.min}
      aria-valuemax={limits && Math.max(limits.max, width!)}
      aria-valuetext={
        width === undefined ? undefined : text("table-builder.columns.width", { width })
      }
      aria-keyshortcuts="ArrowLeft ArrowRight Enter"
      title={text("table-builder.columns.resizeHint")}
      className="absolute inset-y-0 -right-1.5 z-10 w-3.5 cursor-col-resize touch-none outline-none select-none pointer-coarse:w-5 after:absolute after:inset-y-3 after:right-1.5 after:w-px after:translate-x-1/2 after:rounded-full after:bg-border after:transition-all after:duration-moderate after:ease-out-fluid motion-reduce:after:transition-none hover:after:inset-y-1.5 hover:after:w-[3px] hover:after:bg-foreground/40 focus-visible:after:inset-y-1.5 focus-visible:after:w-[3px] focus-visible:after:bg-foreground/70 active:after:inset-y-1.5 active:after:w-[3px] active:after:bg-foreground/70 [th:last-child>&]:right-0 [th:last-child>&]:after:right-0 [th:last-child>&]:after:translate-x-0"
      onPointerDown={(event) => {
        if (event.button !== 0 || !event.isPrimary) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        press.current = { x: event.clientX, from: widthOf(event.currentTarget) };
      }}
      onPointerMove={(event) => {
        const { current } = press;
        if (!current) return;
        const distance = event.clientX - current.x;
        if (current.width === undefined && Math.abs(distance) < DRAG_DISTANCE) return;
        current.width = clamp(current.from + distance);
        resize.drag(column.id, tableOf(event.currentTarget), current.width);
      }}
      onPointerUp={(event) => release(event.currentTarget, true)}
      // Also follows a cancelled pointer; after an ordinary release there is nothing left to do.
      onLostPointerCapture={(event) => release(event.currentTarget, false)}
      onDoubleClick={(event) => fit(event.currentTarget)}
      onKeyDown={(event) => {
        if (press.current) {
          if (event.key !== "Escape") return;
          event.preventDefault();
          event.stopPropagation();
          release(event.currentTarget, false);
          return;
        }
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === "Enter") {
          event.preventDefault();
          fit(event.currentTarget);
          return;
        }
        const next = keyWidth(event);
        if (next === undefined) return;
        event.preventDefault();
        resize.set(column.id, clamp(next));
      }}
    />
  );
}
