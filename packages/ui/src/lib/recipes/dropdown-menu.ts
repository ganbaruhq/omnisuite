import { omitClasses } from "@omnisuite/ui/lib/utils";

export const dropdownMenuPositionerClasses = "isolate z-50 outline-none";

export const dropdownMenuContentClasses =
  "z-50 max-h-(--available-height) w-auto min-w-[max(8rem,var(--anchor-width))] origin-(--transform-origin) data-[side=bottom]:origin-[var(--arrow-offset)_top] data-[side=top]:origin-[var(--arrow-offset)_bottom] data-[side=left]:origin-[right_var(--arrow-offset)] data-[side=right]:origin-[left_var(--arrow-offset)] transition-none overflow-x-hidden overflow-y-auto rounded-popover bg-popover p-1 text-popover-foreground shadow-lg ring-1 ring-foreground/10 duration-100 outline-none data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-left-2 data-[side=inline-start]:slide-in-from-right-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:overflow-hidden data-closed:fade-out-0 data-closed:zoom-out-95";

export const dropdownMenuLabelClasses =
  "px-2 py-1.5 text-[11px] font-medium text-muted-foreground data-inset:pl-7.5";

export const dropdownMenuItemClasses =
  "group/dropdown-menu-item relative flex min-h-8 cursor-default items-center gap-2 rounded-item px-2 py-1 text-xs whitespace-nowrap outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-inset:pl-7.5 data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-destructive dark:data-[variant=destructive]:focus:bg-destructive/20 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 data-[variant=destructive]:*:[svg]:text-destructive";

export const dropdownMenuSubTriggerClasses =
  "flex min-h-8 cursor-default items-center gap-2 rounded-item px-2 py-1 text-xs whitespace-nowrap outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-inset:pl-7.5 data-popup-open:bg-accent data-popup-open:text-accent-foreground data-open:bg-accent data-open:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

export const dropdownMenuSubContentClasses =
  "w-auto min-w-32 rounded-popover bg-popover p-1 text-popover-foreground shadow-lg ring-1 ring-foreground/10 duration-100 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95";

export const dropdownMenuChoiceItemClasses =
  "relative flex min-h-8 cursor-default items-center gap-2 rounded-item py-1.5 pr-8 pl-2 text-xs whitespace-nowrap outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-inset:pl-7.5 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

export const dropdownMenuItemIndicatorClasses =
  "pointer-events-none absolute right-2 flex items-center justify-center";

export const dropdownMenuSeparatorClasses = "-mx-1 my-1 h-px bg-border/50";

export const dropdownMenuShortcutClasses =
  "ml-auto text-xs tracking-widest text-muted-foreground group-focus/dropdown-menu-item:text-accent-foreground";

// React menus draw the highlight with ListHighlight, so their rows drop the highlight background
// and keep the text colour. Effect UI keeps the recipes above.
export const dropdownMenuListItemClasses = omitClasses(dropdownMenuItemClasses, [
  "focus:bg-accent",
  "data-[variant=destructive]:focus:bg-destructive/10",
  "dark:data-[variant=destructive]:focus:bg-destructive/20",
]);

// The parent row of an open submenu stays marked by its menu's highlight.
export const dropdownMenuListSubTriggerClasses = omitClasses(dropdownMenuSubTriggerClasses, [
  "focus:bg-accent",
  "data-popup-open:bg-accent",
  "data-open:bg-accent",
]);

export const dropdownMenuListChoiceItemClasses = omitClasses(dropdownMenuChoiceItemClasses, [
  "focus:bg-accent",
]);
