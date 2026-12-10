import type { Message } from "../../message.ts";
import type { FilterKind } from "../kind.ts";
import type { FilterFieldBase } from "../types.ts";

/** Free text. `like` (contains) by default; `eq` for an exact match. */
export interface TextField extends FilterFieldBase<"text"> {
  readonly operator?: "like" | "eq";
  readonly placeholder?: Message;
  readonly default?: string;
}

declare module "../types.ts" {
  interface FilterKindMap {
    text: TextField;
  }
  interface FilterValueMap<F> {
    text: string;
  }
}

export const textKind: FilterKind<TextField, string> = {
  operators: ["like", "eq"],
  debounceUrl: true,
  sanitize: (_field, raw) =>
    typeof raw === "string" && raw.trim() !== "" ? raw.trim() : undefined,
  encode: (_field, value) => value,
  label: (_field, value) => value,
};
