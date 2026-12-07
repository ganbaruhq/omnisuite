import { textVariants } from "@omnisuite/ui/lib/recipes/text";
export const cardClasses = [
  "group/card flex flex-col gap-(--ui-card-spacing) overflow-hidden rounded-(--card-radius) bg-card py-(--ui-card-spacing) text-sm text-card-foreground ring-1 ring-foreground/10 [--ui-card-spacing:var(--card-spacing)] has-[>img:first-child]:pt-0 data-[size=sm]:[--ui-card-spacing:var(--card-spacing-sm)] *:[img:first-child]:rounded-t-(--card-radius) *:[img:last-child]:rounded-b-(--card-radius)",
];

export const cardHeaderClasses = [
  "group/card-header @container/card-header grid auto-rows-min items-start gap-1 rounded-t-(--card-radius) px-[var(--ui-card-spacing,var(--card-spacing))] has-data-[slot=card-action]:grid-cols-[1fr_auto] has-data-[slot=card-description]:grid-rows-[auto_auto] [.border-b]:pb-[var(--ui-card-spacing,var(--card-spacing))]",
];

export const cardTitleClasses = [textVariants({ variant: "heading" })];

export const cardDescriptionClasses = [textVariants({ variant: "secondary" })];

export const cardActionClasses = ["col-start-2 row-span-2 row-start-1 self-start justify-self-end"];

export const cardContentClasses = ["px-[var(--ui-card-spacing,var(--card-spacing))]"];

export const cardFooterClasses = [
  "flex items-center rounded-b-(--card-radius) px-[var(--ui-card-spacing,var(--card-spacing))] [.border-t]:pt-[var(--ui-card-spacing,var(--card-spacing))]",
];
