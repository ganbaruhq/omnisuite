import * as React from "react";
import { cn } from "cn";
import { controlTouchTextClasses } from "@omnisuite/ui/lib/recipes/control";
import {
  textareaClasses,
  textareaControlClasses,
  textareaFooterClasses,
  textareaGridClasses,
  textareaLayerClasses,
  textareaResizeHandleClasses,
  textareaResizerClasses,
  textareaRootClasses,
} from "@omnisuite/ui/lib/recipes/textarea";

type TextareaProps = React.ComponentProps<"textarea"> & {
  /** Renders the plain non-resizable `<textarea>` without the resize wrapper and handle. */
  simple?: boolean;
  /** Extra classes for the outer wrapper when `simple` is not set. */
  containerClassName?: string;
  /** Optional footer content (such as a character counter) placed beside the resize handle. */
  footer?: React.ReactNode;
};

function TextareaResizeHandle() {
  return (
    <div
      data-slot="textarea-resize-handle"
      aria-hidden="true"
      className={textareaResizeHandleClasses}
    >
      <svg
        width="12"
        height="12"
        viewBox="0 0 12 12"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M9.11111 2L2 9.11111M10 6.44444L6.44444 10" className="stroke-muted-foreground" />
      </svg>
    </div>
  );
}

function Textarea({ className, simple, containerClassName, footer, ...props }: TextareaProps) {
  if (simple) {
    return (
      <textarea
        data-slot="textarea"
        className={cn(textareaClasses, controlTouchTextClasses, className)}
        {...props}
      />
    );
  }

  return (
    <div data-slot="textarea-root" className={cn(textareaRootClasses, containerClassName)}>
      <div className={textareaGridClasses}>
        <div className={textareaLayerClasses}>
          <textarea
            data-slot="textarea"
            className={cn(textareaControlClasses, controlTouchTextClasses, className)}
            {...props}
          />
          <div data-slot="textarea-footer" className={textareaFooterClasses}>
            {footer}
            <TextareaResizeHandle />
          </div>
        </div>
        <div aria-hidden="true" className={textareaResizerClasses} />
      </div>
    </div>
  );
}

export { Textarea, type TextareaProps };
