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

/**
 * The row under the pointer, among those matching `selector`, or else the one with keyboard
 * focus (`:focus-visible`), for lists whose rows carry no highlighted state of their own, such
 * as a calendar's days. With the pointer over anything else in the list it fades out; focus on
 * the list's other controls leaves it where it is.
 */
export interface ListHighlightPointerTarget {
  readonly mode: "pointer";
  readonly selector: string;
}

/** How a ListHighlight finds its row. */
export type ListHighlightTarget = ListHighlightAttributeTarget | ListHighlightPointerTarget;

/** Lets the list hide its highlight, e.g. when its rows turn over (a calendar's months). */
export interface ListHighlightHandle {
  /** Fades out; the next row it shows it jumps to instead of gliding. */
  hide(): void;
}

/** The row UI SDK lists highlight, by pointer and by keyboard alike. */
export const highlightedItem: ListHighlightAttributeTarget = {
  mode: "attribute",
  attribute: "data-highlighted",
};

// Every ListHighlight carries this marker, whatever slot its list names it by, so a list root
// can tell its own rows from those of a list nested in it.
const ownListSelector = ":has(> [data-list-highlight])";
// Which disabled markers a row can carry: UI SDK writes `data-disabled` with no value, cmdk
// writes "true" or "false", and both set `aria-disabled`.
const disabledAttributes = ["data-disabled", "aria-disabled"];

// A nested list (a submenu rendered inside its parent menu) has its own highlight.
const inOwnList = (item: Element, root: HTMLElement) => item.closest(ownListSelector) === root;

const isDisabled = (item: Element) => {
  const data = item.getAttribute("data-disabled");
  return (data !== null && data !== "false") || item.getAttribute("aria-disabled") === "true";
};

// The row's box in the root's layout pixels, fractions included (rows are often 31.5px tall,
// which offsetTop and offsetHeight round). Rendered boxes are divided by the root's scale, across
// and down apart, so a popup zooming in does not move the highlight off its row, and the root's
// scroll is added back, since the highlight scrolls with the rows.
function boxWithin(element: HTMLElement, root: HTMLElement) {
  const item = element.getBoundingClientRect();
  const box = root.getBoundingClientRect();
  const layout = layoutSize(root);
  const scaleX = layout.width > 0 && box.width > 0 ? box.width / layout.width : 1;
  const scaleY = layout.height > 0 && box.height > 0 ? box.height / layout.height : 1;
  // Hundredths of a pixel, so subpixel noise does not count as the row moving.
  const round = (value: number) => Math.round(value * 100) / 100;
  return {
    left: round((item.left - box.left) / scaleX - root.clientLeft + root.scrollLeft),
    top: round((item.top - box.top) / scaleY - root.clientTop + root.scrollTop),
    width: round(item.width / scaleX),
    height: round(item.height / scaleY),
  };
}

// The border-box size before transforms, unrounded (offsetWidth and offsetHeight round).
function layoutSize(element: HTMLElement) {
  const style = getComputedStyle(element);
  const width = Number.parseFloat(style.width);
  const height = Number.parseFloat(style.height);
  if (Number.isNaN(width) || Number.isNaN(height)) {
    return { width: element.offsetWidth, height: element.offsetHeight };
  }
  if (style.boxSizing === "border-box") return { width, height };
  const sum = (values: readonly string[]) =>
    values.reduce((total, value) => total + (Number.parseFloat(value) || 0), 0);
  return {
    width:
      width +
      sum([style.paddingLeft, style.paddingRight, style.borderLeftWidth, style.borderRightWidth]),
    height:
      height +
      sum([style.paddingTop, style.paddingBottom, style.borderTopWidth, style.borderBottomWidth]),
  };
}

// The most recent pointer, across the document: a list shows no highlight after a touch,
// including one that opened it. Keys count as a mouse again.
let lastPointerWasTouch = false;
const pointerTypeListeners = new Set<() => void>();
let trackingPointerType = false;
function onPointerTypeChange(listener: () => void) {
  if (!trackingPointerType) {
    trackingPointerType = true;
    const setLastPointerWasTouch = (touch: boolean) => {
      if (touch === lastPointerWasTouch) return;
      lastPointerWasTouch = touch;
      for (const notify of pointerTypeListeners) notify();
    };
    const options = { capture: true, passive: true };
    for (const type of ["pointerover", "pointerdown", "pointermove"] as const) {
      document.addEventListener(
        type,
        (event) => setLastPointerWasTouch(event.pointerType === "touch"),
        options,
      );
    }
    document.addEventListener("keydown", () => setLastPointerWasTouch(false), options);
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
      // Closing: the fade-out runs on the exit time of the highlight's motion tier.
      highlight.setAttribute("data-closed", "");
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
    highlight.removeAttribute("data-closed");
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
  const find = () => {
    for (const item of root.querySelectorAll<HTMLElement>(selector)) {
      if (inOwnList(item, root)) return item;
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
    hide: () => paint(null),
    stop: () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      root.removeEventListener("scroll", update, { capture: true });
    },
  };
}

/**
 * Follows the row under the pointer, then the row with keyboard focus once the pointer leaves
 * the list; returns a re-check, a hide and a teardown. Moving the pointer renders nothing.
 */
function trackPointer(root: HTMLElement, target: ListHighlightPointerTarget, paint: Paint) {
  const rowOf = (node: EventTarget | null) => {
    const item = node instanceof Element ? node.closest<HTMLElement>(target.selector) : null;
    return item && root.contains(item) && inOwnList(item, root) ? item : null;
  };
  const focusedRow = () => {
    const focused = root.ownerDocument.activeElement;
    return focused?.matches(":focus-visible") ? rowOf(focused) : null;
  };
  let hovered = false;
  let shown: HTMLElement | null = null;
  const show = (item: HTMLElement | null) => {
    shown = item;
    paint(item);
  };
  const onPointerOver = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    hovered = true;
    // Over a caption or a header there is no row, and nothing shows.
    show(rowOf(event.target));
  };
  const onPointerLeave = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    hovered = false;
    show(focusedRow());
  };
  // Focus on the list's other controls (a calendar's month buttons) leaves the highlight where
  // it is; it hides once focus leaves the list.
  const onFocusIn = (event: FocusEvent) => {
    const item = rowOf(event.target);
    if (item?.matches(":focus-visible")) show(item);
  };
  const onFocusOut = (event: FocusEvent) => {
    if (!hovered && !root.contains(event.relatedTarget as Node | null)) show(null);
  };
  const listeners = [
    ["pointerover", onPointerOver],
    ["pointerleave", onPointerLeave],
    ["focusin", onFocusIn],
    ["focusout", onFocusOut],
  ] as const;
  for (const [type, listener] of listeners) {
    root.addEventListener(type, listener as EventListener, { passive: true });
  }
  return {
    update: () => show(shown?.isConnected ? shown : null),
    hide: () => show(null),
    stop: () => {
      for (const [type, listener] of listeners) {
        root.removeEventListener(type, listener as EventListener);
      }
    },
  };
}

// Each targeting mode decides which row to follow and when to look again; the painter does the rest.
function track(root: HTMLElement, target: ListHighlightTarget, paint: Paint) {
  switch (target.mode) {
    case "attribute":
      return trackAttribute(root, target, paint);
    case "pointer":
      return trackPointer(root, target, paint);
  }
}

/**
 * One decorative highlight that glides under the targeted row of a list, instead of each row
 * painting its own background. Render it as a direct child of the list root, which must be
 * positioned and a stacking context, as `listHighlightRootClasses` makes it; rows keep their own
 * text colour. It snaps into place when it appears, hides on disabled rows and after a touch, and
 * only fades under reduced motion. With `marks="selection"` it marks a state instead, such as the
 * checked segment, and shows on disabled rows and after a touch too. `ref` gets a handle to hide it.
 * Its `data-slot` is `list-highlight` unless the list names it otherwise, as a segmented control
 * names its indicator; other attributes, such as `data-omnisuite-slot`, pass through.
 */
function ListHighlight({
  target = highlightedItem,
  marks = "highlight",
  className,
  ref: handleRef,
  ...props
}: Omit<React.ComponentProps<"span">, "ref" | "children" | "style"> & {
  target?: ListHighlightTarget;
  marks?: ListHighlightMarks;
  ref?: React.Ref<ListHighlightHandle>;
}) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const trackerRef = React.useRef<ReturnType<typeof track> | null>(null);
  React.useImperativeHandle(handleRef, () => ({ hide: () => trackerRef.current?.hide() }), []);
  // Targets are plain data, so an equal target written inline does not re-wire the observers.
  const targetKey = JSON.stringify(target);

  React.useLayoutEffect(() => {
    const highlight = ref.current;
    const root = highlight?.parentElement;
    if (!highlight || !root) return;
    const tracked = JSON.parse(targetKey) as ListHighlightTarget;
    const tracker = track(root, tracked, createPainter(root, highlight, marks));
    trackerRef.current = tracker;
    const unsubscribe = marks === "highlight" ? onPointerTypeChange(tracker.update) : undefined;
    return () => {
      unsubscribe?.();
      tracker.stop();
      trackerRef.current = null;
    };
  }, [targetKey, marks]);

  return (
    <span
      data-slot="list-highlight"
      {...props}
      ref={ref}
      aria-hidden="true"
      data-list-highlight=""
      className={cn(listHighlightClasses, className)}
    />
  );
}

type ListChildren<State> = React.ReactNode | ((state: State) => React.ReactNode);

/**
 * A list root's children with its ListHighlight after them, in the same shape: nodes, or a
 * render function of the part's state (UI SDK popups and lists).
 */
function withListHighlight(
  children: React.ReactNode,
  target?: ListHighlightTarget,
): React.ReactNode;
function withListHighlight<State>(
  children: ListChildren<State>,
  target?: ListHighlightTarget,
): ListChildren<State>;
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
