import { controlSizeVars } from "@omnisuite/ui/lib/recipes/control";

// The surface is as tall as the other controls of its `size` (see `recipes/control`), and its
// items fill it inside a 2px inset and read the same `--control-px` for their side padding.
export const segmentedControlClasses = `${controlSizeVars} group/segmented-control relative z-0 flex h-(--control-height) w-fit items-center justify-center gap-0.5 rounded-lg bg-muted p-0.5`;

// An item is active when the primitive it is drawn through marks it: `data-checked` (a radio),
// `aria-current="page"` (a link) or `data-pressed` (a toggle). It paints its own pill until the
// sliding indicator has measured it, and whenever there is no indicator; the last three classes
// hand the pill over.
export const segmentedControlItemClasses =
  "relative inline-flex h-full shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-transparent px-(--control-px) text-sm font-medium whitespace-nowrap text-foreground/60 outline-2 outline-transparent transition-[color,outline-color] select-none group-data-[size=xs]/segmented-control:text-xs hover:text-foreground focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 data-disabled:pointer-events-none data-disabled:opacity-50 dark:text-muted-foreground dark:hover:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 data-checked:bg-background data-checked:text-foreground data-checked:shadow-sm dark:data-checked:border-input dark:data-checked:bg-input/30 dark:data-checked:text-foreground aria-[current=page]:bg-background aria-[current=page]:text-foreground aria-[current=page]:shadow-sm dark:aria-[current=page]:border-input dark:aria-[current=page]:bg-input/30 dark:aria-[current=page]:text-foreground data-pressed:bg-background data-pressed:text-foreground data-pressed:shadow-sm dark:data-pressed:border-input dark:data-pressed:bg-input/30 dark:data-pressed:text-foreground [:has(>[data-slot=segmented-control-indicator]:not([hidden]))>&]:border-transparent! [:has(>[data-slot=segmented-control-indicator]:not([hidden]))>&]:bg-transparent! [:has(>[data-slot=segmented-control-indicator]:not([hidden]))>&]:shadow-none!";

export const segmentedControlIndicatorClasses =
  "pointer-events-none absolute top-0 left-0 -z-1 h-(--active-item-height) w-(--active-item-width) translate-x-(--active-item-left) translate-y-(--active-item-top) rounded-md border border-transparent bg-background shadow-sm transition-[width,height,translate] duration-200 ease-in-out motion-reduce:transition-none dark:border-input dark:bg-input/30";
