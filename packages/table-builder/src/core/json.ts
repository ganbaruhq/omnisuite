/** Whether two values serialize to the same JSON, as the URL would hold them. */
export const sameJson = (a: unknown, b: unknown): boolean =>
  JSON.stringify(a) === JSON.stringify(b);
