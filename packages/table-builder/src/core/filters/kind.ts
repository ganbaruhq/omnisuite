import type { Field } from "@react-querybuilder/core";
import type { MessageResolver } from "../message.ts";
import type { FilterSourceOf } from "./sources.ts";
import type { FilterField, FilterFieldBase, FilterOperator } from "./types.ts";

/** A chip's value text, and the tooltip it needs when that text is a bare value. */
export interface ChipLabel {
  readonly text: string;
  readonly tooltip?: string;
}

/** What a chip's label may read besides its field and value: the text, and the bar's data. */
export interface LabelContext extends MessageResolver {
  /** The data the page loads for `field`, or `undefined` when it passed none. */
  source<F extends FilterField>(field: F): FilterSourceOf<F> | undefined;
  /** The label remembered for a value picked in the bar, while the bar is mounted. */
  recall(field: string, value: string): string | undefined;
}

/**
 * One filter kind's behaviour. Core code reaches a kind only through the registry, so a new kind
 * is one file plus one registry entry.
 */
export interface FilterKind<F extends FilterFieldBase, V> {
  /** The operators a field of this kind may choose. The first is the chip's default. */
  readonly operators: readonly [FilterOperator, ...FilterOperator[]];
  /** The operator a field gets when it names none, where that depends on the field. */
  defaultOperator?(field: F): FilterOperator;
  /** Typed text: the URL is written after a debounce rather than at once. */
  readonly debounceUrl?: boolean;
  /**
   * A value from the URL or an editor, cleaned up, or `undefined` when nothing usable is left.
   * It never throws.
   */
  sanitize(field: F, raw: unknown): V | undefined;
  /** The value as the `filters` URL object holds it. */
  encode(field: F, value: V): unknown;
  /** The chip's text for a set value, or the text with its tooltip. */
  label(field: F, value: V, context: LabelContext): string | ChipLabel;
  /** What react-querybuilder's `Field` needs beyond the name, label and operators. */
  queryField?(field: F, messages: MessageResolver): Partial<Field>;
}
