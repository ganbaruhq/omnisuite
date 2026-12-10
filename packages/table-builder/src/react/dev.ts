// Bundlers replace `process.env.NODE_ENV`; the guard covers a browser that runs the code as is.
declare const process: { readonly env: { readonly NODE_ENV?: string } };

const isProduction = typeof process !== "undefined" && process.env.NODE_ENV === "production";
const warned = new Set<string>();

/** A console warning outside production builds, once per key. */
export function devWarn(key: string, message: string): void {
  if (isProduction || warned.has(key)) return;
  warned.add(key);
  console.warn(`[table-builder] ${message}`);
}
