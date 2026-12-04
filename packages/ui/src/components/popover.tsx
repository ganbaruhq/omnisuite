import * as React from "react";
import * as PopoverPrimitive from "@ui-sdk/react/popover";
import { cn } from "cn";
import { popoverContentClasses, popoverHeaderClasses } from "@omnisuite/ui/lib/recipes/popover";
import { textVariants } from "@omnisuite/ui/components/text";

function Popover({ ...props }: React.ComponentProps<typeof PopoverPrimitive.Popover>) {
  return <PopoverPrimitive.Popover data-slot="popover" {...props} />;
}

function PopoverTrigger({
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.PopoverTrigger>) {
  return <PopoverPrimitive.PopoverTrigger data-slot="popover-trigger" {...props} />;
}

function PopoverContent({
  className,
  align = "center",
  alignOffset = 0,
  side = "bottom",
  sideOffset = 4,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.PopoverContent>) {
  return (
    <PopoverPrimitive.PopoverContent
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
      data-slot="popover-content"
      className={cn(popoverContentClasses, className)}
      {...props}
    />
  );
}

function PopoverHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="popover-header" className={cn(popoverHeaderClasses, className)} {...props} />
  );
}

function PopoverTitle({
  className,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.PopoverTitle>) {
  return (
    <PopoverPrimitive.PopoverTitle
      data-slot="popover-title"
      className={cn(textVariants({ variant: "body" }), "font-medium", className)}
      {...props}
    />
  );
}

function PopoverDescription({
  className,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.PopoverDescription>) {
  return (
    <PopoverPrimitive.PopoverDescription
      data-slot="popover-description"
      className={cn(textVariants({ variant: "secondary" }), className)}
      {...props}
    />
  );
}

export { Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger };
