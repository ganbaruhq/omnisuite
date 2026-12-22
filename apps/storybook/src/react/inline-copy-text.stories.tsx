import type { Meta, StoryObj } from "@storybook/react-vite";
import { InlineCopyText } from "@omnisuite/ui/components/inline-copy-text";
import { Text } from "@omnisuite/ui/components/text";
import { Toaster } from "@omnisuite/ui/components/toast";

const meta = {
  title: "React/Components/Inline copy text",
  decorators: [
    (Story) => (
      <>
        <Story />
        <Toaster />
      </>
    ),
  ],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => <InlineCopyText>org-iam-admin</InlineCopyText>,
};

export const Formatted: Story = {
  render: () => (
    <InlineCopyText value="room_read_all" labels={{ copyAction: "Copy permission code" }}>
      <Text as="code" variant="mono-secondary">
        room_read…
      </Text>
    </InlineCopyText>
  ),
};
