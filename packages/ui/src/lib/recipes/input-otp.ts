export const inputOTPContainerClasses = "cn-input-otp flex items-center";

export const inputOTPClasses = "disabled:cursor-not-allowed";

export const inputOTPGroupClasses =
  "flex items-center rounded-md has-aria-invalid:border-destructive has-aria-invalid:ring-2 has-aria-invalid:ring-destructive/20 dark:has-aria-invalid:ring-destructive/40";

export const inputOTPSlotClasses =
  "relative flex size-7 items-center justify-center border-y border-r border-input bg-field shadow-2xs text-xs/relaxed transition-all outline-none in-[.cn-input-otp:has(:disabled)]:bg-field-disabled in-[.cn-input-otp:has(:disabled)]:text-muted-foreground in-[.cn-input-otp:has(:disabled)]:shadow-none first:rounded-l-md first:border-l last:rounded-r-md aria-invalid:border-destructive data-[active=true]:z-10 data-[active=true]:border-ring-neutral data-[active=true]:ring-(length:--input-focus-width) data-[active=true]:ring-input-focus data-[active=true]:aria-invalid:border-destructive data-[active=true]:aria-invalid:ring-destructive/20 dark:data-[active=true]:aria-invalid:ring-destructive/40";

export const inputOTPSeparatorClasses = "flex items-center [&_svg:not([class*='size-'])]:size-4";

export const inputOTPCaretContainerClasses =
  "pointer-events-none absolute inset-0 flex items-center justify-center";

export const inputOTPCaretClasses = "h-4 w-px animate-caret-blink bg-foreground duration-1000";
