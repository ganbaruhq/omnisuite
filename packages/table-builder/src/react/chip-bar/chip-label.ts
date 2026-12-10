import type { ChipLabel } from "../../core/filters/kind.ts";
import { kindOf } from "../../core/filters/registry.ts";
import type { FilterField } from "../../core/filters/types.ts";
import { useLabelMemory } from "../label-memory.tsx";
import { useMessages } from "../provider.tsx";
import { useFieldSources } from "./sources.tsx";

/**
 * A set field's chip text, from its kind: the value, or the first option's label then "+N" (raw
 * until a loaded list is in). A lookup shows the page's label, the remembered one, the loading
 * text, or the bare value with a tooltip, in that order.
 */
export function useChipLabel(field: FilterField, value: unknown): ChipLabel {
  const messages = useMessages();
  const sources = useFieldSources();
  const memory = useLabelMemory();
  const label = kindOf(field).label(field, value, {
    ...messages,
    source: sources.of,
    recall: memory.recall,
  });
  return typeof label === "string" ? { text: label } : label;
}
