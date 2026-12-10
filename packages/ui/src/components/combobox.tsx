import * as React from "react";
import * as ComboboxPrimitive from "@ui-sdk/react/combobox";
import { cn } from "cn";
import {
  comboboxTriggerClasses,
  comboboxTriggerIconClasses,
  comboboxTriggerButtonClasses,
  comboboxContentClasses,
  comboboxListClasses,
  comboboxListItemClasses,
  comboboxItemIndicatorClasses,
  comboboxLabelClasses,
  comboboxEmptyClasses,
  comboboxSeparatorClasses,
  comboboxChipsClasses,
  comboboxChipClasses,
  comboboxChipRemoveClasses,
  comboboxChipInputClasses,
} from "@omnisuite/ui/lib/recipes/combobox";
import { listPopupMotionClasses } from "@omnisuite/ui/lib/recipes/list-popup";
import { listHighlightRootClasses } from "@omnisuite/ui/lib/recipes/list-highlight";
import { withListHighlight } from "@omnisuite/ui/components/list-highlight";

import { Button } from "@omnisuite/ui/components/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@omnisuite/ui/components/input-group";
import { controlTouchTextClasses, type ControlSize } from "@omnisuite/ui/lib/recipes/control";
import { IconChevronDown, IconX, IconCheck } from "@tabler/icons-react";

// Typing highlights the first match, so the list's highlight follows the filter; pass
// `autoHighlight={false}` to keep the primitive's default.
function Combobox<T = string, Multiple extends boolean | undefined = false>(
  props: ComboboxPrimitive.ComboboxProps<T, Multiple>,
) {
  return <ComboboxPrimitive.Combobox<T, Multiple> autoHighlight {...props} />;
}

function ComboboxValue({ ...props }: React.ComponentProps<typeof ComboboxPrimitive.ComboboxValue>) {
  return <ComboboxPrimitive.ComboboxValue data-slot="combobox-value" {...props} />;
}

function ComboboxTrigger({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof ComboboxPrimitive.ComboboxTrigger>, "children"> & {
  children?: React.ReactNode;
}) {
  return (
    <ComboboxPrimitive.ComboboxTrigger
      data-slot="combobox-trigger"
      className={cn(comboboxTriggerClasses, className)}
      {...props}
    >
      {children}
      <IconChevronDown className={comboboxTriggerIconClasses} />
    </ComboboxPrimitive.ComboboxTrigger>
  );
}

function ComboboxClear({
  className,
  ...props
}: React.ComponentProps<typeof ComboboxPrimitive.ComboboxClear>) {
  return (
    <ComboboxPrimitive.ComboboxClear
      data-slot="combobox-clear"
      render={<InputGroupButton variant="ghost" size="icon-xs" />}
      className={cn(className)}
      {...props}
    >
      <IconX className="pointer-events-none" />
    </ComboboxPrimitive.ComboboxClear>
  );
}

function ComboboxInput({
  className,
  children,
  disabled = false,
  showTrigger = true,
  showClear = false,
  size = "default",
  ...props
}: Omit<
  Omit<React.ComponentProps<typeof ComboboxPrimitive.ComboboxInput>, "children"> & {
    children?: React.ReactNode;
  },
  "size"
> & {
  showTrigger?: boolean;
  showClear?: boolean;
  size?: ControlSize;
}) {
  return (
    <InputGroup size={size} className={cn("w-auto", className)}>
      <ComboboxPrimitive.ComboboxInput
        render={<InputGroupInput disabled={disabled} />}
        {...props}
      />
      <InputGroupAddon align="inline-end">
        {showTrigger && (
          <InputGroupButton
            size="icon-xs"
            variant="ghost"
            render={<ComboboxTrigger />}
            data-slot="input-group-button"
            className={comboboxTriggerButtonClasses}
            disabled={disabled}
          />
        )}
        {showClear && <ComboboxClear disabled={disabled} />}
      </InputGroupAddon>
      {children}
    </InputGroup>
  );
}

function ComboboxContent({
  className,
  side = "bottom",
  sideOffset = 6,
  align = "start",
  alignOffset = 0,
  anchor,
  ...props
}: React.ComponentProps<typeof ComboboxPrimitive.ComboboxContent>) {
  return (
    <ComboboxPrimitive.ComboboxContent
      side={side}
      sideOffset={sideOffset}
      align={align}
      alignOffset={alignOffset}
      {...(anchor === undefined ? {} : { anchor })}
      data-slot="combobox-content"
      data-chips={!!anchor}
      className={cn(
        comboboxContentClasses,
        listPopupMotionClasses,
        "[--list-height:var(--available-height)]",
        className,
      )}
      {...props}
    />
  );
}

function ComboboxList({
  className,
  children = ({ items }) => <ComboboxOptions items={items} />,
  ...props
}: React.ComponentProps<typeof ComboboxPrimitive.ComboboxList>) {
  return (
    <ComboboxPrimitive.ComboboxList
      className={cn(
        comboboxListClasses,
        "max-h-[min(calc(--spacing(72)---spacing(9)),calc(var(--list-height)---spacing(9)))]",
        // UI SDK marks the empty message, not the content, with `data-empty`.
        "group-has-data-empty/combobox-content:p-0",
        // The list scrolls, so it hosts the highlight, which then scrolls with the options.
        listHighlightRootClasses,
        className,
      )}
      {...props}
    >
      {withListHighlight(children)}
    </ComboboxPrimitive.ComboboxList>
  );
}

function ComboboxOptions({ items }: { items: ComboboxPrimitive.ListData<unknown> }) {
  return items.map((item, index) => {
    if (typeof item === "string")
      return (
        <ComboboxItem key={item} value={item}>
          {item}
        </ComboboxItem>
      );
    if ("type" in item) {
      if (item.type === "separator") return <ComboboxSeparator key={index} />;
      return (
        <ComboboxGroup key={index}>
          {item.label && <ComboboxLabel>{item.label}</ComboboxLabel>}
          <ComboboxOptions items={item.items} />
        </ComboboxGroup>
      );
    }
    return (
      <ComboboxItem
        key={index}
        value={item.value}
        label={item.label}
        disabled={item.disabled ?? false}
      >
        {item.label}
      </ComboboxItem>
    );
  });
}

function ComboboxItem({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof ComboboxPrimitive.ComboboxItem>, "children"> & {
  children?: React.ReactNode;
}) {
  return (
    <ComboboxPrimitive.ComboboxItem
      data-slot="combobox-item"
      className={cn(comboboxListItemClasses, className)}
      {...props}
    >
      {children}
      <ComboboxPrimitive.ComboboxItemIndicator
        render={<span className={comboboxItemIndicatorClasses} />}
      >
        <IconCheck className="pointer-events-none" />
      </ComboboxPrimitive.ComboboxItemIndicator>
    </ComboboxPrimitive.ComboboxItem>
  );
}

function ComboboxGroup({
  className,
  ...props
}: React.ComponentProps<typeof ComboboxPrimitive.ComboboxGroup>) {
  return (
    <ComboboxPrimitive.ComboboxGroup
      data-slot="combobox-group"
      className={cn(className)}
      {...props}
    />
  );
}

function ComboboxLabel({
  className,
  ...props
}: React.ComponentProps<typeof ComboboxPrimitive.ComboboxGroupLabel>) {
  return (
    <ComboboxPrimitive.ComboboxGroupLabel
      data-slot="combobox-label"
      className={cn(comboboxLabelClasses, className)}
      {...props}
    />
  );
}

function ComboboxEmpty({
  className,
  ...props
}: React.ComponentProps<typeof ComboboxPrimitive.ComboboxEmpty>) {
  return (
    <ComboboxPrimitive.ComboboxEmpty
      data-slot="combobox-empty"
      // UI SDK always renders the empty message and fills it only while the list is
      // empty, so it takes space only then; the recipe's content `data-empty` never matches.
      className={cn(comboboxEmptyClasses, "flex not-data-empty:hidden", className)}
      {...props}
    />
  );
}

function ComboboxSeparator({
  className,
  ...props
}: React.ComponentProps<typeof ComboboxPrimitive.ComboboxSeparator>) {
  return (
    <ComboboxPrimitive.ComboboxSeparator
      data-slot="combobox-separator"
      className={cn(comboboxSeparatorClasses, className)}
      {...props}
    />
  );
}

// Sizing: the control's height comes from padding, not from `min-h-8`.
// One row = 6px padding + 18px chip + 6px padding + 2px border = 32px, matching
// the other default-size controls. Each wrapped row adds 18px + 4px gap, so the
// inset around the chips stays 6px at any row count.
// Keep `p-1.5`, `gap-1`, and the `h-4.5` on ComboboxChip / ComboboxChipsInput in
// sync: taller chips make the control taller than 32px, and padding added via
// `min-h` only shows on a single row.
function ComboboxChips({
  className,
  ...props
}: React.ComponentProps<typeof ComboboxPrimitive.ComboboxChips>) {
  return (
    <ComboboxPrimitive.ComboboxChips
      data-slot="combobox-chips"
      className={cn(comboboxChipsClasses, className)}
      {...props}
    />
  );
}

function ComboboxChip({
  className,
  children,
  showRemove = true,
  ...props
}: Omit<React.ComponentProps<typeof ComboboxPrimitive.ComboboxChip>, "children"> & {
  children?: React.ReactNode;
} & {
  showRemove?: boolean;
}) {
  return (
    <ComboboxPrimitive.ComboboxChip
      data-slot="combobox-chip"
      className={cn(comboboxChipClasses, className)}
      {...props}
    >
      {children}
      {showRemove && (
        <ComboboxPrimitive.ComboboxChipRemove
          render={<Button variant="ghost" size="icon-xs" />}
          className={comboboxChipRemoveClasses}
          aria-label={typeof children === "string" ? `Remove ${children}` : "Remove"}
          data-slot="combobox-chip-remove"
        >
          <IconX className="pointer-events-none" />
        </ComboboxPrimitive.ComboboxChipRemove>
      )}
    </ComboboxPrimitive.ComboboxChip>
  );
}

function ComboboxChipsInput({
  className,
  ...props
}: React.ComponentProps<typeof ComboboxPrimitive.ComboboxInput>) {
  return (
    <ComboboxPrimitive.ComboboxInput
      data-slot="combobox-chip-input"
      data-omnisuite-slot="combobox-chip-input"
      className={cn(comboboxChipInputClasses, controlTouchTextClasses, className)}
      {...props}
    />
  );
}

function useComboboxAnchor() {
  return React.useRef<HTMLDivElement | null>(null);
}

export {
  Combobox,
  ComboboxInput,
  ComboboxContent,
  ComboboxList,
  ComboboxItem,
  ComboboxGroup,
  ComboboxLabel,
  ComboboxEmpty,
  ComboboxSeparator,
  ComboboxChips,
  ComboboxChip,
  ComboboxChipsInput,
  ComboboxTrigger,
  ComboboxValue,
  useComboboxAnchor,
};
