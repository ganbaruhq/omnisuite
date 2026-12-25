import type { Meta, StoryObj } from "@storybook/react-vite";
import type { CSSProperties } from "react";
import { expect } from "storybook/test";
import { FancyButton } from "@omnisuite/ui/components/fancy-button";
const meta = {
  title: "React/Components/Fancy button",
  component: FancyButton,
  args: { children: "Save changes" },
} satisfies Meta<typeof FancyButton>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Variants: Story = {
  render: () => (
    <div className="flex flex-wrap gap-3">
      {(["default", "outline", "secondary", "ghost", "destructive", "link"] as const).map(
        (variant) => (
          <FancyButton key={variant} variant={variant}>
            {variant}
          </FancyButton>
        ),
      )}
    </div>
  ),
};
export const Sizes: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      {(["xs", "sm", "default", "md", "lg"] as const).map((size) => (
        <FancyButton key={size} size={size}>
          {size}
        </FancyButton>
      ))}
    </div>
  ),
};
export const Disabled: Story = { args: { disabled: true } };
export const Pending: Story = { args: { status: "pending" } };
export const ThemeRadius: Story = {
  render: () => (
    <div className="space-y-4">
      {["4px", "24px"].map((radius) => (
        <div
          key={radius}
          className="flex flex-wrap gap-3"
          style={{ "--control-radius": radius } as CSSProperties}
          data-expected-radius={radius}
        >
          {(["default", "outline", "secondary", "ghost", "destructive"] as const).map((variant) => (
            <FancyButton key={variant} variant={variant}>
              {variant}
            </FancyButton>
          ))}
          {(["xs", "sm", "md", "lg", "icon-xs", "icon-sm", "icon", "icon-lg"] as const).map(
            (size) => (
              <FancyButton key={size} size={size} aria-label={size}>
                +
              </FancyButton>
            ),
          )}
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (const group of canvasElement.querySelectorAll<HTMLElement>("[data-expected-radius]")) {
      for (const button of group.querySelectorAll("button")) {
        await expect(getComputedStyle(button).borderTopLeftRadius).toBe(
          group.dataset.expectedRadius,
        );
        const highlight = getComputedStyle(button, "::before");
        if (highlight.content !== "none") {
          await expect(highlight.borderTopLeftRadius).toBe(group.dataset.expectedRadius);
        }
      }
    }
  },
};
