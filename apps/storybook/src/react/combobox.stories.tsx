import { searchOwner } from "./story-interactions";
import { expect, userEvent, waitFor, within } from "storybook/test";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Combobox,
  ComboboxInput,
  ComboboxContent,
  ComboboxList,
  ComboboxEmpty,
  ComboboxChips,
  ComboboxChip,
  ComboboxChipsInput,
  ComboboxValue,
} from "@omnisuite/ui/components/combobox";

const items = [
  { value: "design", label: "Design" },
  { value: "engineering", label: "Engineering" },
  { value: "archived", label: "Archived", disabled: true },
];
const meta = {
  parameters: { docs: { story: { inline: false, height: "320px" } } },
  title: "React/Form/Combobox",
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {
  play: searchOwner,
  render: () => (
    <Combobox
      items={items}
      defaultValue="design"
      defaultOpen={false}
      defaultQuery="Design"
      disabled={false}
    >
      <ComboboxInput aria-label="Owner" className="w-64" showClear aria-invalid={false} />
      <ComboboxContent>
        <ComboboxEmpty>No results found.</ComboboxEmpty>
        <ComboboxList />
      </ComboboxContent>
    </Combobox>
  ),
};
export const Open: Story = {
  render: () => (
    <Combobox
      items={items}
      defaultValue="design"
      defaultOpen={true}
      defaultQuery="Design"
      disabled={false}
    >
      <ComboboxInput aria-label="Owner" className="w-64" showClear aria-invalid={false} />
      <ComboboxContent>
        <ComboboxEmpty>No results found.</ComboboxEmpty>
        <ComboboxList />
      </ComboboxContent>
    </Combobox>
  ),
};
export const Disabled: Story = {
  render: () => (
    <Combobox
      items={items}
      defaultValue="design"
      defaultOpen={false}
      defaultQuery="Design"
      disabled={true}
    >
      <ComboboxInput aria-label="Owner" className="w-64" showClear aria-invalid={false} />
      <ComboboxContent>
        <ComboboxEmpty>No results found.</ComboboxEmpty>
        <ComboboxList />
      </ComboboxContent>
    </Combobox>
  ),
};
export const Invalid: Story = {
  render: () => (
    <Combobox
      items={items}
      defaultValue="design"
      defaultOpen={false}
      defaultQuery="Design"
      disabled={false}
    >
      <ComboboxInput aria-label="Owner" className="w-64" showClear aria-invalid={true} />
      <ComboboxContent>
        <ComboboxEmpty>No results found.</ComboboxEmpty>
        <ComboboxList />
      </ComboboxContent>
    </Combobox>
  ),
};
export const Empty: Story = {
  play: async ({ canvasElement }) => {
    const input = await within(canvasElement).findByRole("combobox", { name: "Owner" });
    await userEvent.clear(input);
    await userEvent.type(input, "No matching owner");
    const body = within(canvasElement.ownerDocument.body);
    await waitFor(() => expect(body.getByText("No results found.")).toBeVisible());
    await expect(body.queryAllByRole("option")).toHaveLength(0);
  },
  render: () => (
    <Combobox
      items={items}
      defaultValue="design"
      defaultOpen={true}
      defaultQuery="No match"
      disabled={false}
    >
      <ComboboxInput aria-label="Owner" className="w-64" showClear aria-invalid={false} />
      <ComboboxContent>
        <ComboboxEmpty>No results found.</ComboboxEmpty>
        <ComboboxList />
      </ComboboxContent>
    </Combobox>
  ),
};
export const Multiple: Story = {
  render: () => (
    <Combobox multiple items={items} defaultValue={["design"]}>
      <ComboboxChips className="w-64">
        <ComboboxValue>
          {({ value }) =>
            (Array.isArray(value)
              ? value.filter((item): item is string => typeof item === "string")
              : []
            ).map((value) => (
              <ComboboxChip key={value} value={value}>
                {items.find((item) => item.value === value)?.label}
              </ComboboxChip>
            ))
          }
        </ComboboxValue>
        <ComboboxChipsInput aria-label="Owner" />
      </ComboboxChips>
      <ComboboxContent>
        <ComboboxEmpty>No results found.</ComboboxEmpty>
        <ComboboxList />
      </ComboboxContent>
    </Combobox>
  ),
};
export const Sizes: Story = {
  render: () => (
    <div className="grid gap-3">
      {(["xs", "sm", "default", "md", "lg"] as const).map((size) => (
        <Combobox key={size} items={items} defaultValue="design">
          <ComboboxInput size={size} aria-label={size} className="w-64" showClear />
          <ComboboxContent>
            <ComboboxList />
          </ComboboxContent>
        </Combobox>
      ))}
    </div>
  ),
};
