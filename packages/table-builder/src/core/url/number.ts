/** A URL value as a number: a number as is, or numeric text. Anything else is `undefined`. */
export function numberFrom(raw: unknown): number | undefined {
  const value = typeof raw === "string" && raw.trim() !== "" ? Number(raw) : raw;
  return typeof value === "number" ? value : undefined;
}
