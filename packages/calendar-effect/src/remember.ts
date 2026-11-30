/**
 * Keeps the last result made for an owner and gives it again while the parts it was made from
 * are the same ones, so a view drawn again for a pointer move does not lay its events out
 * again. Held weakly: the result goes when the owner does.
 */
export function remembering<T>() {
  const last = new WeakMap<object, { readonly parts: readonly unknown[]; readonly value: T }>();
  return (owner: object, parts: readonly unknown[], make: () => T): T => {
    const kept = last.get(owner);
    if (
      kept &&
      kept.parts.length === parts.length &&
      kept.parts.every((part, at) => Object.is(part, parts[at]))
    )
      return kept.value;
    const value = make();
    last.set(owner, { parts, value });
    return value;
  };
}
