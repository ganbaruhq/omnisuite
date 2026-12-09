import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Button } from "@omnisuite/ui/components/button";
import {
  Command,
  CommandDialog,
  CommandInput,
  CommandList,
  CommandGroup,
  CommandItem,
  CommandEmpty,
  CommandShortcut,
} from "@omnisuite/ui/components/command";
const meta = { title: "React/Components/Command" } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {
  render: () => (
    <Command className="w-80 rounded-xl border">
      <CommandInput placeholder="Search commands" aria-label="Search commands" />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandGroup heading="Collections">
          <CommandItem>
            New collection<CommandShortcut>⌘N</CommandShortcut>
          </CommandItem>
          <CommandItem>Open collection</CommandItem>
          <CommandItem disabled>Delete collection</CommandItem>
        </CommandGroup>
      </CommandList>
    </Command>
  ),
};
export const Empty: Story = {
  render: () => (
    <Command className="w-80 rounded-xl border">
      <CommandInput value="No match" aria-label="Search commands" />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandItem>New collection</CommandItem>
      </CommandList>
    </Command>
  ),
};

function PaletteDemo() {
  const [open, setOpen] = useState(false);
  return (
    <div className="p-10">
      <Button variant="outline" onClick={() => setOpen(true)}>
        Open command palette
      </Button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <Command>
          <CommandInput placeholder="Search commands" aria-label="Search commands" />
          <CommandList>
            <CommandEmpty>No results found.</CommandEmpty>
            <CommandGroup heading="Collections">
              <CommandItem>
                New collection<CommandShortcut>⌘N</CommandShortcut>
              </CommandItem>
              <CommandItem>Open collection</CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      </CommandDialog>
    </div>
  );
}
export const Palette: Story = {
  parameters: { layout: "fullscreen", docs: { story: { inline: false, height: "420px" } } },
  render: () => <PaletteDemo />,
};
