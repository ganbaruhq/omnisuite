import { createRoot } from "react-dom/client";
import { useState } from "react";
import { Button } from "@omnisuite/ui/components/button";
import { Checkbox } from "@omnisuite/ui/components/checkbox";
import { Input } from "@omnisuite/ui/components/input";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "@omnisuite/ui/components/dialog";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverTitle,
  PopoverDescription,
} from "@omnisuite/ui/components/popover";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectGroup,
  SelectItem,
} from "@omnisuite/ui/components/select";
import { choices, seedRows, type MountOptions } from "./shared";

function Form({ count }: { count: number }) {
  const [revision, setRevision] = useState(0);
  const [rows, setRows] = useState(() => seedRows(count));
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-3 p-6">
      <h1 className="text-xl font-semibold">Collections</h1>
      <Button
        id="update-all"
        onClick={() => {
          const next = revision + 1;
          setRows(
            rows.map((row) => ({
              ...row,
              name: `Collection ${row.id} / ${next}`,
              checked: next % 2 === 1,
            })),
          );
          setRevision(next);
        }}
      >
        Update all
      </Button>
      <output id="revision">{revision}</output>
      <output id="first-name" className="sr-only">
        {rows[0]?.name ?? ""}
      </output>
      <output id="first-checked" className="sr-only">
        {String(rows[0]?.checked ?? false)}
      </output>
      <div className="flex flex-col gap-2">
        {rows.map((row) => (
          <div key={row.id} data-row={row.id} className="flex items-center gap-3">
            <Checkbox
              aria-label={`Select ${row.id}`}
              checked={row.checked}
              onCheckedChange={(checked) => {
                setRows(
                  rows.map((item) =>
                    item.id === row.id ? { ...item, checked: checked === true } : item,
                  ),
                );
              }}
            />
            <Input
              aria-label={`Name ${row.id}`}
              value={row.name}
              onChange={(event) => {
                const name = event.target.value;
                setRows(rows.map((item) => (item.id === row.id ? { ...item, name } : item)));
              }}
            />
          </div>
        ))}
      </div>
    </main>
  );
}

function Overlays() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [selectOpen, setSelectOpen] = useState(false);
  const [selected, setSelected] = useState("owner");
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 p-6">
      <h1 className="text-xl font-semibold">Workspace controls</h1>
      <output id="dialog-state">{dialogOpen ? "open" : "closed"}</output>
      <output id="popover-state">{popoverOpen ? "open" : "closed"}</output>
      <output id="select-state">{selectOpen ? "open" : "closed"}</output>
      <output id="selected-value">{selected}</output>
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogTrigger id="dialog-trigger" render={<Button variant="outline" />}>
          Edit workspace
        </DialogTrigger>
        <DialogContent>
          <div id="dialog-panel" className="flex flex-col gap-4">
            <DialogTitle>Edit workspace</DialogTitle>
            <DialogDescription>Update the workspace name.</DialogDescription>
            <Input id="dialog-input" aria-label="Workspace name" defaultValue="OmniSuite" />
            <DialogClose id="dialog-close" render={<Button variant="outline" />}>
              Done
            </DialogClose>
          </div>
        </DialogContent>
      </Dialog>
      <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
        <PopoverTrigger id="popover-trigger" render={<Button variant="outline" />}>
          Workspace help
        </PopoverTrigger>
        <PopoverContent>
          <div id="popover-panel" className="flex flex-col gap-2">
            <PopoverTitle>Workspace help</PopoverTitle>
            <PopoverDescription>Changes apply to this workspace.</PopoverDescription>
          </div>
        </PopoverContent>
      </Popover>
      <Select
        items={choices}
        open={selectOpen}
        onOpenChange={setSelectOpen}
        value={selected}
        onValueChange={(value) => {
          if (typeof value === "string") setSelected(value);
        }}
      >
        <SelectTrigger id="select-trigger" aria-label="Workspace role">
          <SelectValue />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          <SelectGroup>
            {choices.map((choice) => (
              <SelectItem
                id={`select-option-${choice.value}`}
                key={choice.value}
                value={choice.value}
              >
                {choice.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </main>
  );
}

export function mount(container: HTMLElement, options: MountOptions) {
  const root = createRoot(container);
  root.render(options.surface === "form" ? <Form count={options.count} /> : <Overlays />);
  return async () => {
    root.unmount();
  };
}
