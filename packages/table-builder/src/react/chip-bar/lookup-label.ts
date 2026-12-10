import type { LookupLabel } from "../../core/filters/kinds/lookup.ts";

/** A chip's value text, and the tooltip it needs when that text is a bare value. */
export interface ChipLabel {
  readonly text: string;
  readonly tooltip?: string;
}

/**
 * A lookup chip's text, in order: the page's label when it is `ok`, the label remembered from a
 * pick, the loading text while the page's label loads, then the bare value with a tooltip.
 */
export function lookupChipLabel(
  page: LookupLabel,
  remembered: string | undefined,
  value: string,
  loadingText: string,
): ChipLabel {
  if (page.status === "ok" && page.label) return { text: page.label };
  if (remembered) return { text: remembered };
  if (page.status === "loading") return { text: loadingText };
  return { text: value, tooltip: value };
}
