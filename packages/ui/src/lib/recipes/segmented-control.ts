import { controlSizeVars } from "@omnisuite/ui/lib/recipes/control";
import { omitClasses } from "@omnisuite/ui/lib/recipes/list-highlight";

// Spaced like shadcn's `base-mira` tabs list: a 3px inset, and items with `px-1.5` and
// `text-xs`. The surface is as tall as the other controls of its `size` (see `recipes/control`).
export const segmentedControlClasses = `${controlSizeVars} group/segmented-control relative z-0 flex h-(--control-height) w-fit items-center justify-center rounded-lg bg-muted p-[3px]`;

// An item is active when the primitive it is drawn through marks it: `data-checked` (a radio),
// `aria-current="page"` (a link) or `data-pressed` (a toggle). It paints its own pill until the
// sliding indicator has measured it, and whenever there is no indicator; the last three classes
// hand the pill over.
export const segmentedControlItemClasses =
  "relative inline-flex h-[calc(100%-1px)] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-transparent px-1.5 text-xs font-medium whitespace-nowrap text-foreground/60 outline-2 outline-transparent transition-[color,outline-color] select-none hover:text-foreground focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 data-disabled:pointer-events-none data-disabled:opacity-50 dark:text-muted-foreground dark:hover:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5 data-checked:bg-background data-checked:text-foreground data-checked:shadow-sm dark:data-checked:border-input dark:data-checked:bg-input/30 dark:data-checked:text-foreground aria-[current=page]:bg-background aria-[current=page]:text-foreground aria-[current=page]:shadow-sm dark:aria-[current=page]:border-input dark:aria-[current=page]:bg-input/30 dark:aria-[current=page]:text-foreground data-pressed:bg-background data-pressed:text-foreground data-pressed:shadow-sm dark:data-pressed:border-input dark:data-pressed:bg-input/30 dark:data-pressed:text-foreground [:has(>[data-slot=segmented-control-indicator]:not([hidden]))>&]:border-transparent! [:has(>[data-slot=segmented-control-indicator]:not([hidden]))>&]:bg-transparent! [:has(>[data-slot=segmented-control-indicator]:not([hidden]))>&]:shadow-none!";

// The React control's items: the shared recipe, but handing the pill over to the indicator once
// it shows. The indicator is a ListHighlight, which says so with `data-visible`, not `hidden`.
// Classes are spelled out in full so Tailwind finds them.
export const segmentedControlListItemClasses = `${omitClasses(segmentedControlItemClasses, [
  "[:has(>[data-slot=segmented-control-indicator]:not([hidden]))>&]:border-transparent!",
  "[:has(>[data-slot=segmented-control-indicator]:not([hidden]))>&]:bg-transparent!",
  "[:has(>[data-slot=segmented-control-indicator]:not([hidden]))>&]:shadow-none!",
])} [:has(>[data-slot=segmented-control-indicator][data-visible])>&]:border-transparent! [:has(>[data-slot=segmented-control-indicator][data-visible])>&]:bg-transparent! [:has(>[data-slot=segmented-control-indicator][data-visible])>&]:shadow-none!`;

// The React control's indicator: a ListHighlight drawn as the item's pill, sliding as it always
// has (200ms ease-in-out, no fade). The highlight's tier utilities are unknown to `cn`, so the
// timing overrides need `!` to win over them.
export const segmentedControlIndicatorClasses =
  "border border-transparent bg-background shadow-sm transition-[width,height,translate] duration-200! ease-in-out! motion-reduce:transition-none dark:border-input dark:bg-input/30";
