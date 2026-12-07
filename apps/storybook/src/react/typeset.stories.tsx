import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

const meta = { title: "React/Components/Typeset" } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const ProseMeasure: Story = {
  render: () => (
    <div className="w-[min(54rem,90vw)]">
      <article aria-label="Privacy policy" className="typeset typeset-prose">
        <h2>Privacy policy</h2>
        <p>
          Account details help us give you access to your workspace. You can review and update these
          details in your account settings at any time.
        </p>
      </article>
      <article aria-label="Workspace reference" className="typeset mt-6">
        <h2>Workspace reference</h2>
        <p>Workspace owners can invite members and manage their access.</p>
      </article>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const prose = canvas.getByRole("article", { name: "Privacy policy" });
    const fullWidth = canvas.getByRole("article", { name: "Workspace reference" });
    const fullWidthSize = fullWidth.getBoundingClientRect().width;

    await expect(getComputedStyle(fullWidth).maxInlineSize).toBe("none");
    const measure = Number.parseFloat(getComputedStyle(prose).maxInlineSize);
    await expect(prose.getBoundingClientRect().width).toBeCloseTo(
      Math.min(fullWidthSize, measure),
      0,
    );

    const wrapper = prose.parentElement;
    if (!wrapper) throw new Error("Missing prose container");
    wrapper.style.setProperty("--typeset-measure", "160px");
    try {
      await expect(prose.getBoundingClientRect().width).toBeCloseTo(
        Math.min(fullWidthSize, 160),
        0,
      );
      await expect(fullWidth.getBoundingClientRect().width).toBe(fullWidthSize);
    } finally {
      wrapper.style.removeProperty("--typeset-measure");
    }
  },
};
