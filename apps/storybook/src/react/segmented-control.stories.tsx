import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  SegmentedControl,
  SegmentedControlItem,
  SegmentedRadio,
  SegmentedRadioGroup,
} from "@omnisuite/ui/components/segmented-control";
const items = [
  { value: "month", label: "Month" },
  { value: "week", label: "Week" },
  { value: "list", label: "List" },
];
const draw = (
  size: "xs" | "sm" | "default" | "md" | "lg" = "default",
  disabled: string | undefined = undefined,
) => (
  <SegmentedRadioGroup key={size} size={size} defaultValue="month" aria-label="Calendar view">
    {items.map((item) => (
      <SegmentedRadio key={item.value} value={item.value} disabled={item.value === disabled}>
        {item.label}
      </SegmentedRadio>
    ))}
  </SegmentedRadioGroup>
);
const meta = { title: "React/Form/Segmented control" } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { render: () => draw() };
export const Disabled: Story = { render: () => draw("default", "list") };
export const Sizes: Story = {
  render: () => (
    <div className="grid gap-3">
      {(["xs", "sm", "default", "md", "lg"] as const).map((size) => draw(size))}
    </div>
  ),
};
export const Navigation: Story = {
  render: () => (
    <SegmentedControl aria-label="Workspace sections" render={<nav />}>
      <SegmentedControlItem render={<a aria-current="page" href="#overview" />}>
        Overview
      </SegmentedControlItem>
      <SegmentedControlItem render={<a href="#activity" />}>Activity</SegmentedControlItem>
      <SegmentedControlItem render={<a href="#members" />}>Members</SegmentedControlItem>
    </SegmentedControl>
  ),
};
