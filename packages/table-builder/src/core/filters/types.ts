import type { Message } from "../message.ts";

/** The public operator names. `/core` maps them to react-querybuilder's own. */
export type FilterOperator = "like" | "eq" | "in" | "between";

/** What every filter field declares. Each kind narrows `kind`, `operator` and `default`. */
export interface FilterFieldBase<Kind extends string = string> {
  readonly kind: Kind;
  /** The key in the `filters` URL object and in `FilterValues`. */
  readonly name: string;
  readonly label: Message;
  /** The column this field filters, when it filters one. */
  readonly column?: string;
  /** Another operator from the kind's list; the kind's first one otherwise. */
  readonly operator?: FilterOperator;
  /** A field with a default is never empty: it has no ×, and reset returns to it. */
  readonly default?: unknown;
}

/**
 * Each kind's field type, by kind name. A kind file adds itself by module augmentation:
 *
 *     declare module "../types.ts" {
 *       interface FilterKindMap { dateRange: DateRangeField }
 *       interface FilterValueMap<F> { dateRange: DateRangeValue }
 *     }
 */
// oxlint-disable-next-line typescript/no-empty-interface, typescript/no-empty-object-type -- augmented by each kind
export interface FilterKindMap {}

/** Each kind's value type, by kind name, for the declared field `F` (so it can narrow on it). */
// oxlint-disable-next-line typescript/no-empty-interface, typescript/no-empty-object-type, no-unused-vars -- augmented by each kind
export interface FilterValueMap<F> {}

export type FilterKindName = keyof FilterKindMap;

/** A filter field of any registered kind. */
export type FilterField = FilterKindMap[FilterKindName];

/** The value a set field holds. */
export type FilterValueOf<F> = F extends {
  readonly kind: infer K extends keyof FilterValueMap<F>;
}
  ? FilterValueMap<F>[K]
  : never;

type FieldsOf<C> = C extends { readonly filters: readonly (infer F)[] } ? F : never;
type HasDefault<F> = F extends { readonly default: NonNullable<unknown> } ? true : false;
type Simplify<T> = { [K in keyof T]: T[K] } & {};

/**
 * The filter set a table holds, inferred from its config: one key per field, optional unless the
 * field has a default.
 */
export type FilterValues<C> = Simplify<
  {
    readonly [
      F in FieldsOf<C> as HasDefault<F> extends true
        ? F extends { readonly name: infer N extends string }
          ? N
          : never
        : never
    ]: FilterValueOf<F>;
  } & {
    readonly [
      F in FieldsOf<C> as HasDefault<F> extends true
        ? never
        : F extends { readonly name: infer N extends string }
          ? N
          : never
    ]?: FilterValueOf<F>;
  }
>;
