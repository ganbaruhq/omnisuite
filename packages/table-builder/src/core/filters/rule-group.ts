import type { Field, RuleGroupType } from "@react-querybuilder/core";
import type { TableConfig } from "../config.ts";
import type { MessageResolver } from "../message.ts";
import { kindOf } from "./registry.ts";
import { encodeValue, operatorOf, type AnyFilterValues } from "./sanitize.ts";
import type { FilterOperator } from "./types.ts";

/** Our operator names on react-querybuilder's. `RuleGroupType` stays internal to the kit. */
const RQB_OPERATORS: Readonly<Record<FilterOperator, string>> = {
  like: "contains",
  eq: "=",
  in: "in",
  between: "between",
};

/** The set fields as one AND group, in declaration order, for `formatQuery`. */
export function toRuleGroup(config: TableConfig, values: AnyFilterValues): RuleGroupType {
  return {
    combinator: "and",
    rules: (config.filters ?? []).flatMap((field) => {
      const value = encodeValue(field, values[field.name]);
      return value === undefined
        ? []
        : [{ field: field.name, operator: RQB_OPERATORS[operatorOf(field)], value }];
    }),
  };
}

/** The fields as react-querybuilder declares them, for an advanced `<QueryBuilder>`. */
export const toFields = (config: TableConfig, messages: MessageResolver): Field[] =>
  (config.filters ?? []).map((field) => {
    const operator = operatorOf(field);
    return {
      name: field.name,
      label: messages.message(field.label),
      operators: [{ name: RQB_OPERATORS[operator], label: operator }],
      ...kindOf(field).queryField?.(field, messages),
    };
  });
