import * as React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { Button } from "@omnisuite/ui/components/button";
import { Checkbox } from "@omnisuite/ui/components/checkbox";
import { Input } from "@omnisuite/ui/components/input";
import { InputGroup, InputGroupInput } from "@omnisuite/ui/components/input-group";
import { RadioGroup, RadioGroupItem } from "@omnisuite/ui/components/radio-group";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@omnisuite/ui/components/tabs";

function KeyboardForm() {
  const [submitted, setSubmitted] = React.useState("");
  return (
    <form
      className="flex max-w-sm flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setSubmitted([data.get("name"), data.get("notifications"), data.get("view")].join(","));
      }}
    >
      <Input name="name" aria-label="Name" defaultValue="Workspace" />
      <InputGroup data-testid="search-group">
        <InputGroupInput aria-label="Search" />
      </InputGroup>
      <label className="flex items-center gap-2">
        <Checkbox name="notifications" value="yes" defaultChecked="indeterminate" />
        Notifications
      </label>
      <RadioGroup name="view" defaultValue="list" aria-label="View">
        <RadioGroupItem value="list" aria-label="List" />
        <RadioGroupItem value="grid" aria-label="Grid" />
      </RadioGroup>
      <Tabs defaultValue="general">
        <TabsList aria-label="Settings">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="members">Members</TabsTrigger>
        </TabsList>
        <TabsContent value="general">General settings</TabsContent>
        <TabsContent value="members">Member settings</TabsContent>
      </Tabs>
      <Button type="submit">Save settings</Button>
      <output aria-label="Submitted values">{submitted}</output>
    </form>
  );
}

const meta = {
  title: "React/Form/UI SDK",
  component: KeyboardForm,
} satisfies Meta<typeof KeyboardForm>;
export default meta;
type Story = StoryObj<typeof meta>;

export const KeyboardAndFormValues: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const checkbox = canvas.getByRole("checkbox", { name: "Notifications" });
    await expect(checkbox).toBePartiallyChecked();
    await userEvent.click(checkbox);
    await expect(checkbox).toBeChecked();

    const list = canvas.getByRole("radio", { name: "List" });
    list.focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(canvas.getByRole("radio", { name: "Grid" })).toBeChecked();

    const general = canvas.getByRole("tab", { name: "General" });
    general.focus();
    await userEvent.keyboard("{ArrowRight}");
    const members = canvas.getByRole("tab", { name: "Members" });
    await expect(members).toHaveAttribute("aria-selected", "true");
    await expect(canvas.getByRole("tabpanel", { name: "Members" })).toBeVisible();
    await expect(canvas.queryByRole("tabpanel", { name: "General" })).not.toBeInTheDocument();
    const tabs = members.closest('[data-slot="tabs"]');
    if (!tabs) throw new Error("Missing tabs container");
    await expect(getComputedStyle(tabs).flexDirection).toBe("column");
    await expect(getComputedStyle(members).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");

    const group = canvas.getByTestId("search-group");
    const unfocusedBorder = getComputedStyle(group).borderColor;
    canvas.getByRole("textbox", { name: "Search" }).focus();
    await waitFor(() => expect(getComputedStyle(group).borderColor).not.toBe(unfocusedBorder));
    await userEvent.click(canvas.getByRole("button", { name: "Save settings" }));
    await expect(canvas.getByRole("status", { name: "Submitted values" })).toHaveTextContent(
      "Workspace,yes,grid",
    );
  },
};
