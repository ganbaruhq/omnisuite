// One height per size name for every control that sits in a form row, so a
// Button, Input, Select, NativeSelect, InputGroup, Combobox and Toggle of the
// same `size` line up. Mirrors the Button scale in `recipes/button.ts`:
//   xs 24 · sm 28 · default 32 · md 36 · lg 40
// Change a height here and in `buttonVariants` / `toggleVariants` together.
export type ControlSize = "xs" | "sm" | "default" | "md" | "lg";

// The size sets variables and one utility per property reads them, rather than
// one `data-[size=…]:h-*` per size: a caller's `className="h-9"` or a
// component's own `has-[…]:h-auto` then overrides the height at every size,
// not only at the default. Needs `data-size` on the element; without it the
// control is the default size.
//   --control-height  24 · 28 · 32 · 36 · 40
//   --control-px      8 · 8 · 10 · 12 · 14   side padding, as Button's `px-*`
// The variables inherit, so a wrapper can set them for parts that are not the
// control itself (NativeSelect's icon, InputGroup's addons and inner input).
export const controlSizeVars =
  "[--control-height:var(--control-height-default)] [--control-px:var(--control-px-default)] data-[size=xs]:[--control-height:var(--control-height-xs)] data-[size=xs]:[--control-px:var(--control-px-xs)] data-[size=sm]:[--control-height:var(--control-height-sm)] data-[size=sm]:[--control-px:var(--control-px-sm)] data-[size=md]:[--control-height:var(--control-height-md)] data-[size=md]:[--control-px:var(--control-px-md)] data-[size=lg]:[--control-height:var(--control-height-lg)] data-[size=lg]:[--control-px:var(--control-px-lg)]";

// Height and corner radius. Side padding is left to each control, which reads
// `--control-px` where its own layout needs it.
export const controlSizeClasses = `${controlSizeVars} h-(--control-height) data-[size=lg]:rounded-control-lg`;

// iOS Safari zooms the page when a field under 16px gets focus, so input-like controls
// (input, textarea, select triggers, combobox and command inputs) use 16px text on a
// touch screen. A fine pointer keeps each control's own size. React components only.
export const controlTouchTextClasses = "pointer-coarse:text-base";
