import { defineConfig } from "vite-plus";
import { playwright } from "vite-plus/test/browser-playwright";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [tailwindcss()],
  // Prebundle the kit with the one `@effect/ui` the calendar uses: found late, it is bundled
  // with a second copy, whose parts reject the calendar's element builders.
  optimizeDeps: {
    include: [
      "@effect/ui",
      "@effect/ui/html",
      "@omnisuite/ui > @effect/ui-kit/RadioGroup",
      "@omnisuite/ui > @effect/ui-kit/Switch",
    ],
  },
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
