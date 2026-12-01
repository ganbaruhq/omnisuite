import { mergeConfig } from "vite-plus";
import base from "./vite.config.mjs";
import { fileURLToPath } from "node:url";
export default mergeConfig(base, {
  ssr: { noExternal: true },
  build: {
    ssr: fileURLToPath(new URL("./core.mjs", import.meta.url)),
    outDir: "/tmp/bench/time-grid-core-dist",
    rollupOptions: { output: { entryFileNames: "core.mjs" } },
  },
});
