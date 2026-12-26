import { calloutVariants } from "@omnisuite/ui/lib/recipes/callout";
import type * as React from "react";
import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";

/**
 * A tinted notice box inside a page, dialog or sheet. It has no border.
 *
 *   <Callout role="alert" tone="destructive" icon={<IconAlertTriangle />}>Could not save.</Callout>
 *
 * It sets no `role`: pass `role="alert"` when the notice reports an error.
 */

type CalloutTone = NonNullable<VariantProps<typeof calloutVariants>["tone"]>;

type CalloutProps = React.ComponentProps<"div"> &
  VariantProps<typeof calloutVariants> & {
    /** Decorative, shown before the content. */
    icon?: React.ReactNode;
  };

function Callout({ className, tone, icon, children, ...props }: CalloutProps) {
  return (
    <div
      data-slot="callout"
      data-tone={tone ?? "neutral"}
      className={cn(calloutVariants({ tone }), className)}
      {...props}
    >
      {icon ? (
        <span aria-hidden="true" className="mt-0.5 shrink-0 [&>svg]:size-4">
          {icon}
        </span>
      ) : null}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export { Callout, calloutVariants };
export type { CalloutProps, CalloutTone };
