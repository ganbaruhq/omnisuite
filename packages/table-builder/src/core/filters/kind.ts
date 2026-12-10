import type { Field } from "@react-querybuilder/core";
import type { MessageResolver } from "../message.ts";
import type { FilterFieldBase, FilterOperator } from "./types.ts";

/**
 * One filter kind's behaviour. Core code reaches a kind only through the registry, so a new kind
 * is one file plus one registry entry.
 */
export interface FilterKind<F extends FilterFieldBase, V> {
  /** The operators a field of this kind may choose. The first is the chip's default. */
  readonly operators: readonly [FilterOperator, ...FilterOperator[]];
  /** Typed text: the URL is written after a debounce rather than at once. */
  readonly debounceUrl?: boolean;
  /**
   * A value from the URL or an editor, cleaned up, or `undefined` when nothing usable is left.
   * It never throws.
   */
  sanitize(field: F, raw: unknown): V | undefined;
  /** The value as the `filters` URL object holds it. */
  encode(field: F, value: V): unknown;
  /** The chip's text for a set value. */
  label(field: F, value: V, messages: MessageResolver): string;
  /** What react-querybuilder's `Field` needs beyond the name, label and operators. */
  queryField?(field: F, messages: MessageResolver): Partial<Field>;
}
