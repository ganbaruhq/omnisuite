import type { Meta, StoryObj } from "@storybook/react-vite";
import { BrowserHost } from "@effect/ui/html";
import { tabsDemo } from "./tabs";
import { EffectMount } from "./effect-mount";
import { verifyMount } from "./verify-mount";
const meta = {
  title: "Effect/Components/Tabs",
  component: EffectMount,
  play: verifyMount,
  args: { mount: (element) => BrowserHost.mount(tabsDemo("Default"), {}, element) },
} satisfies Meta<typeof EffectMount>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {
  args: { mount: (element) => BrowserHost.mount(tabsDemo("Default"), {}, element) },
};
export const Line: Story = {
  args: { mount: (element) => BrowserHost.mount(tabsDemo("Line"), {}, element) },
};
export const Vertical: Story = {
  args: { mount: (element) => BrowserHost.mount(tabsDemo("Vertical"), {}, element) },
};
export const Disabled: Story = {
  args: { mount: (element) => BrowserHost.mount(tabsDemo("Disabled"), {}, element) },
};
export const Sizes: Story = {
  args: { mount: (element) => BrowserHost.mount(tabsDemo("Sizes"), {}, element) },
};
