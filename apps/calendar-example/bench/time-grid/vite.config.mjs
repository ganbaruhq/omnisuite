import { defineConfig } from "vite-plus";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const root = fileURLToPath(new URL(".", import.meta.url));
const core = fileURLToPath(
  new URL("../../../../packages/calendar-core/src/index.ts", import.meta.url),
);
const requireCore = createRequire(
  new URL("../../../../packages/calendar-core/package.json", import.meta.url),
);
export default defineConfig({
  root,
  plugins: [tailwindcss()],
  resolve: {
    alias: {
      "@omnisuite/calendar-core": core,
      "temporal-polyfill": requireCore.resolve("temporal-polyfill"),
    },
    dedupe: ["@effect/ui", "effect"],
  },
  build: { outDir: "/tmp/bench/time-grid-dist", emptyOutDir: true, sourcemap: true, minify: false },
  server: { fs: { allow: [fileURLToPath(new URL("../../../../", import.meta.url))] } },
});
