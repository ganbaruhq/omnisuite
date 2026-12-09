"use client";

import * as React from "react";

const daySelector = '[data-slot="calendar-day"]';

// Offsets are in layout pixels, so a scaled ancestor (a popover zooming in) does not move the
// highlight off its day. A day's offset parent is its table, whose offset parent is the root.
function offsetWithin(element: HTMLElement, root: HTMLElement) {
  let left = 0;
  let top = 0;
  let node: Element | null = element;
  while (node instanceof HTMLElement && node !== root) {
    left += node.offsetLeft;
    top += node.offsetTop;
    node = node.offsetParent;
  }
  if (node === root) return { left, top };
  const day = element.getBoundingClientRect();
  const box = root.getBoundingClientRect();
  return { left: day.left - box.left, top: day.top - box.top };
}

/**
 * One hover highlight shared by every month on screen, so it glides from Oct 31 to Nov 1 across
 * the gap between grids. It follows the pointer, then keyboard focus, and leaves over captions,
 * weekday headers and days that can't be picked. Writes go straight to the DOM: moving the
 * pointer renders nothing.
 */
export function useCalendarHighlight() {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const highlightRef = React.useRef<HTMLSpanElement>(null);
  const currentRef = React.useRef<HTMLElement | null>(null);

  const show = React.useCallback((day: HTMLElement | null) => {
    const root = rootRef.current;
    const highlight = highlightRef.current;
    if (!root || !highlight) return;
    if (!day || day.hasAttribute("data-disabled")) {
      highlight.removeAttribute("data-visible");
      currentRef.current = null;
      return;
    }
    // Appearing, or the months turned under it: jump there instead of gliding from old geometry.
    const snap = !currentRef.current?.isConnected;
    const { left, top } = offsetWithin(day, root);
    if (snap) highlight.style.transitionProperty = "opacity";
    highlight.style.setProperty("--calendar-highlight-x", `${left}px`);
    highlight.style.setProperty("--calendar-highlight-y", `${top}px`);
    highlight.style.setProperty("--calendar-highlight-width", `${day.offsetWidth}px`);
    highlight.style.setProperty("--calendar-highlight-height", `${day.offsetHeight}px`);
    if (snap) {
      void highlight.offsetWidth;
      highlight.style.transitionProperty = "";
    }
    highlight.setAttribute("data-visible", "");
    currentRef.current = day;
  }, []);

  const focusedDay = React.useCallback(
    () => rootRef.current?.querySelector<HTMLElement>(`${daySelector}:focus-visible`) ?? null,
    [],
  );

  const handlers = React.useMemo(
    () => ({
      onPointerOver: (event: React.PointerEvent<HTMLElement>) => {
        if (event.pointerType === "touch") return;
        const target = event.target instanceof Element ? event.target : null;
        show(target?.closest<HTMLElement>(daySelector) ?? null);
      },
      onPointerLeave: () => show(focusedDay()),
      onFocus: (event: React.FocusEvent<HTMLElement>) => {
        const target = event.target;
        if (target.matches(daySelector) && target.matches(":focus-visible")) show(target);
      },
      onBlur: (event: React.FocusEvent<HTMLElement>) => {
        const root = rootRef.current;
        if (root && !root.contains(event.relatedTarget) && !root.matches(":hover")) show(null);
      },
    }),
    [focusedDay, show],
  );

  const hide = React.useCallback(() => show(null), [show]);

  return { rootRef, highlightRef, handlers, hide };
}
