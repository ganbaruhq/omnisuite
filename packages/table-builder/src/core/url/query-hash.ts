import type { RuleGroupType } from "@react-querybuilder/core";

function isGroup(value: unknown): value is RuleGroupType {
  if (
    !value ||
    typeof value !== "object" ||
    !("combinator" in value) ||
    (value.combinator !== "and" && value.combinator !== "or") ||
    !("rules" in value) ||
    !Array.isArray(value.rules)
  )
    return false;
  return value.rules.every((item: unknown) => {
    if (!item || typeof item !== "object") return false;
    if ("rules" in item) return isGroup(item);
    return (
      "field" in item &&
      typeof item.field === "string" &&
      "operator" in item &&
      typeof item.operator === "string" &&
      "value" in item
    );
  });
}

/** Encode a query builder draft independently of the table's ordinary search parameters. */
export function stringifyQueryHash(query: RuleGroupType): string {
  const bytes = new TextEncoder().encode(JSON.stringify(query));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return "#query=" + btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

export function parseQueryHash(hash: string): RuleGroupType | undefined {
  const encoded = new URLSearchParams(hash.replace(/^#/, "")).get("query");
  if (!encoded || !/^[\w-]+$/.test(encoded)) return undefined;
  try {
    const binary = atob(encoded.replaceAll("-", "+").replaceAll("_", "/"));
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const query: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    return isGroup(query) ? query : undefined;
  } catch {
    return undefined;
  }
}
