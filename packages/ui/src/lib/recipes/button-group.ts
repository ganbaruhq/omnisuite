import { cva } from "class-variance-authority";

// The child that ends the group keeps its outer radius. Children outside the
// strip never count as that last child:
// - popups: `[popover]` once opened, `[hidden]` while pre-rendered on hover
// - the form inputs a Select or Combobox renders after its trigger:
//   `data-slot="…-form-input"`, plus a `type="hidden"` one per value if `multiple`
export const buttonGroupVariants = cva(
  "flex w-fit items-stretch *:focus-visible:relative *:focus-visible:z-10 has-[>[data-slot=button-group]]:gap-1.5 has-[select[aria-hidden=true]:last-child]:[&>[data-slot=select-trigger]:last-of-type]:rounded-r-control [&>[data-slot=select-trigger]:not([class*='w-'])]:w-fit [&>input]:flex-1",
  {
    variants: {
      orientation: {
        horizontal:
          "child:data-slot:rounded-r-none [&>[data-slot]:not([popover],[hidden],[type=hidden],[data-slot$=form-input]):not(:has(~[data-slot]:not([popover],[hidden],[type=hidden],[data-slot$=form-input])))]:rounded-r-control! [&>[data-slot]~[data-slot]:not([popover])]:rounded-l-none [&>[data-slot]~[data-slot]:not([popover])]:border-l-0",
        vertical:
          "flex-col child:data-slot:rounded-b-none [&>[data-slot]:not([popover],[hidden],[type=hidden],[data-slot$=form-input]):not(:has(~[data-slot]:not([popover],[hidden],[type=hidden],[data-slot$=form-input])))]:rounded-b-control! [&>[data-slot]~[data-slot]:not([popover])]:rounded-t-none [&>[data-slot]~[data-slot]:not([popover])]:border-t-0",
      },
    },
    defaultVariants: {
      orientation: "horizontal",
    },
  },
);

export const buttonGroupTextClasses = [
  "flex items-center gap-2 rounded-control border bg-muted px-2.5 text-xs/relaxed font-medium [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4",
];

export const buttonGroupSeparatorClasses = [
  "relative self-stretch bg-input data-horizontal:mx-px data-horizontal:w-auto data-vertical:my-px data-vertical:h-auto",
];
