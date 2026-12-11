import { IconLoader2 } from "@tabler/icons-react";
import { spinnerClasses } from "@omnisuite/ui/lib/recipes/spinner";
import * as React from "react";
import { cn } from "cn";

/**
 * A spinning loader for work in progress. It is a `status` named "Loading"; pass an
 * `aria-label` in the page's language, or `aria-hidden` when the text beside it says the same.
 * It stops spinning under reduced motion.
 *
 *   <Spinner aria-label="Đang tải" />
 */
function Spinner({ className, ...props }: React.ComponentProps<typeof IconLoader2>) {
  return (
    <IconLoader2
      role="status"
      aria-label="Loading"
      data-slot="spinner"
      className={cn(...spinnerClasses, className)}
      {...props}
    />
  );
}

export { Spinner };
