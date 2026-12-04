import * as React from "react";
import * as CollapsiblePrimitive from "@ui-sdk/react/collapsible";

function Collapsible({ ...props }: React.ComponentProps<typeof CollapsiblePrimitive.Collapsible>) {
  return <CollapsiblePrimitive.Collapsible data-slot="collapsible" {...props} />;
}

function CollapsibleTrigger({
  ...props
}: React.ComponentProps<typeof CollapsiblePrimitive.CollapsibleTrigger>) {
  return <CollapsiblePrimitive.CollapsibleTrigger data-slot="collapsible-trigger" {...props} />;
}

function CollapsibleContent({
  ...props
}: React.ComponentProps<typeof CollapsiblePrimitive.CollapsiblePanel>) {
  return <CollapsiblePrimitive.CollapsiblePanel data-slot="collapsible-content" {...props} />;
}

export { Collapsible, CollapsibleTrigger, CollapsibleContent };
