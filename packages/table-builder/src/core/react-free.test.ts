import { fileURLToPath } from "node:url";
import { build } from "vite";
import { describe, expect, it } from "vite-plus/test";
import { formatQuery } from "./index.ts";

/** Every module the bundler loads for `/core`, dependencies included, before tree-shaking. */
async function coreModuleIds(): Promise<string[]> {
  const ids: string[] = [];
  await build({
    configFile: false,
    logLevel: "silent",
    plugins: [{ name: "record-modules", load: (id) => void ids.push(id.replaceAll("\\", "/")) }],
    build: {
      write: false,
      lib: { entry: fileURLToPath(new URL("./index.ts", import.meta.url)), formats: ["es"] },
    },
  });
  return ids;
}

describe("@omnisuite/table-builder/core", () => {
  it("formats a filter set without React", () => {
    expect(
      formatQuery(
        { combinator: "and", rules: [{ field: "status", operator: "=", value: "active" }] },
        "sql",
      ),
    ).toBe("(status = 'active')");
  });

  it("bundles no React, React DOM or react-querybuilder's React entry", async () => {
    const ids = await coreModuleIds();
    // The check is only meaningful if react-querybuilder's React-free core is in the bundle.
    expect(ids.some((id) => id.includes("/@react-querybuilder/core/"))).toBe(true);
    expect(
      ids.filter((id) =>
        /\/node_modules\/(?:react|react-dom|react-redux|scheduler)\/|\/react-querybuilder\/dist\/react-querybuilder\./.test(
          id,
        ),
      ),
    ).toEqual([]);
  });
});
