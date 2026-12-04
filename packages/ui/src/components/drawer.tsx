"use client";

import * as React from "react";
import * as DrawerPrimitive from "@ui-sdk/react/drawer";
import { cn } from "cn";
import {
  drawerContentClasses,
  drawerHeaderClasses,
  drawerBodyClasses,
  drawerFooterClasses,
} from "@omnisuite/ui/lib/recipes/drawer";
import { textVariants } from "@omnisuite/ui/components/text";

type DrawerContextProps = { showSwipeHandle: boolean };

const DrawerContext = React.createContext<DrawerContextProps | null>(null);

function useDrawer() {
  const context = React.useContext(DrawerContext);

  if (!context) {
    throw new Error("useDrawer must be used within a Drawer.");
  }

  return context;
}

function Drawer({
  showSwipeHandle = false,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Drawer> & {
  showSwipeHandle?: boolean;
}) {
  return (
    <DrawerContext.Provider value={{ showSwipeHandle }}>
      <DrawerPrimitive.Drawer {...props} />
    </DrawerContext.Provider>
  );
}

function DrawerTrigger({ ...props }: React.ComponentProps<typeof DrawerPrimitive.DrawerTrigger>) {
  return <DrawerPrimitive.DrawerTrigger data-slot="drawer-trigger" {...props} />;
}

function DrawerClose({ ...props }: React.ComponentProps<typeof DrawerPrimitive.DrawerClose>) {
  return <DrawerPrimitive.DrawerClose data-slot="drawer-close" {...props} />;
}

function DrawerOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.DrawerBackdrop>) {
  return (
    <DrawerPrimitive.DrawerBackdrop
      data-slot="drawer-overlay"
      className={cn("fixed inset-0 bg-black/80", className)}
      {...props}
    />
  );
}

function DrawerSwipeHandle({
  className,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.DrawerHandle>) {
  return (
    <DrawerPrimitive.DrawerHandle
      aria-label="Resize drawer"
      className={cn("mx-auto my-2 h-1 w-12 shrink-0 rounded-full bg-muted", className)}
      {...props}
    />
  );
}

function DrawerContent({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof DrawerPrimitive.DrawerContent>, "children"> & {
  children?: React.ReactNode;
}) {
  const { showSwipeHandle } = useDrawer();
  return (
    <>
      <DrawerOverlay />
      <DrawerPrimitive.DrawerContent
        className={cn(
          "group/drawer-popup flex max-h-[calc(100dvh-3rem)] min-h-0 flex-col rounded-xl border border-border bg-popover text-popover-foreground outline-none data-[side=bottom]:w-full data-[side=top]:w-full data-[side=left]:h-full data-[side=left]:w-96 data-[side=right]:h-full data-[side=right]:w-96",
          className,
        )}
        {...props}
      >
        {showSwipeHandle && <DrawerSwipeHandle />}
        <div data-slot="drawer-body-container" className={drawerContentClasses}>
          {children}
        </div>
      </DrawerPrimitive.DrawerContent>
    </>
  );
}

function DrawerHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="drawer-header" className={cn(drawerHeaderClasses, className)} {...props} />
  );
}

// Scrollable area between DrawerHeader and DrawerFooter. When present, the
// header and footer pin in place and gain their own padding and a divider, so
// scrolled content never touches the description or the actions.
function DrawerBody({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="drawer-body" className={cn(drawerBodyClasses, className)} {...props} />;
}

function DrawerFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="drawer-footer" className={cn(drawerFooterClasses, className)} {...props} />
  );
}

function DrawerTitle({
  className,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.DrawerTitle>) {
  return (
    <DrawerPrimitive.DrawerTitle
      data-slot="drawer-title"
      className={cn(textVariants({ variant: "heading" }), className)}
      {...props}
    />
  );
}

function DrawerDescription({
  className,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.DrawerDescription>) {
  return (
    <DrawerPrimitive.DrawerDescription
      data-slot="drawer-description"
      className={cn(textVariants({ variant: "secondary" }), "text-balance", className)}
      {...props}
    />
  );
}

export {
  Drawer,
  DrawerOverlay,
  DrawerSwipeHandle,
  DrawerTrigger,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerBody,
  DrawerFooter,
  DrawerTitle,
  DrawerDescription,
};
