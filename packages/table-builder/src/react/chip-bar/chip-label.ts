import { kindOf } from "../../core/filters/registry.ts";
import type { FilterField } from "../../core/filters/types.ts";
import { useLabelMemory } from "../label-memory.tsx";
import { useMessages } from "../provider.tsx";
import { lookupChipLabel, type ChipLabel } from "./lookup-label.ts";
import { useFieldSources } from "./sources.tsx";

export type { ChipLabel } from "./lookup-label.ts";

/**
 * A set field's chip text: the value, or the first option's label then "+N" (raw until a loaded
 * list is in). A lookup shows the page's label, the remembered one, the loading text, or the bare
 * value with a tooltip, in that order.
 */
export function useChipLabel(field: FilterField, value: unknown): ChipLabel {
  const messages = useMessages();
  const sources = useFieldSources();
  const memory = useLabelMemory();
  switch (field.kind) {
    case "lookup": {
      const id = value as string;
      return lookupChipLabel(
        sources.lookup(field).selectedLabel(id),
        memory.recall(field.name, id),
        id,
        messages.text("table-builder.lookup.labelLoading"),
      );
    }
    case "options": {
      const source = sources.options(field);
      const options = source.status === "ok" ? source.options : [];
      return { text: kindOf(field).label({ ...field, options }, value, messages) };
    }
    default:
      return { text: kindOf(field).label(field, value, messages) };
  }
}
