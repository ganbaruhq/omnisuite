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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@omnisuite/ui/components/select";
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
const statuses = [
  { value: "active", label: "Active" },
  { value: "archived", label: "Archived" },
];
export const MultipleSelect: Story = {
  render: () => (
    <ButtonGroup>
      <ButtonGroupText aria-hidden="true">Status</ButtonGroupText>
      <Select multiple items={statuses}>
        <SelectTrigger aria-label="Status">
          <SelectValue placeholder="All" />
        </SelectTrigger>
        <SelectContent align="start" alignItemWithTrigger={false}>
          {statuses.map((status) => (
            <SelectItem key={status.value} value={status.value}>
              {status.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </ButtonGroup>
  ),
  // What the select renders after its trigger is not a segment, so the trigger keeps its rounded
  // right end: the popup hovering pre-renders hidden, and a hidden input per picked value.
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole("combobox", { name: "Status" });
    const group = trigger.parentElement!;
    const expectRoundedEnd = () =>
      expect(Number.parseFloat(getComputedStyle(trigger).borderTopRightRadius)).toBeGreaterThan(0);

    await userEvent.hover(trigger);
    await waitFor(() =>
      expect(group.querySelector("[data-slot=select-content][hidden]")).not.toBeNull(),
    );
    expectRoundedEnd();

    await userEvent.click(trigger);
    await userEvent.click(await within(group).findByRole("option", { name: "Active" }));
    await waitFor(() => expect(group.querySelector("input[type=hidden]")).not.toBeNull());
    expectRoundedEnd();
    await userEvent.keyboard("{Escape}");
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
