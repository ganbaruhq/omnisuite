import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { Button } from "@omnisuite/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@omnisuite/ui/components/card";
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxList,
} from "@omnisuite/ui/components/combobox";
import { FancyButton } from "@omnisuite/ui/components/fancy-button";
import { Field, FieldLabel } from "@omnisuite/ui/components/field";
import { Input } from "@omnisuite/ui/components/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@omnisuite/ui/components/input-group";
import { NativeSelect } from "@omnisuite/ui/components/native-select";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@omnisuite/ui/components/select";
import { Toggle } from "@omnisuite/ui/components/toggle";
import type { ControlSize } from "@omnisuite/ui/lib/recipes/control";

const sizes = ["xs", "sm", "default", "md", "lg"] as const satisfies readonly ControlSize[];
const paddingBySize = { xs: 8, sm: 8, default: 10, md: 12, lg: 14 };
const defaultHeights = { xs: 24, sm: 28, default: 32, md: 36, lg: 40 };
const maiaHeights = { ...defaultHeights, default: 36, md: 40, lg: 44 };
const items = [{ value: "design", label: "Design" }];

function ThemePreview({ theme }: { theme?: "flat" | "maia" }) {
  return (
    <section data-theme={theme}>
      <Card>
        <CardHeader>
          <CardTitle>Workspace settings</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <Field>
            <FieldLabel htmlFor="theme-workspace">Workspace</FieldLabel>
            <Input id="theme-workspace" defaultValue="Design" className="max-w-64" />
          </Field>
          {sizes.map((size) => (
            <div key={size}>
              <h3 className="mb-2 text-sm font-medium">{size}</h3>
              <div role="group" aria-label={size} className="flex flex-wrap items-center gap-2">
                <Button size={size}>Save</Button>
                <FancyButton size={size} variant="outline">
                  Preview
                </FancyButton>
                <Toggle size={size} variant="outline">
                  Pinned
                </Toggle>
                <Input size={size} aria-label="Name" defaultValue="Design" className="w-28" />
                <Select items={items} defaultValue="design">
                  <SelectTrigger size={size} aria-label="Team">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="design">Design</SelectItem>
                  </SelectContent>
                </Select>
                <NativeSelect size={size} aria-label="Default team">
                  <option>Design</option>
                </NativeSelect>
                <InputGroup size={size} aria-label="Email address" className="w-32">
                  <InputGroupInput aria-label="Email" defaultValue="design" />
                  <InputGroupAddon align="inline-end">@</InputGroupAddon>
                </InputGroup>
                <Combobox items={items} defaultValue="design">
                  <ComboboxInput size={size} aria-label="Owner" className="w-32" />
                  <ComboboxContent>
                    <ComboboxList />
                  </ComboboxContent>
                </Combobox>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </section>
  );
}

const meta = {
  title: "React/Components/Structural presets",
  component: ThemePreview,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

function verifyLayout(
  heights: Record<ControlSize, number>,
  fancyPaddingOffset: (size: ControlSize) => number,
  cardPadding: number,
  cardRadius: number,
  fieldGap: number,
  radius: (size: ControlSize) => number,
): NonNullable<Story["play"]> {
  return async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const card = canvas.getByText("Workspace settings").closest('[data-slot="card"]');
    if (!card) throw new Error("Missing card");
    await expect(getComputedStyle(card).paddingTop).toBe(`${cardPadding}px`);
    await expect(getComputedStyle(card).borderTopLeftRadius).toBe(`${cardRadius}px`);
    const field = canvas
      .getByLabelText("Workspace", { selector: "input" })
      .closest('[data-slot="field"]');
    if (!field) throw new Error("Missing field");
    await expect(getComputedStyle(field).gap).toBe(`${fieldGap}px`);

    for (const size of sizes) {
      const row = within(canvas.getByRole("group", { name: size }));
      const combobox = row
        .getByRole("combobox", { name: "Owner" })
        .closest('[data-slot="input-group"]');
      if (!combobox) throw new Error("Missing combobox input group");
      const button = row.getByRole("button", { name: "Save" });
      const fancy = row.getByRole("button", { name: "Preview" });
      const toggle = row.getByRole("button", { name: "Pinned" });
      const input = row.getByRole("textbox", { name: "Name" });
      const controls = [
        button,
        fancy,
        toggle,
        input,
        row.getByRole("combobox", { name: "Team" }),
        row.getByRole("combobox", { name: "Default team" }),
        row.getByRole("group", { name: "Email address" }),
        combobox,
      ];

      const padding = paddingBySize[size];
      for (const control of [button, toggle, input]) {
        expect(getComputedStyle(control).paddingLeft).toBe(`${padding}px`);
      }
      expect(getComputedStyle(fancy).paddingLeft).toBe(`${padding + fancyPaddingOffset(size)}px`);

      for (const control of controls) {
        await expect(getComputedStyle(control).height).toBe(`${heights[size]}px`);
        const expectedRadius =
          size === "lg" && control === fancy ? radius("default") : radius(size);
        await expect(getComputedStyle(control).borderTopLeftRadius).toBe(`${expectedRadius}px`);
      }
    }
  };
}

const defaultFancyPadding = (size: ControlSize) => (size === "sm" ? 4 : 2);

export const Default: Story = {
  play: verifyLayout(defaultHeights, defaultFancyPadding, 16, 10, 8, (size) =>
    size === "lg" ? 10 : 8,
  ),
};
export const Flat: Story = {
  args: { theme: "flat" },
  play: verifyLayout(defaultHeights, defaultFancyPadding, 16, 0, 8, () => 0),
};
export const Maia: Story = {
  args: { theme: "maia" },
  play: verifyLayout(
    maiaHeights,
    () => 0,
    24,
    24,
    12,
    () => 9999,
  ),
};
