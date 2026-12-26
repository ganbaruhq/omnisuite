import type { Meta, StoryObj } from "@storybook/react-vite";
import { IconAlertTriangle, IconInfoCircle } from "@tabler/icons-react";
import { Callout } from "@omnisuite/ui/components/callout";

const meta = {
  title: "React/Components/Callout",
  component: Callout,
} satisfies Meta<typeof Callout>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Tones: Story = {
  render: () => (
    <div className="grid max-w-md gap-3">
      <Callout>Built-in roles can't be edited.</Callout>
      <Callout tone="info" icon={<IconInfoCircle />}>
        Sessions on these dates move to the next week.
      </Callout>
      <Callout tone="warning" icon={<IconAlertTriangle />}>
        Three members still hold this role.
      </Callout>
      <Callout tone="destructive" icon={<IconAlertTriangle />}>
        Could not save the changes.
      </Callout>
    </div>
  ),
};
