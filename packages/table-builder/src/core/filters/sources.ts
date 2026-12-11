import type { FilterField } from "./types.ts";

/** Where data the page loads stands. */
export type SourceStatus = "loading" | "ok" | "failed";

/**
 * The source each kind takes at render, by kind name, for the declared field `F`. A kind whose
 * fields may need data the page loads adds itself by module augmentation:
 *
 *     declare module "../sources.ts" {
 *       interface FilterSourceMap<F> { lookup: LookupSource }
 *     }
 *
 * A kind that never needs one is left out.
 */
// oxlint-disable-next-line typescript/no-empty-interface, typescript/no-empty-object-type, no-unused-vars -- augmented by each kind
export interface FilterSourceMap<F> {}

/** The source a field takes, or `never` when it needs none. */
export type FilterSourceOf<F> = F extends {
  readonly kind: infer K extends keyof FilterSourceMap<F>;
}
  ? FilterSourceMap<F>[K]
  : never;

type FieldsOf<C> = C extends { readonly filters: readonly (infer F)[] } ? F : never;

/**
 * The data a page loads for its table's filters, keyed by field name, inferred from the config:
 * one optional key per field that takes a source. The declaration never fetches.
 */
export type FilterSources<C> = {
  readonly [
    F in FieldsOf<C> as [FilterSourceOf<F>] extends [never]
      ? never
      : F extends { readonly name: infer N extends string }
        ? N
        : never
  ]?: FilterSourceOf<F>;
};

/** Sources before they are typed against one config. */
export type AnyFilterSources = Readonly<Record<string, FilterSourceOf<FilterField> | undefined>>;
