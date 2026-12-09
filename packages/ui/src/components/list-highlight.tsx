"use client";

import * as React from "react";
import { cn } from "cn";
import { listHighlightClasses } from "@omnisuite/ui/lib/recipes/list-highlight";

/**
 * The row the highlight sits under: the one carrying an attribute, such as `data-highlighted`
 * (UI SDK menus, selects, comboboxes and listboxes) or `data-selected="true"` (cmdk). Give
 * `value` when the attribute is always present and only its value says which row it is.
 */
export interface ListHighlightAttributeTarget {
  readonly mode: "attribute";
  readonly attribute: string;
  readonly value?: string;
}

/** How a ListHighlight finds its row. */
export type ListHighlightTarget = ListHighlightAttributeTarget;

/** The row UI SDK lists highlight, by pointer and by keyboard alike. */
export const highlightedItem: ListHighlightAttributeTarget = {
  mode: "attribute",
  attribute: "data-highlighted",
};

const slot = "list-highlight";
const ownListSelector = `:has(> [data-slot="${slot}"])`;
// Which disabled markers a row can carry: UI SDK writes `data-disabled` with no value, cmdk
// writes "true" or "false", and both set `aria-disabled`.
const disabledAttributes = ["data-disabled", "aria-disabled"];

const isDisabled = (item: Element) => {
  const data = item.getAttribute("data-disabled");
  return (data !== null && data !== "false") || item.getAttribute("aria-disabled") === "true";
};

// The row's box in the root's layout pixels, fractions included (rows are often 31.5px tall,
// which offsetTop and offsetHeight round). Rendered boxes are divided by the root's scale, so a
// popup zooming in does not move the highlight off its row, and the root's scroll is added
// back, since the highlight scrolls with the rows.
function boxWithin(element: HTMLElement, root: HTMLElement) {
  const item = element.getBoundingClientRect();
  const box = root.getBoundingClientRect();
  const width = layoutWidth(root);
  const scale = width > 0 && box.width > 0 ? box.width / width : 1;
  // Hundredths of a pixel, so subpixel noise does not count as the row moving.
  const round = (value: number) => Math.round(value * 100) / 100;
  return {
    left: round((item.left - box.left) / scale - root.clientLeft + root.scrollLeft),
    top: round((item.top - box.top) / scale - root.clientTop + root.scrollTop),
    width: round(item.width / scale),
    height: round(item.height / scale),
  };
}

// The border-box width before transforms, unrounded (offsetWidth rounds).
function layoutWidth(element: HTMLElement) {
  const style = getComputedStyle(element);
  const width = Number.parseFloat(style.width);
  if (Number.isNaN(width)) return element.offsetWidth;
  if (style.boxSizing === "border-box") return width;
  const sides = [
    style.paddingLeft,
    style.paddingRight,
    style.borderLeftWidth,
    style.borderRightWidth,
  ].reduce((sum, value) => sum + (Number.parseFloat(value) || 0), 0);
  return width + sides;
}

// The most recent pointer, across the document: a list shows no highlight after a touch,
// including one that opened it. Keys count as a mouse again.
let lastPointerWasTouch = false;
const pointerTypeListeners = new Set<() => void>();
let trackingPointerType = false;
function onPointerTypeChange(listener: () => void) {
  if (!trackingPointerType) {
    trackingPointerType = true;
    const note = (touch: boolean) => {
      if (touch === lastPointerWasTouch) return;
      lastPointerWasTouch = touch;
      for (const each of pointerTypeListeners) each();
    };
    const options = { capture: true, passive: true };
    for (const type of ["pointerover", "pointerdown", "pointermove"] as const) {
      document.addEventListener(type, (event) => note(event.pointerType === "touch"), options);
    }
    document.addEventListener("keydown", () => note(false), options);
  }
  pointerTypeListeners.add(listener);
  return () => void pointerTypeListeners.delete(listener);
}

/** Places the highlight under a row, or fades it out. Writes go straight to the DOM. */
function createPainter(root: HTMLElement, highlight: HTMLElement) {
  let current: HTMLElement | null = null;
  let written = "";
  return (item: HTMLElement | null) => {
    if (!item || isDisabled(item) || lastPointerWasTouch) {
      highlight.removeAttribute("data-visible");
      current = null;
      return;
    }
    // Appearing, or its row went away: jump there instead of gliding from old geometry.
    const snap = !current?.isConnected;
    const { left, top, width, height } = boxWithin(item, root);
    const geometry = `${left} ${top} ${width} ${height}`;
    // Scrolls and resizes that leave the row where it was write nothing.
    if (snap || geometry !== written) {
      written = geometry;
      if (snap) highlight.style.transitionProperty = "opacity";
      highlight.style.setProperty("--list-highlight-x", `${left}px`);
      highlight.style.setProperty("--list-highlight-y", `${top}px`);
      highlight.style.setProperty("--list-highlight-width", `${width}px`);
      highlight.style.setProperty("--list-highlight-height", `${height}px`);
      if (snap) {
        void highlight.offsetWidth;
        highlight.style.transitionProperty = "";
      }
    }
    const variant = item.getAttribute("data-variant");
    if (variant === null) highlight.removeAttribute("data-variant");
    else highlight.setAttribute("data-variant", variant);
    highlight.setAttribute("data-visible", "");
    current = item;
  };
}

type Paint = ReturnType<typeof createPainter>;

/** Follows the row carrying the attribute; returns a re-check and a teardown. */
function trackAttribute(root: HTMLElement, target: ListHighlightAttributeTarget, paint: Paint) {
  const selector =
    target.value === undefined
      ? `[${target.attribute}]`
      : `[${target.attribute}="${CSS.escape(target.value)}"]`;
  // A nested list (a submenu rendered inside its parent menu) has its own highlight.
  const find = () => {
    for (const item of root.querySelectorAll<HTMLElement>(selector)) {
      if (item.closest(ownListSelector) === root) return item;
    }
    return null;
  };
  let observed: HTMLElement | null = null;
  const update = () => {
    const item = find();
    if (item !== observed) {
      if (observed) resizeObserver.unobserve(observed);
      if (item) resizeObserver.observe(item);
      observed = item;
    }
    paint(item);
  };
  const resizeObserver = new ResizeObserver(update);
  const mutationObserver = new MutationObserver(update);
  resizeObserver.observe(root);
  mutationObserver.observe(root, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: [target.attribute, ...disabledAttributes],
  });
  root.addEventListener("scroll", update, { capture: true, passive: true });
  update();
  return {
    update,
    stop: () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      root.removeEventListener("scroll", update, { capture: true });
    },
  };
}

// Each targeting mode decides which row to follow and when to look again; the painter does the rest.
function track(root: HTMLElement, target: ListHighlightTarget, paint: Paint) {
  switch (target.mode) {
    case "attribute":
      return trackAttribute(root, target, paint);
  }
}

/**
 * One decorative highlight that glides under the targeted row of a list, instead of each row
 * painting its own background. Render it as a direct child of the list root, which must be
 * positioned (popups are) and should carry `listHighlightRootClasses`; rows keep their own text
 * colour. It snaps into place when it appears, hides on disabled rows and after a touch, and
 * only fades under reduced motion.
 */
function ListHighlight({
  target = highlightedItem,
  className,
}: {
  target?: ListHighlightTarget;
  className?: string;
}) {
  const ref = React.useRef<HTMLSpanElement>(null);
  // Targets are plain data, so an equal target written inline does not re-wire the observers.
  const targetKey = JSON.stringify(target);

  React.useLayoutEffect(() => {
    const highlight = ref.current;
    const root = highlight?.parentElement;
    if (!highlight || !root) return;
    const tracked = JSON.parse(targetKey) as ListHighlightTarget;
    const tracker = track(root, tracked, createPainter(root, highlight));
    const unsubscribe = onPointerTypeChange(tracker.update);
    return () => {
      unsubscribe();
      tracker.stop();
    };
  }, [targetKey]);

  return (
    <span
      ref={ref}
      aria-hidden="true"
      data-slot={slot}
      className={cn(listHighlightClasses, className)}
    />
  );
}

type ListChildren<State> = React.ReactNode | ((state: State) => React.ReactNode);

/**
 * A list root's children with its ListHighlight after them, for parts whose children may be a
 * render function of their state (UI SDK popups and lists).
 */
function withListHighlight<State>(
  children: ListChildren<State>,
  target: ListHighlightTarget = highlightedItem,
): ListChildren<State> {
  const highlight = <ListHighlight target={target} />;
  return typeof children === "function" ? (
    (state: State) => (
      <>
        {children(state)}
        {highlight}
      </>
    )
  ) : (
    <>
      {children}
      {highlight}
    </>
  );
}

export { ListHighlight, withListHighlight };
