export const sliderClasses =
  "data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full";

export const sliderControlClasses =
  "relative flex w-full touch-none items-center select-none data-disabled:opacity-50 data-[orientation=vertical]:h-full data-[orientation=vertical]:min-h-40 data-[orientation=vertical]:w-auto data-[orientation=vertical]:flex-col";

export const sliderTrackClasses =
  "relative grow overflow-hidden rounded-md bg-muted select-none data-[orientation=horizontal]:h-1 data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-1";

export const sliderRangeClasses =
  "bg-primary select-none data-[orientation=horizontal]:h-full data-[orientation=vertical]:w-full";

export const sliderThumbClasses =
  "relative block size-3 shrink-0 rounded-md border border-ring bg-white ring-ring/30 transition-[color,box-shadow] select-none after:absolute after:-inset-2 hover:ring-2 focus-visible:ring-(length:--input-focus-width) focus-visible:ring-input-focus focus-visible:outline-hidden active:ring-2 disabled:pointer-events-none disabled:opacity-50";
