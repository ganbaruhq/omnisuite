import { defineConfig } from "vite-plus";
import tailwindcss from "@tailwindcss/vite";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const coreRequire = createRequire(
  new URL("../../../../packages/calendar-core/package.json", import.meta.url),
);
const root = fileURLToPath(new URL(".", import.meta.url));
export default defineConfig(({ mode }) => ({
  root,
  plugins: mode === "core" ? [] : [tailwindcss()],
  resolve: {
    alias: {
      "@omnisuite/calendar-core": fileURLToPath(
        new URL("../../../../packages/calendar-core/src/index.ts", import.meta.url),
      ),
      "temporal-polyfill": coreRequire.resolve("temporal-polyfill"),
    },
  },
  ssr: { noExternal: true },
  build: {
    outDir: mode === "core" ? "/tmp/bench/day-grid-node" : "/tmp/bench/day-grid-dist",
    emptyOutDir: true,
    sourcemap: true,
    minify: mode !== "core",
    ...(mode === "core"
      ? { ssr: root + "core.mjs", rollupOptions: { output: { entryFileNames: "core.mjs" } } }
      : {}),
  },
}));
