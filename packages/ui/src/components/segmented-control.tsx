import * as React from "react";
import { Radio as RadioPrimitive, RadioGroup as RadioGroupPrimitive } from "@ui-sdk/react/radio";
import { mergeProps, renderElement, type PartProps } from "@ui-sdk/react/primitive";
import { cn } from "cn";
import type { ControlSize } from "@omnisuite/ui/lib/recipes/control";
import {
  segmentedControlClasses,
  segmentedControlIndicatorClasses,
  segmentedControlItemClasses,
} from "@omnisuite/ui/lib/recipes/segmented-control";

/**
 * The segmented look and its sliding indicator. It has no behaviour of its own: pass the
 * primitive that has the right one to `render`.
 *
 * - one value out of a few: a radio group ({@link SegmentedRadioGroup} is that, ready-made)
 * - another URL or route: `render={<nav />}` around links, the current one `aria-current="page"`
 * - a filter or mode that can be cleared: UI SDK's `ToggleGroup` and `Toggle`
 * - content panels: use `Tabs` instead
 */
function SegmentedControl({
  className,
  children,
  render,
  size = "default",
  ...props
}: Omit<PartProps<"div">, "children"> & { children?: React.ReactNode } & {
  size?: ControlSize;
}) {
  return renderElement(
    "div",
    mergeProps(
      {
        "data-slot": "segmented-control",
        "data-size": size,
        className: cn(segmentedControlClasses, className),
        children: (
          <>
            {children}
            <SegmentedControlIndicator />
          </>
        ),
      } as React.ComponentProps<"div">,
      props,
    ),
    render,
  );
}

function SegmentedControlItem({
  className,
  render,
  ...props
}: Omit<PartProps<"button">, "children"> & {
  children?: React.ReactNode;
}) {
  return renderElement(
    "button",
    mergeProps(
      {
        "data-slot": "segmented-control-item",
        className: cn(segmentedControlItemClasses, className),
        ...(render ? {} : { type: "button" as const }),
      } as React.ComponentProps<"button">,
      props,
    ),
    render,
  );
}

/** A segmented control that picks one value: a radio group, arrow keys and form value included. */
function SegmentedRadioGroup({
  size = "default",
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof RadioGroupPrimitive>, "children"> & {
  children?: React.ReactNode;
} & { size?: ControlSize }) {
  return (
    <SegmentedControl
      size={size}
      className={typeof className === "string" ? className : ""}
      render={<RadioGroupPrimitive {...props} />}
    >
      {children}
    </SegmentedControl>
  );
}

function SegmentedRadio({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof RadioPrimitive>, "children"> & {
  children?: React.ReactNode;
}) {
  return (
    <SegmentedControlItem
      className={typeof className === "string" ? className : ""}
      render={<RadioPrimitive {...props} />}
    >
      {children}
    </SegmentedControlItem>
  );
}

const activeItemSelector =
  ':scope > [data-checked], :scope > [aria-current="page"], :scope > [data-pressed]';
const observedAttributes = ["data-checked", "aria-current", "data-pressed"];

interface ActiveItemRect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

const sameRect = (a: ActiveItemRect | null, b: ActiveItemRect | null) =>
  a?.left === b?.left && a?.top === b?.top && a?.width === b?.width && a?.height === b?.height;

// Offsets are in layout pixels, so a scaled ancestor (a dialog animating in) does not move the
// pill off its item.
const measure = (item: HTMLElement): ActiveItemRect => ({
  left: item.offsetLeft,
  top: item.offsetTop,
  width: item.offsetWidth,
  height: item.offsetHeight,
});

function SegmentedControlIndicator() {
  const ref = React.useRef<HTMLSpanElement>(null);
  const [rect, setRect] = React.useState<ActiveItemRect | null>(null);

  React.useLayoutEffect(() => {
    const root = ref.current?.parentElement;
    if (!root) return;
    const update = () => {
      const item = root.querySelector<HTMLElement>(activeItemSelector);
      const next = item ? measure(item) : null;
      setRect((previous) => (sameRect(previous, next) ? previous : next));
    };
    const resizeObserver = new ResizeObserver(update);
    const mutationObserver = new MutationObserver((records) => {
      if (records.some((record) => record.type === "childList")) observeItems();
      update();
    });
    const observeItems = () => {
      resizeObserver.disconnect();
      resizeObserver.observe(root);
      for (const child of root.children) {
        resizeObserver.observe(child);
        mutationObserver.observe(child, { attributes: true, attributeFilter: observedAttributes });
      }
    };
    mutationObserver.observe(root, { childList: true });
    observeItems();
    update();
    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
    };
  }, []);

  return (
    <span
      ref={ref}
      aria-hidden="true"
      data-slot="segmented-control-indicator"
      hidden={!rect}
      className={segmentedControlIndicatorClasses}
      style={
        {
          "--active-item-left": `${rect?.left ?? 0}px`,
          "--active-item-top": `${rect?.top ?? 0}px`,
          "--active-item-width": `${rect?.width ?? 0}px`,
          "--active-item-height": `${rect?.height ?? 0}px`,
        } as React.CSSProperties
      }
    />
  );
}

export { SegmentedControl, SegmentedControlItem, SegmentedRadioGroup, SegmentedRadio };
