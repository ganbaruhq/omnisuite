import type { FilterField, FilterValueOf } from "../../../core/filters/types.ts";

/** What every field editor gets. The same editor serves a chip and the "add filter" menu. */
export interface EditorProps<F extends FilterField = FilterField> {
  readonly field: F;
  readonly value: FilterValueOf<F> | undefined;
  /** Applies a value at once; `undefined` clears the field. */
  readonly onChange: (value: FilterValueOf<F> | undefined) => void;
  /** Closes the popover. A multi-select never calls it. */
  readonly onDone: () => void;
}
