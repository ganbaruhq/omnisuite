// The shared highlight that glides under the targeted row of a list (see `ListHighlight`). It
// sits under the row's content (`-z-1` inside the list root's stacking context), takes the
// row's size and offset from CSS variables, and fades in with `data-visible` and out, one tier
// faster, with `data-closed`. A destructive row
// passes its `data-variant` on, so the highlight takes the destructive tint.
export const listHighlightClasses =
  "pointer-events-none absolute top-0 left-0 -z-1 h-(--list-highlight-height) w-(--list-highlight-width) translate-x-(--list-highlight-x) translate-y-(--list-highlight-y) rounded-md bg-accent opacity-0 transition-[translate,width,height,opacity] duration-moderate ease-out-fluid data-visible:opacity-100 data-[variant=destructive]:bg-destructive/10 motion-reduce:transition-[opacity] dark:data-[variant=destructive]:bg-destructive/20";

// Rows 2px apart where one follows another, so neighbouring rows read as separate under the
// highlight. Separators, group labels and groups keep their own spacing. Rows are menu items
// and options, at any depth (rows inside groups included).
export const listHighlightRowClasses =
  "[&_[role^=menuitem]+[role^=menuitem]]:mt-0.5 [&_[role=option]+[role=option]]:mt-0.5";

// A list root that hosts a ListHighlight: positioned, as the highlight's containing block (a
// popup's own inline `position: fixed` still wins), a stacking context the highlight can sit
// under the rows in, and rows spaced as above.
export const listHighlightRootClasses = `relative isolate ${listHighlightRowClasses}`;

/**
 * A recipe without some of its classes, for React parts that leave the highlight background
 * to ListHighlight while Effect UI keeps the shared recipe. Throws if a class is not there, so
 * a recipe edit can't silently bring the per-row background back.
 */
export function omitClasses(classes: string, omitted: readonly string[]) {
  const tokens = classes.split(" ");
  for (const token of omitted) {
    if (!tokens.includes(token)) throw new Error(`The recipe has no "${token}" to omit`);
  }
  return tokens.filter((token) => !omitted.includes(token)).join(" ");
}
