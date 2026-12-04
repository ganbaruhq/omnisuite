import * as React from "react";
import { separatorClasses } from "@omnisuite/ui/lib/recipes/separator";
import { Separator as SeparatorPrimitive } from "@ui-sdk/react/separator";
import { cn } from "cn";

function Separator({
  className,
  orientation = "horizontal",
  ...props
}: React.ComponentProps<typeof SeparatorPrimitive>) {
  return (
    <SeparatorPrimitive
      data-slot="separator"
      orientation={orientation}
      className={cn(separatorClasses, className)}
      {...props}
    />
  );
}

export { Separator };
