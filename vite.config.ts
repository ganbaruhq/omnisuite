import { defineConfig } from "vite-plus";

/** The packages the typecheck, tests and example import through their built `dist`. */
const packageBuilds = ["@omnisuite/calendar-core#build"];

export default defineConfig({
  // Their own sections, so that checked out inside another repository these tools do not take
  // its configuration, and its ignore patterns, instead.
  lint: {},
  fmt: {},
  test: {
    include: ["packages/**/*.test.ts"],
    // Browser tests run in each package's own Chromium setup, under `test:browser`.
    exclude: ["apps/**", "**/node_modules/**", "**/*.browser.test.ts"],
    passWithNoTests: true,
  },
  run: {
    tasks: {
      lint: {
        command:
          "vp lint && pnpm --filter @omnisuite/ui --filter @omnisuite/table-builder lint && vp fmt --check",
        cache: true,
      },
      typecheck: { command: "pnpm -r typecheck", dependsOn: packageBuilds },
      test: { command: "vp test run", dependsOn: packageBuilds },
      // Both catalogs run in Chromium through Playwright. The calendar example also builds
      // against package exports; Storybook covers React and the workspace Effect sources.
      "test:browser": {
        command:
          "vp run -t @omnisuite/calendar-example#build && pnpm --filter @omnisuite/calendar-effect test:browser && pnpm --filter @omnisuite/calendar-example test:browser && pnpm --filter @omnisuite/storybook test:browser",
      },
    },
  },
});
