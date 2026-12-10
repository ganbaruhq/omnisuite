export const toolbarClasses = [
  "flex h-9 w-full min-w-0 items-stretch overflow-hidden rounded-md border border-border bg-background shadow-xs",
  "has-[:is([data-slot=input-group-control],[data-omnisuite-slot=input-group-control]):focus-visible]:border-ring",
  "*:data-[slot=input-group]:h-full *:data-[slot=input-group]:flex-1 *:data-[slot=input-group]:rounded-none *:data-[slot=input-group]:border-0 *:data-[slot=input-group]:bg-transparent *:data-[slot=input-group]:ring-0! *:data-[slot=input-group]:[&_svg:not([class*='size-'])]:size-4",
  "child:not-data-[slot=input-group]:h-full child:not-data-[slot=input-group]:rounded-none child:not-data-[slot=input-group]:shadow-none child:not-data-[slot=input-group]:border-y-0 child:not-data-[slot=input-group]:border-r-0 child:not-data-[slot=input-group]:focus-visible:shadow-none! child:not-data-[slot=input-group]:focus-visible:inset-ring-2 child:not-data-[slot=input-group]:focus-visible:inset-ring-ring child:not-first:border-l child:not-first:border-border *:data-[size^=icon]:aspect-square *:data-[size^=icon]:w-auto",
] as const;
