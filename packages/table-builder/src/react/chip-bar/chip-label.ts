import { kindOf } from "../../core/filters/registry.ts";
import type { FilterField } from "../../core/filters/types.ts";
import { useMessages } from "../provider.tsx";

/** A set field's chip text: the value, or the first option's label then "+N". */
export function useChipLabel(field: FilterField, value: unknown): string {
  const messages = useMessages();
  return kindOf(field).label(field, value, messages);
}
