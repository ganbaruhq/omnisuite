import { describe, expect, it } from "vite-plus/test";
import { defineTable } from "../../config.ts";
import { createMessageResolver } from "../../message.ts";
import { KINDS } from "../registry.ts";
import { toFields } from "../rule-group.ts";
import { sanitizeValue } from "../sanitize.ts";
import { isSearchable, type OptionsSource } from "./options.ts";

const table = defineTable({
  columns: [],
  filters: [
    { kind: "options", name: "workflow", label: "Workflow", max: 2 },
    { kind: "options", name: "stage", label: "Stage", searchable: false },
  ],
});
const [workflow, stage] = table.filters;

describe("options loaded through a source", () => {
  it("keeps values it can't check yet, trimmed and de-duplicated, at most max", () => {
    expect(sanitizeValue(workflow, [" w-2 ", "w-1", "w-2", "", 3])).toEqual(["w-2", "w-1"]);
    expect(sanitizeValue(workflow, ["a", "b", "c"])).toEqual(["a", "b"]);
    expect(sanitizeValue(workflow, "w-9")).toEqual(["w-9"]);
    expect(sanitizeValue(workflow, [])).toBeUndefined();
  });

  it("always has a search box", () => {
    expect(isSearchable(workflow)).toBe(true);
    expect(isSearchable(stage)).toBe(true);
  });

  it("labels values by the loaded options once they are in, raw otherwise", () => {
    const withSource = (source: OptionsSource | undefined) => ({
      ...createMessageResolver(),
      source: () => source as never,
      recall: () => undefined,
    });
    const options = [{ value: "w-1", label: "Welcome" }];
    expect(
      KINDS.options.label(workflow, ["w-1", "w-2"], withSource({ status: "ok", options })),
    ).toBe("Welcome +1");
    expect(KINDS.options.label(workflow, ["w-1"], withSource({ status: "loading", options }))).toBe(
      "w-1",
    );
    expect(KINDS.options.label(workflow, ["w-1"], withSource(undefined))).toBe("w-1");
  });

  it("declares no fixed values to react-querybuilder", () => {
    expect(toFields(table, createMessageResolver())[0]).toEqual({
      name: "workflow",
      label: "Workflow",
      operators: [{ name: "in", label: "in" }],
    });
  });
});
