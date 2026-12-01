import config from "./vite.config.mjs";
export default {
  ...config,
  plugins: [],
  build: {
    ssr: "./core.mjs",
    outDir: "/tmp/bench/agenda-core",
    emptyOutDir: true,
    minify: false,
    rollupOptions: { output: { entryFileNames: "core.mjs" } },
  },
  ssr: { noExternal: ["temporal-polyfill"] },
};
