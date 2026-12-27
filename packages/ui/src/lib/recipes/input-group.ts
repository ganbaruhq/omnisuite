import { cva } from "class-variance-authority";
import { controlSizeClasses } from "@omnisuite/ui/lib/recipes/control";
export const inputGroupClasses = [
  controlSizeClasses,
  "group/input-group relative flex w-full min-w-0 items-center rounded-control border border-input bg-field shadow-2xs transition-[color,background-color,border-color,box-shadow] outline-none hover:border-input-hover in-data-[slot=combobox-content]:focus-within:border-inherit in-data-[slot=combobox-content]:focus-within:ring-0 has-data-[align=block-end]:rounded-control has-data-[align=block-start]:rounded-control has-[:is([data-slot=input-group-control],[data-omnisuite-slot=input-group-control]):focus-visible]:border-ring-neutral has-[:is([data-slot=input-group-control],[data-omnisuite-slot=input-group-control]):focus-visible]:ring-(length:--input-focus-width) has-[:is([data-slot=input-group-control],[data-omnisuite-slot=input-group-control]):focus-visible]:ring-input-focus has-[[data-slot][aria-invalid=true]]:border-destructive has-[[data-slot][aria-invalid=true]]:ring-2 has-[[data-slot][aria-invalid=true]]:ring-destructive/20 has-[:is([data-slot=input-group-control],[data-omnisuite-slot=input-group-control]):disabled]:border-border has-[:is([data-slot=input-group-control],[data-omnisuite-slot=input-group-control]):disabled]:bg-field-disabled has-[:is([data-slot=input-group-control],[data-omnisuite-slot=input-group-control]):disabled]:shadow-none has-[textarea]:rounded-control has-[>[data-align=block-end]]:h-auto has-[>[data-align=block-end]]:flex-col has-[>[data-align=block-start]]:h-auto has-[>[data-align=block-start]]:flex-col has-[>textarea]:h-auto dark:has-[[data-slot][aria-invalid=true]]:ring-destructive/40 has-[>[data-align=block-end]]:[&>input]:pt-3 has-[>[data-align=block-start]]:[&>input]:pb-3 has-[>[data-align=inline-end]]:[&>input]:pr-1.5 has-[>[data-align=inline-start]]:[&>input]:pl-1.5",
];

export const inputGroupAddonVariants = cva(
  "flex h-auto cursor-text items-center justify-center gap-1 py-2 text-xs/relaxed font-medium text-muted-foreground select-none group-data-[disabled=true]/input-group:opacity-50 **:data-[slot=kbd]:rounded-[calc(var(--radius-sm)-2px)] **:data-[slot=kbd]:bg-muted-foreground/10 **:data-[slot=kbd]:px-1 **:data-[slot=kbd]:text-[0.625rem] [&>svg:not([class*='size-'])]:size-3.5",
  {
    variants: {
      align: {
        "inline-start":
          "order-first pl-(--control-px) has-[>button]:ml-[-0.275rem] has-[>kbd]:ml-[-0.275rem]",
        "inline-end":
          "order-last pr-(--control-px) has-[>button]:mr-[-0.275rem] has-[>kbd]:mr-[-0.275rem]",
        "block-start":
          "order-first w-full justify-start px-(--control-px) pt-2 group-has-[>input]/input-group:pt-2 [.border-b]:pb-2",
        "block-end":
          "order-last w-full justify-start px-(--control-px) pb-2 group-has-[>input]/input-group:pb-2 [.border-t]:pt-2",
      },
    },
    defaultVariants: {
      align: "inline-start",
    },
  },
);

export const inputGroupButtonVariants = cva(
  "flex items-center gap-2 rounded-control text-xs/relaxed shadow-none",
  {
    variants: {
      size: {
        xs: "h-5 gap-1 rounded-[calc(var(--radius-sm)-2px)] px-1 [&>svg:not([class*='size-'])]:size-3",
        sm: "gap-1",
        "icon-xs": "size-6 p-0 has-[>svg]:p-0",
        "icon-sm": "size-7 p-0 has-[>svg]:p-0",
      },
    },
    defaultVariants: {
      size: "xs",
    },
  },
);

export const inputGroupTextClasses = [
  "flex items-center gap-2 text-xs/relaxed text-muted-foreground [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4",
];

export const inputGroupInputClasses = [
  "h-full flex-1 rounded-none border-0 bg-transparent shadow-none ring-0 [--control-px:inherit] focus-visible:ring-0 disabled:bg-transparent aria-invalid:ring-0",
];

export const inputGroupTextareaClasses = [
  "flex-1 resize-none rounded-none border-0 bg-transparent px-(--control-px) py-2 shadow-none ring-0 focus-visible:ring-0 disabled:bg-transparent aria-invalid:ring-0",
];
