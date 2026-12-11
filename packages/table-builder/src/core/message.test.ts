import { describe, expect, it } from "vite-plus/test";
import { createMessageResolver, formatMessage } from "./message.ts";

describe("formatMessage", () => {
  it("fills {name} params and leaves unknown ones in place", () => {
    expect(formatMessage("Remove {label} filter ({x})", { label: "Status" })).toBe(
      "Remove Status filter ({x})",
    );
  });
});

describe("createMessageResolver", () => {
  it("ships English defaults for the kit's own text", () => {
    const { text } = createMessageResolver();
    expect(text("table-builder.filter.add")).toBe("Filter");
    expect(text("table-builder.filter.remove", { label: "Status" })).toBe("Remove Status filter");
  });

  it("looks a key up in the translator, then the messages object, then the English defaults", () => {
    const missing: string[] = [];
    const { text } = createMessageResolver({
      translator: {
        locale: "vi",
        t: (key, params) =>
          key === "table-builder.filter.add" ? `Lọc${params ? "!" : ""}` : undefined,
      },
      messages: {
        "table-builder.filter.add": "Never used",
        "table-builder.filter.reset": "Đặt lại",
      },
      onMissing: (key) => missing.push(key),
    });
    expect(text("table-builder.filter.add")).toBe("Lọc");
    expect(text("table-builder.filter.reset")).toBe("Đặt lại");
    expect(text("table-builder.filter.clear")).toBe("Clear filter");
    expect(missing).toEqual(["table-builder.filter.clear"]);
  });

  it("treats a translator that echoes the key as missing", () => {
    const { text } = createMessageResolver({ translator: { locale: "vi", t: (key) => key } });
    expect(text("table-builder.filter.reset")).toBe("Reset");
  });

  it("reports nothing missing when the page supplies no translator or messages", () => {
    const missing: string[] = [];
    const { text } = createMessageResolver({ onMissing: (key) => missing.push(key) });
    text("table-builder.filter.clear");
    expect(missing).toEqual([]);
  });

  it("resolves a declaration message: plain strings as they are, keys with their fallback", () => {
    const missing: string[] = [];
    const { message } = createMessageResolver({
      messages: { "activity.channel": "Kênh {n}" },
      onMissing: (key) => missing.push(key),
    });
    expect(message("Trạng thái")).toBe("Trạng thái");
    expect(message({ key: "activity.channel", params: { n: 2 }, fallback: "Channel" })).toBe(
      "Kênh 2",
    );
    expect(message({ key: "activity.topic", fallback: "Topic {n}", params: { n: 1 } })).toBe(
      "Topic 1",
    );
    expect(missing).toEqual(["activity.topic"]);
  });

  it("reports an unknown kit key and shows the key itself", () => {
    const missing: string[] = [];
    const { text } = createMessageResolver({ onMissing: (key) => missing.push(key) });
    expect(text("table-builder.nope")).toBe("table-builder.nope");
    expect(missing).toEqual(["table-builder.nope"]);
  });

  it("uses the translator's locale, English otherwise", () => {
    expect(createMessageResolver().locale).toBe("en");
    expect(createMessageResolver({ translator: { locale: "vi", t: () => undefined } }).locale).toBe(
      "vi",
    );
  });
});
