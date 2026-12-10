import { defineConfig } from "vite-plus";
import { playwright } from "vite-plus/test/browser-playwright";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import tailwindcss from "@tailwindcss/vite";

const browser = (touch = false) => ({
  enabled: true,
  headless: true,
  // A touch context reports `(pointer: coarse)`, as a phone does. It needs its own page:
  // switching touch emulation off again leaves headless Chromium at `(pointer: none)`.
  provider: playwright(touch ? { contextOptions: { hasTouch: true } } : {}),
  instances: [{ browser: "chromium" as const }],
});

export default defineConfig({
  plugins: [tailwindcss()],
  // Prebundle the catalog before Chromium starts; late kit discovery reloads running tests.
  optimizeDeps: {
    entries: ["src/**/*.stories.tsx", "src/**/*.browser.test.ts"],
    include: [
      "@omnisuite/ui > @ui-sdk/react/combobox",
      "@omnisuite/ui > @ui-sdk/react/avatar",
      "@omnisuite/ui > @ui-sdk/react/button",
      "@omnisuite/ui > @ui-sdk/react/calendar",
      "@omnisuite/ui > @ui-sdk/react/checkbox",
      "@omnisuite/ui > @ui-sdk/react/collapsible",
      "@omnisuite/ui > @ui-sdk/react/dialog",
      "@omnisuite/ui > @ui-sdk/react/drawer",
      "@omnisuite/ui > @ui-sdk/react/input",
      "@omnisuite/ui > @ui-sdk/react/menu",
      "@omnisuite/ui > @ui-sdk/react/primitive",
      "@omnisuite/ui > @ui-sdk/react/popover",
      "@omnisuite/ui > @ui-sdk/react/radio",
      "@omnisuite/ui > @ui-sdk/react/select",
      "@omnisuite/ui > @ui-sdk/react/separator",
      "@omnisuite/ui > @ui-sdk/react/slider",
      "@omnisuite/ui > @ui-sdk/react/switch",
      "@omnisuite/ui > @ui-sdk/react/tabs",
      "@omnisuite/ui > @ui-sdk/react/toast",
      "@omnisuite/ui > @ui-sdk/react/toggle",
      "@omnisuite/ui > @ui-sdk/react/tooltip",
      "@tabler/icons-react",
      "@omnisuite/ui > cmdk",
      "@omnisuite/ui > input-otp",
      "@omnisuite/table-builder > react-querybuilder",
      "@omnisuite/table-builder > @react-querybuilder/core",
      "@omnisuite/table-builder > @tanstack/react-table",
      "@storybook/addon-docs/blocks",
      "storybook/theming",
      "@effect/ui",
      "@effect/ui-kit/Avatar",
      "@effect/ui-kit/Button",
      "@effect/ui-kit/Checkbox",
      "@effect/ui-kit/Collapsible",
      "@effect/ui-kit/Combobox",
      "@effect/ui-kit/Dialog",
      "@effect/ui-kit/Drawer",
      "@effect/ui-kit/Field",
      "@effect/ui-kit/Input",
      "@effect/ui-kit/Menu",
      "@effect/ui-kit/OTPField",
      "@effect/ui-kit/Popover",
      "@effect/ui-kit/RadioGroup",
      "@effect/ui-kit/Select",
      "@effect/ui-kit/Separator",
      "@effect/ui-kit/Slider",
      "@effect/ui-kit/Switch",
      "@effect/ui-kit/Tabs",
      "@effect/ui-kit/Toast",
      "@effect/ui-kit/Toggle",
      "@effect/ui-kit/ToggleGroup",
      "@effect/ui-kit/Toolbar",
      "@effect/ui-kit/Tooltip",
      "@effect/ui/html",
      "storybook/test",
      "react-dom/client",
    ],
  },
  test: {
    projects: [
      {
        extends: true,
        cacheDir: "node_modules/.vite/effect-browser",
        optimizeDeps: { include: ["storybook/test"] },
        test: {
          name: "effect-browser",
          include: ["src/**/*.browser.test.ts"],
          exclude: ["src/**/*.touch.browser.test.ts"],
          browser: browser(),
          setupFiles: [".storybook/vitest.setup.ts"],
        },
      },
      {
        extends: true,
        cacheDir: "node_modules/.vite/touch-browser",
        optimizeDeps: { include: ["storybook/test"] },
        test: {
          name: "touch-browser",
          include: ["src/**/*.touch.browser.test.ts"],
          browser: browser(true),
          setupFiles: [".storybook/vitest.setup.ts"],
        },
      },
      {
        extends: true,
        cacheDir: "node_modules/.vite/storybook",
        plugins: [storybookTest({ configDir: ".storybook" })],
        test: {
          name: "storybook",
          browser: browser(),
          setupFiles: [".storybook/storybook.setup.ts"],
        },
      },
    ],
  },
});
