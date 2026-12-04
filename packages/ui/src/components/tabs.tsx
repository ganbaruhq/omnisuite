import * as React from "react";
import * as TabsPrimitive from "@ui-sdk/react/tabs";
import { type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import type { ControlSize } from "@omnisuite/ui/lib/recipes/control";
import {
  tabsClasses,
  tabsContentClasses,
  tabsListVariants,
  tabsTriggerClasses,
} from "@omnisuite/ui/lib/recipes/tabs";

function Tabs({
  className,
  orientation = "horizontal",
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Tabs>) {
  return (
    <TabsPrimitive.Tabs
      data-slot="tabs"
      data-orientation={orientation}
      orientation={orientation}
      className={cn(tabsClasses, className)}
      {...props}
    />
  );
}

function TabsList({
  className,
  variant = "default",
  size = "default",
  ...props
}: React.ComponentProps<typeof TabsPrimitive.TabsList> &
  VariantProps<typeof tabsListVariants> & { size?: ControlSize }) {
  return (
    <TabsPrimitive.TabsList
      data-slot="tabs-list"
      data-variant={variant}
      data-size={size}
      className={cn(tabsListVariants({ variant }), className)}
      {...props}
    />
  );
}

function TabsTrigger({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.TabsTab>) {
  return (
    <TabsPrimitive.TabsTab
      data-slot="tabs-trigger"
      className={cn(tabsTriggerClasses, className)}
      {...props}
    />
  );
}

function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.TabsPanel>) {
  return (
    <TabsPrimitive.TabsPanel
      data-slot="tabs-content"
      className={cn(tabsContentClasses, className)}
      {...props}
    />
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants };
