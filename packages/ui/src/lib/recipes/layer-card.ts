export const layerCardClasses = [
  "flex w-full min-w-0 flex-col overflow-hidden rounded-lg bg-elevated text-sm ring ring-border",
  // Clickable card: a `data-stretched-link` inside strengthens the border and lifts it on hover.
  "transition-shadow duration-150 ease-out has-[[data-stretched-link]:hover]:shadow-md has-[[data-stretched-link]:hover]:ring-foreground/20 motion-reduce:transition-none",
];

export const layerCardPrimaryClasses = [
  "relative flex shrink-0 flex-col gap-2 overflow-hidden rounded-lg bg-background p-(--surface-padding) pr-[calc(var(--surface-padding)*0.75)] ring ring-border transition-colors duration-100",
];

export const layerCardSecondaryClasses = [
  "flex h-10 min-w-0 shrink-0 items-center gap-2 px-(--surface-padding) font-medium text-muted-foreground",
];
