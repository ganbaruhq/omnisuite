import { describe, expect, it } from "vite-plus/test";
import { defineTable } from "../../config.ts";
import { initialState } from "../../state.ts";
import { parseTableSearch, toTableSearch } from "../../url/search.ts";
import { toRuleGroup } from "../rule-group.ts";
import { sanitizeValue } from "../sanitize.ts";

const table = defineTable({
  columns: [],
  filters: [
    { kind: "lookup", name: "recipient", label: "Recipient" },
    {
      kind: "lookup",
      name: "owner",
      label: "Owner",
      isValid: (value: string) => value.startsWith("u-"),
    },
  ],
});
const [recipient, owner] = table.filters;

describe("sanitizeValue: lookup", () => {
  it("keeps any non-blank string, trimmed", () => {
    expect(sanitizeValue(recipient, "  u-1001 ")).toBe("u-1001");
    expect(sanitizeValue(recipient, "anything at all")).toBe("anything at all");
  });

  it("leaves blank or non-string values unset", () => {
    expect(sanitizeValue(recipient, "  ")).toBeUndefined();
    expect(sanitizeValue(recipient, 1001)).toBeUndefined();
    expect(sanitizeValue(recipient, ["u-1001"])).toBeUndefined();
  });

  it("drops a value the field's isValid rejects", () => {
    expect(sanitizeValue(owner, "u-7")).toBe("u-7");
    expect(sanitizeValue(owner, "7")).toBeUndefined();
  });
});

describe("lookup in the URL and the rule group", () => {
  it("round-trips through the filters object as a string", () => {
    const state = parseTableSearch(table, { filters: { recipient: "u-1", owner: "x" } });
    expect(state.filters).toEqual({ recipient: "u-1" });
    expect(toTableSearch(table, state)).toEqual({ filters: { recipient: "u-1" } });
    expect(toTableSearch(table, initialState(table))).toEqual({});
  });

  it("filters with eq by default", () => {
    expect(toRuleGroup(table, { recipient: "u-1" }).rules).toEqual([
      { field: "recipient", operator: "=", value: "u-1" },
    ]);
  });
});

describe("lookup with multiple", () => {
  const many = defineTable({
    columns: [],
    filters: [
      {
        kind: "lookup",
        name: "teachers",
        label: "Teachers",
        multiple: true,
        max: 2,
        isValid: (value: string) => /^\d+$/.test(value),
      },
    ],
  });
  const [teachers] = many.filters;

  it("keeps a de-duplicated list of valid values, at most max", () => {
    expect(sanitizeValue(teachers, [" 1 ", "1", "x", "2", "3"])).toEqual(["1", "2"]);
    expect(sanitizeValue(teachers, "4")).toEqual(["4"]);
    expect(sanitizeValue(teachers, ["", "x"])).toBeUndefined();
  });

  it("round-trips as a list and filters with in", () => {
    const state = parseTableSearch(many, { filters: { teachers: ["1", "2"] } });
    // A multiple field's value is typed as a list.
    const picked: readonly string[] | undefined = state.filters.teachers;
    expect(picked).toEqual(["1", "2"]);
    expect(toTableSearch(many, state)).toEqual({ filters: { teachers: ["1", "2"] } });
    expect(toRuleGroup(many, { teachers: ["1", "2"] }).rules).toEqual([
      { field: "teachers", operator: "in", value: ["1", "2"] },
    ]);
  });
});
