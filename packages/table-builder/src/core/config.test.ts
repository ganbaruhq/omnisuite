import { describe, expect, expectTypeOf, it } from "vite-plus/test";
import { defineTable } from "./config.ts";
import type { FilterValues } from "./filters/types.ts";

describe("defineTable", () => {
  it("infers the filter set: a field with a default is required, the rest optional", () => {
    const config = defineTable({
      columns: [],
      filters: [
        { kind: "text", name: "topic", label: "Topic" },
        {
          kind: "options",
          name: "channel",
          label: "Channel",
          options: [
            { value: "email", label: "Email" },
            { value: "sms", label: "SMS" },
          ],
        },
        {
          kind: "options",
          name: "status",
          label: "Status",
          default: ["sent"],
          options: [{ value: "sent", label: "Sent" }],
        },
      ],
    });
    expectTypeOf<FilterValues<typeof config>>().toEqualTypeOf<{
      readonly status: readonly "sent"[];
      readonly topic?: string;
      readonly channel?: readonly ("email" | "sms")[];
    }>();
  });

  it("rejects a duplicate or reserved filter name", () => {
    const text = (name: string) => ({ kind: "text", name, label: name }) as const;
    expect(() => defineTable({ columns: [], filters: [text("a"), text("a")] })).toThrow(
      'Filter name "a" is declared twice',
    );
    expect(() => defineTable({ columns: [], filters: [text("page")] })).toThrow(
      'Filter name "page" is reserved',
    );
  });
});
