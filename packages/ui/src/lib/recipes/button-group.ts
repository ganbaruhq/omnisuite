import { cva } from "class-variance-authority";

// The child that ends the group keeps its outer radius. Popups (`[popover]`) and
// the hidden form inputs a Select or Combobox renders after its trigger
// (`data-slot="…-form-input"`, plus a `type="hidden"` input per value when it is
// `multiple`) are not part of the strip, so they never count as the last child.
export const buttonGroupVariants = cva(
  "flex w-fit items-stretch *:focus-visible:relative *:focus-visible:z-10 has-[>[data-slot=button-group]]:gap-1.5 has-[select[aria-hidden=true]:last-child]:[&>[data-slot=select-trigger]:last-of-type]:rounded-r-md [&>[data-slot=select-trigger]:not([class*='w-'])]:w-fit [&>input]:flex-1",
  {
    variants: {
      orientation: {
        horizontal:
          "child:data-slot:rounded-r-none [&>[data-slot]:not([popover]):not([data-slot$=form-input]):not([type=hidden]):not(:has(~[data-slot]:not([popover]):not([data-slot$=form-input]):not([type=hidden])))]:rounded-r-md! [&>[data-slot]~[data-slot]:not([popover])]:rounded-l-none [&>[data-slot]~[data-slot]:not([popover])]:border-l-0",
        vertical:
          "flex-col child:data-slot:rounded-b-none [&>[data-slot]:not([popover]):not([data-slot$=form-input]):not([type=hidden]):not(:has(~[data-slot]:not([popover]):not([data-slot$=form-input]):not([type=hidden])))]:rounded-b-md! [&>[data-slot]~[data-slot]:not([popover])]:rounded-t-none [&>[data-slot]~[data-slot]:not([popover])]:border-t-0",
      },
    },
    defaultVariants: {
      orientation: "horizontal",
    },
  },
);

export const buttonGroupTextClasses = [
  "flex items-center gap-2 rounded-md border bg-muted px-2.5 text-xs/relaxed font-medium [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4",
];

export const buttonGroupSeparatorClasses = [
  "relative self-stretch bg-input data-horizontal:mx-px data-horizontal:w-auto data-vertical:my-px data-vertical:h-auto",
];
