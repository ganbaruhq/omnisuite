import type { Meta, StoryObj } from "@storybook/react-vite";
import { Toolbar } from "@omnisuite/ui/components/toolbar";
import { Button } from "@omnisuite/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@omnisuite/ui/components/dropdown-menu";
import { expect, userEvent, waitFor, within } from "storybook/test";

const meta = { title: "React/Components/Toolbar" } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {
  render: () => (
    <Toolbar aria-label="Collection actions">
      <Button variant="ghost" disabled={false}>
        Refresh
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" />}>Sort</DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem>Name</DropdownMenuItem>
          <DropdownMenuItem>Last updated</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Button variant="ghost" disabled>
        Archive
      </Button>
    </Toolbar>
  ),
  // The open menu sits beside its trigger, inside the toolbar, yet keeps its own corners, shadow
  // and borders: the toolbar squares and flattens only its segments.
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Sort" }));
    const menu = await within(canvasElement.ownerDocument.body).findByRole("menu");
    await waitFor(() => {
      const style = getComputedStyle(menu);
      expect(Number.parseFloat(style.borderTopLeftRadius)).toBeGreaterThan(0);
      expect(style.boxShadow).not.toBe("none");
      expect(style.borderLeftWidth).toBe("0px");
    });
  },
};
export const Disabled: Story = {
  render: () => (
    <Toolbar aria-label="Collection actions">
      <Button variant="ghost" disabled={true}>
        Refresh
      </Button>
      <Button variant="ghost" disabled>
        Archive
      </Button>
    </Toolbar>
  ),
};
