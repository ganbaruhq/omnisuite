const isProduction = typeof process !== "undefined" && process.env.NODE_ENV === "production";
const warned = new Set<string>();

/** A console warning outside production builds, once per key. */
export function devWarn(key: string, message: string): void {
  if (isProduction || warned.has(key)) return;
  warned.add(key);
  console.warn(`[table-builder] ${message}`);
}
