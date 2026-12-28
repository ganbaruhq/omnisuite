"use client";

import * as React from "react";
import * as SheetPrimitive from "@ui-sdk/react/dialog";
import { cn } from "cn";
import {
  sheetOverlayClasses,
  sheetContentClasses,
  sheetContentScrollClasses,
  sheetHeaderClasses,
  sheetFooterClasses,
  sheetBleedClasses,
} from "@omnisuite/ui/lib/recipes/sheet";
import { textVariants } from "@omnisuite/ui/components/text";

import { Button } from "@omnisuite/ui/components/button";
import { IconX } from "@tabler/icons-react";

function Sheet({ ...props }: React.ComponentProps<typeof SheetPrimitive.Dialog>) {
  return <SheetPrimitive.Dialog data-slot="sheet" {...props} />;
}

function SheetTrigger({ ...props }: React.ComponentProps<typeof SheetPrimitive.DialogTrigger>) {
  return <SheetPrimitive.DialogTrigger data-slot="sheet-trigger" {...props} />;
}

function SheetClose({ ...props }: React.ComponentProps<typeof SheetPrimitive.DialogClose>) {
  return <SheetPrimitive.DialogClose data-slot="sheet-close" {...props} />;
}

function SheetOverlay({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.DialogBackdrop>) {
  return (
    <SheetPrimitive.DialogBackdrop
      data-slot="sheet-overlay"
      className={cn(sheetOverlayClasses, className)}
      {...props}
    />
  );
}

function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  ...props
}: Omit<React.ComponentProps<typeof SheetPrimitive.DialogContent>, "children"> & {
  children?: React.ReactNode;
} & {
  side?: "top" | "right" | "bottom" | "left";
  showCloseButton?: boolean;
}) {
  return (
    <>
      <SheetOverlay />
      <SheetPrimitive.DialogContent
        data-slot="sheet-content"
        data-side={side}
        className={cn(sheetContentClasses, sheetContentScrollClasses, className)}
        {...props}
      >
        {children}
        {showCloseButton && (
          <SheetPrimitive.DialogClose
            data-slot="sheet-close"
            render={
              <Button
                variant="ghost"
                className="absolute top-(--surface-padding) right-(--surface-padding)"
                size="icon-sm"
              />
            }
          >
            <IconX />
            <span className="sr-only">Close</span>
          </SheetPrimitive.DialogClose>
        )}
      </SheetPrimitive.DialogContent>
    </>
  );
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sheet-header" className={cn(sheetHeaderClasses, className)} {...props} />;
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sheet-footer" className={cn(sheetFooterClasses, className)} {...props} />;
}

/**
 * A full-width row inside a sheet body padded with the sheet's gutter (`px-(--sheet-padding)`): its background
 * and borders reach both edges while its content stays aligned with the rest of the body.
 */
function SheetBleed({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sheet-bleed" className={cn(sheetBleedClasses, className)} {...props} />;
}

function SheetTitle({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.DialogTitle>) {
  return (
    <SheetPrimitive.DialogTitle
      data-slot="sheet-title"
      className={cn(textVariants({ variant: "heading" }), className)}
      {...props}
    />
  );
}

function SheetDescription({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.DialogDescription>) {
  return (
    <SheetPrimitive.DialogDescription
      data-slot="sheet-description"
      className={cn(textVariants({ variant: "secondary" }), className)}
      {...props}
    />
  );
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetBleed,
  SheetTitle,
  SheetDescription,
};
