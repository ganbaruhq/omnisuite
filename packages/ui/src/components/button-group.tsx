import type * as React from "react";
import {
  buttonGroupVariants,
  buttonGroupTextClasses,
  buttonGroupSeparatorClasses,
} from "@omnisuite/ui/lib/recipes/button-group";
import { mergeProps, renderElement, type PartProps } from "@ui-sdk/react/primitive";
import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";

import { Separator } from "@omnisuite/ui/components/separator";

function ButtonGroup({
  className,
  orientation,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof buttonGroupVariants>) {
  return (
    <div
      role="group"
      data-slot="button-group"
      data-orientation={orientation}
      className={cn(buttonGroupVariants({ orientation }), className)}
      {...props}
    />
  );
}

function ButtonGroupText({ className, render, ...props }: PartProps<"div">) {
  return renderElement(
    "div",
    mergeProps(
      {
        className: cn(...buttonGroupTextClasses, className),
      },
      props,
      { "data-slot": "button-group-text" },
    ),
    render,
  );
}

function ButtonGroupSeparator({
  className,
  orientation = "vertical",
  ...props
}: React.ComponentProps<typeof Separator>) {
  return (
    <Separator
      data-slot="button-group-separator"
      orientation={orientation}
      className={cn(...buttonGroupSeparatorClasses, className)}
      {...props}
    />
  );
}

export { ButtonGroup, ButtonGroupSeparator, ButtonGroupText, buttonGroupVariants };
