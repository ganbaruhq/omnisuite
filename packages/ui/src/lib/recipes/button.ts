import { cva } from "class-variance-authority";

// Based on Hairline UI button (MIT) https://hairlineui.com/ui/button
// Visual style from AlignUI v1.2 buttons: flat fills, inset 1px rings and a
// two-ring focus shadow (2px gap + 4px tint) instead of an outline. `outline`
// is the exception: its colours are the shadcn base-ui registry button's
// (foreground text, no shadow, `bg-input/30` in dark mode).
// Variant mapping:
//   default → primary/filled   outline → neutral/stroke   secondary → neutral/lighter
//   ghost → neutral/ghost      destructive → error/filled
// Keeps the base-ui primitive and the existing variant/size names.
//
// Every variant has shadcn base-mira's `border border-transparent
// bg-clip-padding`, so all share one box: a fill stops 1px inside it (a solid
// button doesn't read larger than a stroke one), and the stroke variant just
// colours that border. Hover fills that drop the stroke recolour the border to
// the fill so the button doesn't shrink by 1px.

const buttonVariants = cva(
  [
    "group/button relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-control border border-transparent bg-clip-padding font-medium whitespace-nowrap select-none",
    "outline-none transition duration-200 ease-out",
    "disabled:pointer-events-none disabled:bg-muted disabled:text-muted-foreground/60 disabled:border-transparent disabled:shadow-none",
    "aria-invalid:border-destructive",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    // Icons sit half a step into the padding, as AlignUI's -mx-1 icon slot does.
    "[&>[data-icon=inline-start]]:-ml-0.5 [&>[data-icon=inline-end]]:-mr-0.5",
  ],
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground hover:bg-[color-mix(in_oklab,var(--primary),black_15%)] focus-visible:shadow-button-primary-focus",
        outline:
          "border-border bg-background text-foreground hover:bg-muted hover:text-foreground focus-visible:border-foreground focus-visible:shadow-button-important-focus aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklab,var(--secondary),var(--secondary-foreground)_5%)] focus-visible:border-foreground focus-visible:shadow-button-important-focus aria-expanded:bg-[color-mix(in_oklab,var(--secondary),var(--secondary-foreground)_5%)]",
        ghost:
          "text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:border-foreground focus-visible:bg-background focus-visible:text-foreground focus-visible:shadow-button-important-focus aria-expanded:bg-muted aria-expanded:text-foreground",
        "ghost-destructive":
          "text-destructive hover:bg-destructive/10 hover:text-destructive focus-visible:border-destructive focus-visible:bg-background focus-visible:text-destructive focus-visible:shadow-button-error-focus aria-expanded:bg-destructive/10 aria-expanded:text-destructive dark:hover:bg-destructive/20 dark:aria-expanded:bg-destructive/20",
        "ghost-success":
          "text-success-foreground hover:bg-success/10 hover:text-success-foreground focus-visible:border-success focus-visible:bg-background focus-visible:text-success-foreground focus-visible:shadow-button-success-focus aria-expanded:bg-success/10 aria-expanded:text-success-foreground dark:text-success dark:hover:bg-success/20 dark:hover:text-success dark:focus-visible:text-success dark:aria-expanded:bg-success/20 dark:aria-expanded:text-success",
        destructive:
          "bg-destructive text-white hover:bg-[color-mix(in_oklab,var(--destructive),black_15%)] focus-visible:shadow-button-error-focus",
        success:
          "bg-success text-white hover:bg-[color-mix(in_oklab,var(--success),black_15%)] focus-visible:shadow-button-success-focus",
        link: "h-auto rounded-sm bg-transparent p-0 text-primary hover:underline focus-visible:underline",
      },
      // Icon gaps follow shadcn base-nova (gap-1 at h-6/h-7, gap-1.5 at h-8/h-9);
      // lg keeps gap-2 like new-york-v4's h-10.
      // AlignUI heights: lg = medium (40), md = small (36), default = xsmall (32),
      // sm = xxsmall (28); xs (24) is ours. Text is base-mira's text-xs/relaxed at
      // every size, as on the form controls, so a button beside a field reads alike.
      size: {
        default:
          "h-(--control-height-default) gap-1.5 px-(--control-px-default) text-(length:--control-font-size)/relaxed",
        xs: "h-(--control-height-xs) gap-1 px-(--control-px-xs) text-xs [&_svg:not([class*='size-'])]:size-3.5",
        sm: "h-(--control-height-sm) gap-1 px-(--control-px-sm) text-(length:--control-font-size)/relaxed",
        md: "h-(--control-height-md) gap-1.5 px-(--control-px-md) text-(length:--control-font-size)/relaxed [&_svg:not([class*='size-'])]:size-4.5",
        lg: "h-(--control-height-lg) gap-2 rounded-control-lg px-(--control-px-lg) text-(length:--control-font-size)/relaxed [&_svg:not([class*='size-'])]:size-5",
        icon: "size-(--control-height-default)",
        "icon-xs": "size-(--control-height-xs) [&_svg:not([class*='size-'])]:size-3.5",
        "icon-sm": "size-(--control-height-sm)",
        "icon-lg":
          "size-(--control-height-lg) rounded-control-lg [&_svg:not([class*='size-'])]:size-5",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export { buttonVariants };
