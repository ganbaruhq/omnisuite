import { describe, expect, it } from "vite-plus/test";
import { lookupChipLabel } from "./lookup-label.ts";

const value = "u-1001";
const loading = "Loading…";

describe("lookupChipLabel", () => {
  it("shows the page's label first when it is ok", () => {
    expect(lookupChipLabel({ status: "ok", label: "Ada" }, "Remembered", value, loading)).toEqual({
      text: "Ada",
    });
  });

  it("falls back to the remembered label when the page has none", () => {
    for (const page of [
      { status: "loading" },
      { status: "failed" },
      { status: "ok" },
      { status: "ok", label: "" },
    ] as const) {
      expect(lookupChipLabel(page, "Remembered", value, loading)).toEqual({ text: "Remembered" });
    }
  });

  it("shows the loading text while the page is loading and nothing is remembered", () => {
    expect(lookupChipLabel({ status: "loading" }, undefined, value, loading)).toEqual({
      text: loading,
    });
  });

  it("shows the bare value, with the full value in a tooltip, as a last resort", () => {
    for (const page of [{ status: "failed" }, { status: "ok" }] as const) {
      expect(lookupChipLabel(page, undefined, value, loading)).toEqual({
        text: value,
        tooltip: value,
      });
    }
  });
});
