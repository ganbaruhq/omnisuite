"use client";
import * as React from "react";

import * as RadioPrimitive from "@ui-sdk/react/radio";

import { cn } from "cn";
import {
  radioGroupClasses,
  radioGroupItemClasses,
  radioGroupIndicatorClasses,
  radioGroupDotClasses,
} from "@omnisuite/ui/lib/recipes/radio-group";

function RadioGroup({
  className,
  ...props
}: React.ComponentProps<typeof RadioPrimitive.RadioGroup>) {
  return (
    <RadioPrimitive.RadioGroup
      data-slot="radio-group"
      className={cn(radioGroupClasses, className)}
      {...props}
    />
  );
}

function RadioGroupItem({
  className,
  ...props
}: React.ComponentProps<typeof RadioPrimitive.Radio>) {
  return (
    <RadioPrimitive.Radio
      data-slot="radio-group-item"
      className={cn(radioGroupItemClasses, className)}
      {...props}
    >
      <RadioPrimitive.RadioIndicator
        data-slot="radio-group-indicator"
        className={radioGroupIndicatorClasses}
      >
        <span className={radioGroupDotClasses} />
      </RadioPrimitive.RadioIndicator>
    </RadioPrimitive.Radio>
  );
}

export { RadioGroup, RadioGroupItem };
