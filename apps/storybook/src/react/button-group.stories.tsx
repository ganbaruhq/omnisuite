import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  ButtonGroup,
  ButtonGroupText,
  ButtonGroupSeparator,
} from "@omnisuite/ui/components/button-group";
import { Button } from "@omnisuite/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@omnisuite/ui/components/dropdown-menu";
import { IconChevronDown } from "@tabler/icons-react";
import { expect, userEvent, waitFor, within } from "storybook/test";

const meta = { title: "React/Components/Button group" } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {
  render: () => (
    <ButtonGroup aria-label="Page actions">
      <ButtonGroup>
        <Button variant="outline">Documentation</Button>
      </ButtonGroup>
      <ButtonGroup>
        <Button>Create collection</Button>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button size="icon" aria-label="More create options" />}>
            <IconChevronDown />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem>Import collection</DropdownMenuItem>
            <DropdownMenuItem>Duplicate collection</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </ButtonGroup>
    </ButtonGroup>
  ),
  // The open menu is a sibling of the split button's segments but not a segment: the trigger keeps
  // its rounded right end, and the menu keeps all four corners and its left edge.
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole("button", { name: "More create options" });
    await userEvent.click(trigger);
    const menu = await within(canvasElement.ownerDocument.body).findByRole("menu");
    await waitFor(() => {
      expect(Number.parseFloat(getComputedStyle(trigger).borderTopRightRadius)).toBeGreaterThan(0);
      const style = getComputedStyle(menu);
      expect(Number.parseFloat(style.borderTopLeftRadius)).toBeGreaterThan(0);
      expect(Number.parseFloat(style.borderBottomRightRadius)).toBeGreaterThan(0);
    });
  },
};
export const Vertical: Story = {
  render: () => (
    <ButtonGroup orientation="vertical" aria-label="Page actions">
      <Button variant="outline">Documentation</Button>
      <Button variant="outline">Create collection</Button>
    </ButtonGroup>
  ),
};
export const WithSeparator: Story = {
  render: () => (
    <ButtonGroup aria-label="Zoom">
      <ButtonGroupText>100%</ButtonGroupText>
      <ButtonGroupSeparator />
      <Button variant="outline">Zoom in</Button>
    </ButtonGroup>
  ),
};
