import { describe, expect, it } from "vite-plus/test";
import { isShownAt, screenAt } from "./index.ts";

describe("screenAt", () => {
  it.for([
    [320, "sm"],
    [767, "sm"],
    [768, "md"],
    [1023, "md"],
    [1024, "lg"],
    [1920, "lg"],
  ] as const)("a %ipx viewport is %s", ([width, screen]) => {
    expect(screenAt(width)).toBe(screen);
  });
});

describe("isShownAt", () => {
  const column = (minScreen?: "sm" | "md" | "lg") =>
    minScreen === undefined ? { id: "c", label: "C" } : { id: "c", label: "C", minScreen };

  it("shows a column with no narrowest screen everywhere", () => {
    expect(["sm", "md", "lg"].map((s) => isShownAt(column(), s as "sm"))).toEqual([
      true,
      true,
      true,
    ]);
  });

  it("shows a column from its narrowest screen up", () => {
    expect(isShownAt(column("md"), "sm")).toBe(false);
    expect(isShownAt(column("md"), "md")).toBe(true);
    expect(isShownAt(column("md"), "lg")).toBe(true);
    expect(isShownAt(column("lg"), "md")).toBe(false);
    expect(isShownAt(column("lg"), "lg")).toBe(true);
  });
});
