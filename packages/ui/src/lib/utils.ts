export { cn } from "cn";

/**
 * A class list without some of its classes, such as a shared recipe minus the per-row highlight
 * background a React part leaves to ListHighlight. Throws if a class is not there, so a recipe
 * edit can't silently bring an omitted class back.
 */
export function omitClasses(classes: string, omitted: readonly string[]) {
  const tokens = classes.split(" ");
  for (const token of omitted) {
    if (!tokens.includes(token)) throw new Error(`The recipe has no "${token}" to omit`);
  }
  return tokens.filter((token) => !omitted.includes(token)).join(" ");
}
