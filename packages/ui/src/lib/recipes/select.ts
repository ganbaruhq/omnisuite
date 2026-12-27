import { controlSizeClasses } from "@omnisuite/ui/lib/recipes/control";
import { omitClasses } from "@omnisuite/ui/lib/utils";

// The list carries the popup's inner padding, so items are inset with or without a group.
export const selectListClasses = "p-1";

// Groups that follow one another keep a gap; a separator between them brings its own.
export const selectGroupClasses = "scroll-my-1 [&+&]:mt-2";

export const selectValueClasses = "flex flex-1 text-left";

// Match Button's icon scale at each control size.
const selectTriggerIconSize =
  "[--select-icon-size:--spacing(4)] data-[size=xs]:[--select-icon-size:--spacing(3.5)] data-[size=md]:[--select-icon-size:--spacing(4.5)] data-[size=lg]:[--select-icon-size:--spacing(5)] [&_svg:not([class*='size-'])]:size-(--select-icon-size)";

export const selectTriggerClasses = `${controlSizeClasses} ${selectTriggerIconSize} flex w-fit items-center justify-between gap-1.5 data-[size=xs]:gap-1 data-[size=sm]:gap-1 data-[size=lg]:gap-2 rounded-control border border-input bg-field shadow-2xs px-(--control-px) py-0 text-xs/relaxed whitespace-nowrap transition-[color,background-color,border-color,box-shadow] outline-none hover:border-input-hover focus-visible:border-ring-neutral focus-visible:ring-(length:--input-focus-width) focus-visible:ring-input-focus disabled:cursor-not-allowed disabled:border-border disabled:bg-field-disabled disabled:text-muted-foreground disabled:shadow-none aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 data-placeholder:text-muted-foreground *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-1.5 dark:not-disabled:hover:bg-input/50 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0`;

export const selectTriggerIconClasses = "pointer-events-none -me-0.5 text-muted-foreground";

export const selectContentClasses =
  "relative isolate z-50 max-h-(--available-height) w-(--anchor-width) min-w-32 origin-(--transform-origin) data-[side=bottom]:origin-[var(--arrow-offset)_top] data-[side=top]:origin-[var(--arrow-offset)_bottom] data-[side=left]:origin-[right_var(--arrow-offset)] data-[side=right]:origin-[left_var(--arrow-offset)] transition-none overflow-x-hidden overflow-y-auto rounded-popover bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 data-[align-trigger=true]:animate-none data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-left-2 data-[side=inline-start]:slide-in-from-right-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95";

export const selectLabelClasses = "px-2 py-1.5 text-xs text-muted-foreground";

export const selectItemClasses =
  "relative flex min-h-7 w-full cursor-default items-center gap-2 rounded-item px-2 py-1 text-xs/relaxed outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5 *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2";

export const selectItemTextClasses = "flex flex-1 shrink-0 gap-2 whitespace-nowrap";

export const selectItemIndicatorClasses =
  "pointer-events-none absolute right-2 flex items-center justify-center";

export const selectSeparatorClasses = "pointer-events-none -mx-1 my-1 h-px bg-border/50";

export const selectScrollUpClasses =
  "top-0 z-10 flex w-full cursor-default items-center justify-center bg-popover py-1 [&_svg:not([class*='size-'])]:size-3.5";

export const selectScrollDownClasses =
  "bottom-0 z-10 flex w-full cursor-default items-center justify-center bg-popover py-1 [&_svg:not([class*='size-'])]:size-3.5";

// React selects draw the highlight with ListHighlight, so their options drop the highlight
// background and keep the text colour. Effect UI keeps the recipe above.
export const selectListItemClasses = omitClasses(selectItemClasses, ["focus:bg-accent"]);
