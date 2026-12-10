import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "@omnisuite/ui/components/button";
import { Spinner } from "@omnisuite/ui/components/spinner";
import { Text } from "@omnisuite/ui/components/text";

const meta = { title: "React/Components/Spinner" } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { render: () => <Spinner /> };

/** Sized by a class, and coloured by the text around it. */
export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-4 text-muted-foreground">
      <Spinner className="size-3" />
      <Spinner />
      <Spinner className="size-6" />
    </div>
  ),
};

/** Beside text that already says it is loading, the spinner is hidden from assistive tech. */
export const WithText: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-4">
      <Text as="span" variant="secondary" size="sm" className="flex items-center gap-1.5">
        <Spinner aria-hidden="true" />
        Loading rows…
      </Text>
      <Button variant="outline" disabled>
        <Spinner data-icon="inline-start" aria-hidden="true" />
        Saving
      </Button>
    </div>
  ),
};
