import * as React from "react";
import * as CheckboxPrimitive from "@ui-sdk/react/checkbox";
import { cn } from "cn";
import { IconCheck } from "@tabler/icons-react";
import { checkboxClasses, checkboxIndicatorClasses } from "@omnisuite/ui/lib/recipes/checkbox";

function Checkbox({
  className,
  ...props
}: React.ComponentProps<typeof CheckboxPrimitive.Checkbox>) {
  return (
    <CheckboxPrimitive.Checkbox
      data-slot="checkbox"
      className={cn(checkboxClasses, className)}
      {...props}
    >
      <CheckboxPrimitive.CheckboxIndicator
        data-slot="checkbox-indicator"
        keepMounted
        className={cn(checkboxIndicatorClasses, "data-unchecked:hidden")}
      >
        <IconCheck />
      </CheckboxPrimitive.CheckboxIndicator>
    </CheckboxPrimitive.Checkbox>
  );
}

export { Checkbox };
