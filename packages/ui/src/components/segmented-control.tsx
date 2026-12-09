import * as React from "react";
import { Radio as RadioPrimitive, RadioGroup as RadioGroupPrimitive } from "@ui-sdk/react/radio";
import { mergeProps, renderElement, type PartProps } from "@ui-sdk/react/primitive";
import { cn } from "cn";
import {
  ListHighlight,
  type ListHighlightAttributeTarget,
} from "@omnisuite/ui/components/list-highlight";
import type { ControlSize } from "@omnisuite/ui/lib/recipes/control";
import {
  segmentedControlClasses,
  segmentedControlIndicatorClasses,
  segmentedControlListItemClasses,
} from "@omnisuite/ui/lib/recipes/segmented-control";

// The active item, as the primitive it is drawn through marks it: a radio, a link or a toggle.
const activeItem: ListHighlightAttributeTarget = {
  mode: "attribute",
  attribute: "data-checked",
  alternatives: [{ attribute: "aria-current", value: "page" }, { attribute: "data-pressed" }],
};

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
            <ListHighlight
              data-slot="segmented-control-indicator"
              target={activeItem}
              marks="selection"
              className={segmentedControlIndicatorClasses}
            />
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
        className: cn(segmentedControlListItemClasses, className),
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

export { SegmentedControl, SegmentedControlItem, SegmentedRadioGroup, SegmentedRadio };
