export type ControlSize = "xs" | "sm" | "default" | "md" | "lg";

// Resolve the selected scale step locally so compound controls can share it with their parts.
export const controlSizeVars =
  "control-default data-[size=xs]:control-xs data-[size=sm]:control-sm data-[size=md]:control-md data-[size=lg]:control-lg";

export const controlShapeClasses = "rounded-[var(--ui-control-radius,var(--control-radius))]";
export const controlBoxClasses = "h-(--ui-control-height) px-(--ui-control-px)";
export const controlSizeClasses = `${controlSizeVars} h-(--ui-control-height) ${controlShapeClasses}`;

export const controlTextClasses = "text-(length:--control-text)/(--control-leading)";
export const controlTextXsClasses = "text-(length:--control-text-xs)/(--control-leading-xs)";
export const controlFieldTextClasses =
  "text-(length:--control-field-text)/(--control-field-leading)";
