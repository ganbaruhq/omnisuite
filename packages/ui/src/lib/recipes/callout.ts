import { cva } from "class-variance-authority";

export const calloutVariants = cva("flex gap-2.5 rounded-lg px-3 py-2.5 text-sm", {
  variants: {
    tone: {
      neutral: "bg-muted text-muted-foreground",
      info: "bg-info/10 text-info-foreground",
      warning: "bg-warning/10 text-warning-foreground",
      destructive: "bg-destructive/10 text-destructive",
    },
  },
  defaultVariants: { tone: "neutral" },
});
