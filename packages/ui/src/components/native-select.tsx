import * as React from "react";
import { cn } from "cn";
import { IconSelector } from "@tabler/icons-react";
import {
  controlSizeClasses,
  controlSizeVars,
  controlTouchTextClasses,
  type ControlSize,
} from "@omnisuite/ui/lib/recipes/control";

type NativeSelectProps = Omit<React.ComponentProps<"select">, "size"> & {
  size?: ControlSize;
};

function NativeSelect({ className, size = "default", ...props }: NativeSelectProps) {
  return (
    <div
      className={cn(controlSizeVars, "group/native-select relative flex w-fit", className)}
      data-slot="native-select-wrapper"
      data-size={size}
    >
      <select
        data-slot="native-select"
        data-size={size}
        className={cn(
          controlSizeClasses,
          "w-full min-w-0 appearance-none rounded-md border border-input bg-field shadow-2xs py-0.5 pr-[calc(var(--control-px)+--spacing(5))] pl-(--control-px) text-xs/relaxed transition-[color,background-color,border-color,box-shadow] outline-none select-none selection:bg-primary selection:text-primary-foreground placeholder:text-muted-foreground hover:border-input-hover focus-visible:border-ring-neutral focus-visible:ring-(length:--input-focus-width) focus-visible:ring-input-focus disabled:pointer-events-none disabled:cursor-not-allowed disabled:border-border disabled:bg-field-disabled disabled:text-muted-foreground disabled:shadow-none aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 dark:hover:bg-input/50 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
          controlTouchTextClasses,
        )}
        {...props}
      />
      <IconSelector
        className="pointer-events-none absolute top-1/2 right-[calc(var(--control-px)+1px)] size-3.5 -translate-y-1/2 text-muted-foreground select-none"
        aria-hidden="true"
        data-slot="native-select-icon"
      />
    </div>
  );
}

function NativeSelectOption({ className, ...props }: React.ComponentProps<"option">) {
  return (
    <option
      data-slot="native-select-option"
      className={cn("bg-[Canvas] text-[CanvasText]", className)}
      {...props}
    />
  );
}

function NativeSelectOptGroup({ className, ...props }: React.ComponentProps<"optgroup">) {
  return (
    <optgroup
      data-slot="native-select-optgroup"
      className={cn("bg-[Canvas] text-[CanvasText]", className)}
      {...props}
    />
  );
}

export { NativeSelect, NativeSelectOptGroup, NativeSelectOption };
