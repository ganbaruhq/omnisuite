import { describe, expect, it } from "vite-plus/test";
import { defineTable } from "../config.ts";
import { sanitizeFilters, sanitizeValue } from "./sanitize.ts";

const table = defineTable({
  columns: [{ id: "name", label: "Name", cell: (row: { name: string }) => row.name }],
  filters: [
    { kind: "text", name: "topic", label: "Topic" },
    { kind: "text", name: "context", label: "Context", operator: "eq", default: "all" },
    {
      kind: "options",
      name: "channel",
      label: "Channel",
      max: 2,
      options: [
        { value: "email", label: "Email" },
        { value: "sms", label: "SMS" },
        { value: "push", label: "Push" },
      ],
    },
    {
      kind: "options",
      name: "status",
      label: "Status",
      default: ["sent"],
      options: [
        { value: "sent", label: "Sent" },
        { value: "failed", label: "Failed" },
      ],
    },
  ],
});
const [topic, context, channel, status] = table.filters;

describe("sanitizeValue: text", () => {
  it("trims the text", () => {
    expect(sanitizeValue(topic, "  billing  ")).toBe("billing");
  });

  it("leaves blank or non-string text unset", () => {
    expect(sanitizeValue(topic, "   ")).toBeUndefined();
    expect(sanitizeValue(topic, 42)).toBeUndefined();
    expect(sanitizeValue(topic, undefined)).toBeUndefined();
  });

  it("falls back to the default instead of unset", () => {
    expect(sanitizeValue(context, " ")).toBe("all");
    expect(sanitizeValue(context, "orders")).toBe("orders");
  });
});

describe("sanitizeValue: fixed options", () => {
  it("drops unknown values and de-duplicates, keeping the order given", () => {
    expect(sanitizeValue(channel, ["sms", "fax", "sms", "email"])).toEqual(["sms", "email"]);
  });

  it("honours max", () => {
    expect(sanitizeValue(channel, ["email", "sms", "push"])).toEqual(["email", "sms"]);
  });

  it("accepts a single bare value", () => {
    expect(sanitizeValue(channel, "push")).toEqual(["push"]);
  });

  it("leaves nothing usable unset, or at the default", () => {
    expect(sanitizeValue(channel, ["fax", 3, null])).toBeUndefined();
    expect(sanitizeValue(channel, [])).toBeUndefined();
    expect(sanitizeValue(channel, { email: true })).toBeUndefined();
    expect(sanitizeValue(status, ["fax"])).toEqual(["sent"]);
  });
});

describe("sanitizeFilters", () => {
  it("keeps declared fields only, with defaults filled in", () => {
    expect(
      sanitizeFilters(table, { topic: " a ", channel: ["sms"], unknown: "x", status: "failed" }),
    ).toEqual({ topic: "a", context: "all", channel: ["sms"], status: ["failed"] });
  });

  it("gives the defaults for anything that is not an object", () => {
    const defaults = { context: "all", status: ["sent"] };
    expect(sanitizeFilters(table, "junk")).toEqual(defaults);
    expect(sanitizeFilters(table, ["topic"])).toEqual(defaults);
    expect(sanitizeFilters(table, null)).toEqual(defaults);
  });
});
