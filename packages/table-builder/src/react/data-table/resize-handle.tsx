import * as React from "react";
import type { ColumnDef } from "../../core/columns.ts";
import { useMessages } from "../provider.tsx";
import { contentWidths } from "./content-width.ts";
import type { ColumnResize } from "./use-column-sizes.ts";

/** How far the pointer moves before a press is a drag. */
const DRAG_DISTANCE = 3;
const STEP = 10;
const LARGE_STEP = 50;

const headOf = (handle: HTMLElement) => handle.closest("th")!;
const tableOf = (handle: HTMLElement) => handle.closest("table")!;
const widthOf = (handle: HTMLElement) => headOf(handle).getBoundingClientRect().width;

/**
 * A header's right border: drag it, or focus it and use the arrow keys. `styles.css` draws it:
 * the column border, thicker and darker while in use, with a short bar on each side during a drag.
 *
 * It reaches as far past the border as before it. Where the headers are sticky one by one, give each
 * a higher `z-index` than the next, which would otherwise cover that half.
 */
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
  const frame = React.useRef(0);
  React.useEffect(() => () => cancelAnimationFrame(frame.current), []);
  // Presses in a row that didn't drag: the browser also calls two quick drags a double-click.
  const clicks = React.useRef(0);
  const [dragging, setDragging] = React.useState(false);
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
  /** A column drawn outside its limits starts from there and can only move towards them. */
  const dragWidth = (from: number, distance: number) => {
    if (distance === 0) return from;
    const { min, max } = resize.limits(column);
    return Math.min(
      Math.max(max, from),
      Math.max(Math.min(min, from), Math.round(from + distance)),
    );
  };
  const fit = (handle: HTMLElement) =>
    resize.set(
      column.id,
      tableOf(handle),
      clamp(contentWidths(tableOf(handle), [headOf(handle).cellIndex])[0]!),
    );
  function release(handle: HTMLElement, save: boolean) {
    if (!press.current) return;
    const { width: moved, from } = press.current;
    press.current = undefined;
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    clicks.current = moved === undefined && save ? clicks.current + 1 : 0;
    if (moved === undefined) return;
    setDragging(false);
    // Back where it started, there is nothing to save.
    const changed = save && moved !== from;
    if (changed) resize.drag(column.id, tableOf(handle), moved);
    resize.drop(changed);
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
      data-dragging={dragging ? "" : undefined}
      title={dragging ? undefined : text("table-builder.columns.resizeHint")}
      className="absolute inset-y-0 -right-4 z-10 w-8 cursor-col-resize touch-none outline-none select-none pointer-coarse:w-12 [th:last-child>&]:right-0"
      onPointerDown={(event) => {
        if (event.button !== 0 || !event.isPrimary) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        press.current = { x: event.clientX, from: widthOf(event.currentTarget) };
      }}
      onPointerMove={(event) => {
        const { current } = press;
        if (!current) return;
        const distance = event.clientX - current.x;
        if (current.width === undefined) {
          if (Math.abs(distance) < DRAG_DISTANCE) return;
          // Starts from the border as it is, not `DRAG_DISTANCE` further.
          current.x += Math.sign(distance) * DRAG_DISTANCE;
          setDragging(true);
        }
        current.width = dragWidth(current.from, event.clientX - current.x);
        const handle = event.currentTarget;
        // The pointer can move several times between two paints.
        frame.current ||= requestAnimationFrame(() => {
          frame.current = 0;
          const width = press.current?.width;
          if (width !== undefined) resize.drag(column.id, tableOf(handle), width);
        });
      }}
      onPointerUp={(event) => release(event.currentTarget, true)}
      // Also follows a cancelled pointer; after an ordinary release there is nothing left to do.
      onLostPointerCapture={(event) => release(event.currentTarget, false)}
      onDoubleClick={(event) => {
        if (clicks.current >= 2) fit(event.currentTarget);
      }}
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
        resize.set(column.id, tableOf(event.currentTarget), clamp(next));
      }}
    />
  );
}
