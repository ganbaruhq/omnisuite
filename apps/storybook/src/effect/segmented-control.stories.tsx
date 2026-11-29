import type { Meta, StoryObj } from "@storybook/react-vite";
import { BrowserHost } from "@effect/ui/html";
import { segmented_controlDemo } from "./segmented-control";
import { EffectMount } from "./effect-mount";
import { verifyMount } from "./verify-mount";
const meta = {
  title: "Effect/Form/Segmented control",
  component: EffectMount,
  play: verifyMount,
  args: { mount: (element) => BrowserHost.mount(segmented_controlDemo("Default"), {}, element) },
} satisfies Meta<typeof EffectMount>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {
  args: { mount: (element) => BrowserHost.mount(segmented_controlDemo("Default"), {}, element) },
};
export const Disabled: Story = {
  args: { mount: (element) => BrowserHost.mount(segmented_controlDemo("Disabled"), {}, element) },
};
export const Sizes: Story = {
  args: { mount: (element) => BrowserHost.mount(segmented_controlDemo("Sizes"), {}, element) },
};
export const Navigation: Story = {
  args: {
    mount: (element) => BrowserHost.mount(segmented_controlDemo("Navigation"), {}, element),
  },
};
