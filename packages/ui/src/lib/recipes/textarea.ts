export const textareaClasses =
  "flex field-sizing-content min-h-16 w-full resize-none rounded-control border border-input bg-field shadow-2xs px-2.5 py-2 text-sm transition-[color,background-color,border-color,box-shadow] outline-none placeholder:text-muted-foreground hover:border-input-hover focus-visible:border-ring-neutral focus-visible:ring-(length:--input-focus-width) focus-visible:ring-input-focus disabled:cursor-not-allowed disabled:border-border disabled:bg-field-disabled disabled:text-muted-foreground disabled:shadow-none disabled:placeholder:text-muted-foreground/60 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 md:text-xs/relaxed dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40";

// AlignUI-style vertical resize stack: the invisible `resize-y` layer and the interactive
// textarea layer share one grid cell. Because the front layer ignores pointer events except on
// the `<textarea>`, drags on the custom corner handle hit the browser's native resize grip.
export const textareaRootClasses =
  "group/textarea relative flex w-full flex-col rounded-control border border-input bg-field shadow-2xs transition-[color,background-color,border-color,box-shadow] hover:border-input-hover has-[textarea:focus-visible]:border-ring-neutral has-[textarea:focus-visible]:ring-(length:--input-focus-width) has-[textarea:focus-visible]:ring-input-focus has-[textarea[aria-invalid=true]]:border-destructive has-[textarea[aria-invalid=true]]:ring-2 has-[textarea[aria-invalid=true]]:ring-destructive/20 has-[textarea:disabled]:cursor-not-allowed has-[textarea:disabled]:border-border has-[textarea:disabled]:bg-field-disabled has-[textarea:disabled]:shadow-none dark:has-[textarea[aria-invalid=true]]:ring-destructive/40";

export const textareaGridClasses = "grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)]";

export const textareaLayerClasses =
  "pointer-events-none relative z-10 col-start-1 row-start-1 flex min-h-0 flex-col";

export const textareaControlClasses =
  "pointer-events-auto flex field-sizing-content min-h-12 w-full flex-1 resize-none bg-transparent px-2.5 pt-2 pb-0 text-sm outline-none placeholder:text-muted-foreground focus-visible:outline-none disabled:cursor-not-allowed disabled:text-muted-foreground disabled:placeholder:text-muted-foreground/60 md:text-xs/relaxed";

export const textareaFooterClasses =
  "pointer-events-none flex items-center justify-end gap-1.5 px-1 pb-1";

export const textareaResizerClasses =
  "col-start-1 row-start-1 min-h-full max-h-full resize-y overflow-hidden opacity-0 group-has-[textarea:disabled]/textarea:hidden";

export const textareaResizeHandleClasses =
  "pointer-events-none size-3 shrink-0 cursor-s-resize";
