import { formatQuery } from "@react-querybuilder/core";
import { describe, expect, it } from "vite-plus/test";
import { defineTable } from "../config.ts";
import { createMessageResolver } from "../message.ts";
import { toFields, toRuleGroup } from "./rule-group.ts";

const table = defineTable({
  columns: [],
  filters: [
    { kind: "text", name: "topic", label: "Topic" },
    {
      kind: "text",
      name: "context",
      label: { key: "x.context", fallback: "Context" },
      operator: "eq",
    },
    {
      kind: "options",
      name: "channel",
      label: "Channel",
      options: [
        { value: "email", label: "Email" },
        { value: "sms", label: "SMS" },
      ],
    },
  ],
});

describe("toRuleGroup", () => {
  it("joins the set fields with AND, in declaration order, on react-querybuilder operators", () => {
    const query = toRuleGroup(table, { channel: ["sms", "email"], topic: "bill" });
    expect(query).toEqual({
      combinator: "and",
      rules: [
        { field: "topic", operator: "contains", value: "bill" },
        { field: "channel", operator: "in", value: ["sms", "email"] },
      ],
    });
    expect(formatQuery(query, "sql")).toBe("(topic like '%bill%' and channel in ('sms', 'email'))");
  });

  it("maps eq to =", () => {
    expect(toRuleGroup(table, { context: "orders" }).rules).toEqual([
      { field: "context", operator: "=", value: "orders" },
    ]);
  });
});

describe("toFields", () => {
  it("declares each field with its resolved label, operator and options", () => {
    expect(toFields(table, createMessageResolver())).toEqual([
      { name: "topic", label: "Topic", operators: [{ name: "contains", label: "like" }] },
      { name: "context", label: "Context", operators: [{ name: "=", label: "eq" }] },
      {
        name: "channel",
        label: "Channel",
        operators: [{ name: "in", label: "in" }],
        valueEditorType: "multiselect",
        values: [
          { name: "email", label: "Email" },
          { name: "sms", label: "SMS" },
        ],
      },
    ]);
  });
});
