import { defineConfig } from "vite-plus";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const here = fileURLToPath(new URL(".", import.meta.url));
const coreRequire = createRequire(
  new URL("../../../../packages/calendar-core/package.json", import.meta.url),
);
export default defineConfig({
  root: here,
  plugins: [tailwindcss()],
  resolve: {
    alias: {
      "@omnisuite/calendar-core": fileURLToPath(
        new URL("../../../../packages/calendar-core/src/index.ts", import.meta.url),
      ),
      "temporal-polyfill": coreRequire.resolve("temporal-polyfill"),
    },
  },
  build: { outDir: "/tmp/bench/agenda-dist", emptyOutDir: true, sourcemap: true, minify: false },
  server: { host: "127.0.0.1", port: 4314 },
  preview: { host: "127.0.0.1", port: 4314, strictPort: true },
});
