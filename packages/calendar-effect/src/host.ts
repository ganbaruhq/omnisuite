import type { Html } from "@effect/ui/html";

/**
 * A boolean data attribute, present as `"true"` only while `on`.
 */
export const flag = (on: boolean): string | undefined => (on ? "true" : undefined);

/**
 * An event while it is dragged: it keeps its place, faded and grey like a disabled control, under
 * the preview of where it would go, and lets the pointer through to what is under it.
 */
export const draggedOriginal = {
  opacity: "0.5",
  filter: "grayscale(1)",
  pointerEvents: "none",
} as const;

/**
 * Puts a part's declarations on a builder before the consumer's own, so the consumer's win.
 * The merge runs when the element is built, so
 * it also sees a style the consumer chains after the part. `after` goes last, over the
 * consumer's, for what the part must decide whatever the consumer says.
 */
export const withStyle = <B>(builder: B, style: Html.Style, after?: Html.Style): B =>
  (builder as unknown as { forward: (hook: (node: any) => unknown) => B }).forward((node) => {
    const theirs: string | undefined = node.elementAttrs.style;
    const ours = node.style(style);
    const last = after ? node.style(after).elementAttrs.style : undefined;
    const text = [ours.elementAttrs.style, theirs, last].filter(Boolean).join(";");
    return ours.attr("style", text === "" ? undefined : text);
  });
