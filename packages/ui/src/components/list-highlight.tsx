"use client";

import * as React from "react";
import { cn } from "cn";
import { listHighlightClasses } from "@omnisuite/ui/lib/recipes/list-highlight";

/** An attribute a row carries, and the value it must have when presence alone does not say. */
export interface ListHighlightAttribute {
  readonly attribute: string;
  readonly value?: string;
}

/**
 * The row the highlight sits under: the one carrying an attribute, such as `data-highlighted`
 * (UI SDK menus, selects, comboboxes and listboxes) or `data-selected="true"` (cmdk). Give
 * `value` when the attribute is always present and only its value says which row it is, and
 * `alternatives` when rows drawn through different primitives mark it differently (a radio's
 * `data-checked`, a link's `aria-current="page"`).
 */
export interface ListHighlightAttributeTarget extends ListHighlightAttribute {
  readonly mode: "attribute";
  readonly alternatives?: readonly ListHighlightAttribute[];
}

/**
 * What the highlight marks. A `highlight` is where the pointer or keyboard is: it hides on
 * disabled rows and after a touch. A `selection` is a state, such as the checked segment: it
 * shows on whichever row holds it, whatever the last pointer was.
 */
export type ListHighlightMarks = "highlight" | "selection";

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

// Offsets are in layout pixels, so a popup zooming in does not move the highlight off its row.
// The chain usually ends at the root in one step; otherwise fall back to the rendered boxes.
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
  const item = element.getBoundingClientRect();
  const box = root.getBoundingClientRect();
  return { left: item.left - box.left, top: item.top - box.top };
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
function createPainter(root: HTMLElement, highlight: HTMLElement, marks: ListHighlightMarks) {
  let current: HTMLElement | null = null;
  let written = "";
  return (item: HTMLElement | null) => {
    if (!item || (marks === "highlight" && (isDisabled(item) || lastPointerWasTouch))) {
      highlight.removeAttribute("data-visible");
      current = null;
      return;
    }
    // Appearing, or its row went away: jump there instead of gliding from old geometry.
    const snap = !current?.isConnected;
    const { left, top } = offsetWithin(item, root);
    const geometry = `${left} ${top} ${item.offsetWidth} ${item.offsetHeight}`;
    // Scrolls and resizes that leave the row where it was write nothing.
    if (snap || geometry !== written) {
      written = geometry;
      if (snap) highlight.style.transitionProperty = "opacity";
      highlight.style.setProperty("--list-highlight-x", `${left}px`);
      highlight.style.setProperty("--list-highlight-y", `${top}px`);
      highlight.style.setProperty("--list-highlight-width", `${item.offsetWidth}px`);
      highlight.style.setProperty("--list-highlight-height", `${item.offsetHeight}px`);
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
  const attributes = [target, ...(target.alternatives ?? [])];
  const selector = attributes
    .map(({ attribute, value }) =>
      value === undefined ? `[${attribute}]` : `[${attribute}="${CSS.escape(value)}"]`,
    )
    .join(", ");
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
    attributeFilter: [...attributes.map(({ attribute }) => attribute), ...disabledAttributes],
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
 * only fades under reduced motion. With `marks="selection"` it marks a state instead, such as the
 * checked segment, and shows on disabled rows and after a touch too.
 */
function ListHighlight({
  target = highlightedItem,
  marks = "highlight",
  className,
}: {
  target?: ListHighlightTarget;
  marks?: ListHighlightMarks;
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
    const tracker = track(root, tracked, createPainter(root, highlight, marks));
    const unsubscribe = marks === "highlight" ? onPointerTypeChange(tracker.update) : undefined;
    return () => {
      unsubscribe?.();
      tracker.stop();
    };
  }, [targetKey, marks]);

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
