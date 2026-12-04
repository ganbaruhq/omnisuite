import * as React from "react";
import * as SwitchPrimitive from "@ui-sdk/react/switch";
import { cn } from "cn";
import { switchClasses, switchThumbClasses } from "@omnisuite/ui/lib/recipes/switch";

function Switch({
  className,
  size = "default",
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Switch> & {
  size?: "sm" | "default";
}) {
  return (
    <SwitchPrimitive.Switch
      data-slot="switch"
      data-size={size}
      className={cn(switchClasses, className)}
      {...props}
    >
      <SwitchPrimitive.SwitchThumb data-slot="switch-thumb" className={switchThumbClasses} />
    </SwitchPrimitive.Switch>
  );
}

export { Switch };
