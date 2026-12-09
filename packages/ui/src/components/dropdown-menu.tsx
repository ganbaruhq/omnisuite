"use client";

import * as React from "react";
import * as MenuPrimitive from "@ui-sdk/react/menu";
import { cn } from "cn";
import {
  dropdownMenuContentClasses,
  dropdownMenuLabelClasses,
  dropdownMenuSubContentClasses,
  dropdownMenuItemIndicatorClasses,
  dropdownMenuSeparatorClasses,
  dropdownMenuShortcutClasses,
  dropdownMenuListItemClasses,
  dropdownMenuListSubTriggerClasses,
  dropdownMenuListChoiceItemClasses,
} from "@omnisuite/ui/lib/recipes/dropdown-menu";
import { listPopupMotionClasses } from "@omnisuite/ui/lib/recipes/list-popup";
import {
  listHighlightGroupClasses,
  listHighlightRootClasses,
} from "@omnisuite/ui/lib/recipes/list-highlight";
import { withListHighlight } from "@omnisuite/ui/components/list-highlight";
import { IconChevronRight, IconCheck } from "@tabler/icons-react";

function DropdownMenu({ ...props }: React.ComponentProps<typeof MenuPrimitive.Menu>) {
  return <MenuPrimitive.Menu data-slot="dropdown-menu" {...props} />;
}

function DropdownMenuTrigger({ ...props }: React.ComponentProps<typeof MenuPrimitive.MenuTrigger>) {
  return <MenuPrimitive.MenuTrigger data-slot="dropdown-menu-trigger" {...props} />;
}

function DropdownMenuContent({
  align = "start",
  alignOffset = 0,
  side = "bottom",
  sideOffset = 4,
  className,
  children,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.MenuContent>) {
  // Each menu, submenus included, has its own highlight under its highlighted row.
  return (
    <MenuPrimitive.MenuContent
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
      data-slot="dropdown-menu-content"
      className={cn(
        dropdownMenuContentClasses,
        listPopupMotionClasses,
        listHighlightRootClasses,
        className,
      )}
      {...props}
    >
      {withListHighlight(children)}
    </MenuPrimitive.MenuContent>
  );
}

function DropdownMenuGroup({
  className,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.MenuGroup>) {
  return (
    <MenuPrimitive.MenuGroup
      data-slot="dropdown-menu-group"
      className={cn(listHighlightGroupClasses, className)}
      {...props}
    />
  );
}

function DropdownMenuLabel({
  className,
  inset,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.MenuGroupLabel> & {
  inset?: boolean;
}) {
  return (
    <MenuPrimitive.MenuGroupLabel
      data-slot="dropdown-menu-label"
      data-inset={inset}
      className={cn(dropdownMenuLabelClasses, className)}
      {...props}
    />
  );
}

function DropdownMenuItem({
  className,
  inset,
  variant = "default",
  ...props
}: React.ComponentProps<typeof MenuPrimitive.MenuItem> & {
  inset?: boolean;
  variant?: "default" | "destructive";
}) {
  return (
    <MenuPrimitive.MenuItem
      data-slot="dropdown-menu-item"
      data-inset={inset}
      data-variant={variant}
      className={cn(dropdownMenuListItemClasses, className)}
      {...props}
    />
  );
}

function DropdownMenuSub({ ...props }: React.ComponentProps<typeof MenuPrimitive.MenuSub>) {
  return <MenuPrimitive.MenuSub data-slot="dropdown-menu-sub" {...props} />;
}

function DropdownMenuSubTrigger({
  className,
  inset,
  children,
  ...props
}: Omit<React.ComponentProps<typeof MenuPrimitive.MenuSubTrigger>, "children"> & {
  children?: React.ReactNode;
} & {
  inset?: boolean;
}) {
  return (
    <MenuPrimitive.MenuSubTrigger
      data-slot="dropdown-menu-sub-trigger"
      data-inset={inset}
      className={cn(dropdownMenuListSubTriggerClasses, className)}
      {...props}
    >
      {children}
      <IconChevronRight className="ml-auto" />
    </MenuPrimitive.MenuSubTrigger>
  );
}

function DropdownMenuSubContent({
  align = "start",
  alignOffset = -3,
  side = "right",
  sideOffset = 0,
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuContent>) {
  return (
    <DropdownMenuContent
      data-slot="dropdown-menu-sub-content"
      className={cn(dropdownMenuSubContentClasses, listPopupMotionClasses, className)}
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
      {...props}
    />
  );
}

function DropdownMenuCheckboxItem({
  className,
  children,
  checked,
  inset,
  ...props
}: Omit<React.ComponentProps<typeof MenuPrimitive.MenuCheckboxItem>, "children"> & {
  children?: React.ReactNode;
} & {
  inset?: boolean;
}) {
  return (
    <MenuPrimitive.MenuCheckboxItem
      data-slot="dropdown-menu-checkbox-item"
      data-inset={inset}
      className={cn(dropdownMenuListChoiceItemClasses, className)}
      {...(checked === undefined ? {} : { checked })}
      {...props}
    >
      <span
        className={dropdownMenuItemIndicatorClasses}
        data-slot="dropdown-menu-checkbox-item-indicator"
      >
        <MenuPrimitive.MenuItemIndicator>
          <IconCheck />
        </MenuPrimitive.MenuItemIndicator>
      </span>
      {children}
    </MenuPrimitive.MenuCheckboxItem>
  );
}

function DropdownMenuRadioGroup({
  className,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.MenuRadioGroup>) {
  return (
    <MenuPrimitive.MenuRadioGroup
      data-slot="dropdown-menu-radio-group"
      className={cn(listHighlightGroupClasses, className)}
      {...props}
    />
  );
}

function DropdownMenuRadioItem({
  className,
  children,
  inset,
  ...props
}: Omit<React.ComponentProps<typeof MenuPrimitive.MenuRadioItem>, "children"> & {
  children?: React.ReactNode;
} & {
  inset?: boolean;
}) {
  return (
    <MenuPrimitive.MenuRadioItem
      data-slot="dropdown-menu-radio-item"
      data-inset={inset}
      className={cn(dropdownMenuListChoiceItemClasses, className)}
      {...props}
    >
      <span
        className={dropdownMenuItemIndicatorClasses}
        data-slot="dropdown-menu-radio-item-indicator"
      >
        <MenuPrimitive.MenuItemIndicator>
          <IconCheck />
        </MenuPrimitive.MenuItemIndicator>
      </span>
      {children}
    </MenuPrimitive.MenuRadioItem>
  );
}

function DropdownMenuSeparator({
  className,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.MenuSeparator>) {
  return (
    <MenuPrimitive.MenuSeparator
      data-slot="dropdown-menu-separator"
      className={cn(dropdownMenuSeparatorClasses, className)}
      {...props}
    />
  );
}

function DropdownMenuShortcut({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="dropdown-menu-shortcut"
      className={cn(dropdownMenuShortcutClasses, className)}
      {...props}
    />
  );
}

export {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
};
