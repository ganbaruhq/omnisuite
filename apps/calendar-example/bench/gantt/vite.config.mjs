import { defineConfig } from "vite-plus";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const root = fileURLToPath(new URL(".", import.meta.url));
const core = fileURLToPath(new URL("../../../../packages/calendar-core/", import.meta.url));
const req = createRequire(core + "package.json");
export default defineConfig({
  root,
  plugins: [tailwindcss()],
  resolve: {
    dedupe: ["effect", "@effect/ui"],
    alias: {
      "@omnisuite/calendar-core": core + "src/index.ts",
      "temporal-polyfill": req.resolve("temporal-polyfill"),
    },
  },
  build: { outDir: "/tmp/bench/gantt-dist", emptyOutDir: true, sourcemap: true, minify: false },
});
