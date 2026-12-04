"use client";
import * as React from "react";

import * as TooltipPrimitive from "@ui-sdk/react/tooltip";
import { cn } from "cn";
import { tooltipContentClasses, tooltipArrowClasses } from "@omnisuite/ui/lib/recipes/tooltip";

function Tooltip({ ...props }: React.ComponentProps<typeof TooltipPrimitive.Tooltip>) {
  return <TooltipPrimitive.Tooltip delay={0} data-slot="tooltip" {...props} />;
}

function TooltipTrigger({
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.TooltipTrigger>) {
  return <TooltipPrimitive.TooltipTrigger data-slot="tooltip-trigger" {...props} />;
}

function TooltipContent({
  className,
  side = "top",
  sideOffset = 4,
  align = "center",
  alignOffset = 0,
  children,
  ...props
}: Omit<React.ComponentProps<typeof TooltipPrimitive.TooltipContent>, "children"> & {
  children?: React.ReactNode;
}) {
  return (
    <TooltipPrimitive.TooltipContent
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
      data-slot="tooltip-content"
      className={cn(tooltipContentClasses, className)}
      {...props}
    >
      {children}
      <TooltipPrimitive.TooltipArrow className={tooltipArrowClasses} />
    </TooltipPrimitive.TooltipContent>
  );
}

export { Tooltip, TooltipTrigger, TooltipContent };
