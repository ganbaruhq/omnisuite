import { defineConfig } from "vite-plus";
import { playwright } from "vite-plus/test/browser-playwright";

// The package's browser tests: what needs a real layout and real pointer events. The node tests
// run from the repository root.
export default defineConfig({
  test: {
    include: ["src/**/*.browser.test.ts"],
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: "chromium" }],
    },
  },
});
