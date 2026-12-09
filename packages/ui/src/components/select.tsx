"use client";

import * as React from "react";
import * as SelectPrimitive from "@ui-sdk/react/select";
import { cn } from "cn";
import { IconSelector, IconCheck, IconChevronUp, IconChevronDown } from "@tabler/icons-react";
import {
  selectGroupClasses,
  selectValueClasses,
  selectTriggerClasses,
  selectContentClasses,
  selectListClasses,
  selectLabelClasses,
  selectListItemClasses,
  selectItemTextClasses,
  selectItemIndicatorClasses,
  selectSeparatorClasses,
  selectScrollUpClasses,
  selectScrollDownClasses,
} from "@omnisuite/ui/lib/recipes/select";
import { listPopupMotionClasses } from "@omnisuite/ui/lib/recipes/list-popup";
import {
  listHighlightGroupClasses,
  listHighlightRootClasses,
} from "@omnisuite/ui/lib/recipes/list-highlight";
import { ListHighlight } from "@omnisuite/ui/components/list-highlight";
import { controlTouchTextClasses, type ControlSize } from "@omnisuite/ui/lib/recipes/control";

const Select = SelectPrimitive.Select;

function SelectGroup({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.SelectGroup>) {
  return (
    <SelectPrimitive.SelectGroup
      data-slot="select-group"
      className={cn(selectGroupClasses, listHighlightGroupClasses, className)}
      {...props}
    />
  );
}

function SelectValue({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.SelectValue>) {
  return (
    <SelectPrimitive.SelectValue
      data-slot="select-value"
      className={cn(selectValueClasses, className)}
      {...props}
    />
  );
}

function SelectTrigger({
  className,
  size = "default",
  children,
  ...props
}: Omit<React.ComponentProps<typeof SelectPrimitive.SelectTrigger>, "children"> & {
  children?: React.ReactNode;
} & {
  size?: ControlSize;
}) {
  return (
    <SelectPrimitive.SelectTrigger
      data-slot="select-trigger"
      data-size={size}
      className={cn(selectTriggerClasses, controlTouchTextClasses, className)}
      {...props}
    >
      {children}
      {/* The selector glyph is a third of its box wide, so the box is pulled toward the edge
          to make the space after the glyph match the padding before the text. */}
      <IconSelector className="pointer-events-none -me-1 size-3.5 text-muted-foreground" />
    </SelectPrimitive.SelectTrigger>
  );
}

function SelectContent({
  className,
  children,
  side = "bottom",
  sideOffset = 4,
  align = "center",
  alignOffset = 0,
  alignItemWithTrigger = true,
  ...props
}: Omit<React.ComponentProps<typeof SelectPrimitive.SelectContent>, "children"> & {
  children?: React.ReactNode;
}) {
  return (
    <SelectPrimitive.SelectContent
      side={side}
      sideOffset={sideOffset}
      align={align}
      alignOffset={alignOffset}
      alignItemWithTrigger={alignItemWithTrigger}
      data-slot="select-content"
      data-align-trigger={alignItemWithTrigger}
      className={cn(selectContentClasses, listPopupMotionClasses, className)}
      {...props}
    >
      <SelectScrollUpButton />
      {/* The list hosts the highlight, so it scrolls with the options inside the popup. */}
      <SelectPrimitive.SelectList
        data-slot="select-list"
        className={cn(selectListClasses, "relative", listHighlightRootClasses)}
      >
        {children}
        <ListHighlight />
      </SelectPrimitive.SelectList>
      <SelectScrollDownButton />
    </SelectPrimitive.SelectContent>
  );
}

function SelectLabel({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.SelectGroupLabel>) {
  return (
    <SelectPrimitive.SelectGroupLabel
      data-slot="select-label"
      className={cn(selectLabelClasses, className)}
      {...props}
    />
  );
}

function SelectItem({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof SelectPrimitive.SelectItem>, "children"> & {
  children?: React.ReactNode;
}) {
  return (
    <SelectPrimitive.SelectItem
      data-slot="select-item"
      className={cn(selectListItemClasses, className)}
      {...props}
    >
      <SelectPrimitive.SelectItemText className={selectItemTextClasses}>
        {children}
      </SelectPrimitive.SelectItemText>
      <SelectPrimitive.SelectItemIndicator render={<span className={selectItemIndicatorClasses} />}>
        <IconCheck className="pointer-events-none" />
      </SelectPrimitive.SelectItemIndicator>
    </SelectPrimitive.SelectItem>
  );
}

function SelectSeparator({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.SelectSeparator>) {
  return (
    <SelectPrimitive.SelectSeparator
      data-slot="select-separator"
      className={cn(selectSeparatorClasses, className)}
      {...props}
    />
  );
}

function SelectScrollUpButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.SelectScrollUpArrow>) {
  return (
    <SelectPrimitive.SelectScrollUpArrow
      data-slot="select-scroll-up-button"
      className={cn(selectScrollUpClasses, className)}
      {...props}
    >
      <IconChevronUp />
    </SelectPrimitive.SelectScrollUpArrow>
  );
}

function SelectScrollDownButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.SelectScrollDownArrow>) {
  return (
    <SelectPrimitive.SelectScrollDownArrow
      data-slot="select-scroll-down-button"
      className={cn(selectScrollDownClasses, className)}
      {...props}
    >
      <IconChevronDown />
    </SelectPrimitive.SelectScrollDownArrow>
  );
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
};
