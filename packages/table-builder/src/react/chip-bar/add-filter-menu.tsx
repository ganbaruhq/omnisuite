import * as React from "react";
import { IconPlus } from "@tabler/icons-react";
import { Button } from "@omnisuite/ui/components/button";
import { ButtonGroup } from "@omnisuite/ui/components/button-group";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@omnisuite/ui/components/command";
import { Kbd } from "@omnisuite/ui/components/kbd";
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@omnisuite/ui/components/popover";
import type { AnyFilterValues } from "../../core/filters/sanitize.ts";
import type { FilterField } from "../../core/filters/types.ts";
import { useMessages } from "../provider.tsx";
import { editorPopoverClass, FieldEditor } from "./field-editor.tsx";
import { useFilterHotkey } from "./use-filter-hotkey.ts";

export interface AddFilterMenuProps {
  /** The fields with no value, in declaration order. */
  readonly unset: readonly FilterField[];
  /** The set fields the viewer may remove, in declaration order. */
  readonly removable: readonly FilterField[];
  readonly values: AnyFilterValues;
  /** The field picked from the list since the menu last opened. */
  readonly picked: FilterField | undefined;
  readonly onPick: (field: FilterField | undefined) => void;
  /** The picked field's chip, once the field is set: the editor opens beside it. */
  readonly pickedChip: HTMLElement | null;
  readonly onChange: (name: string, value: unknown) => void;
}

/**
 * "+ Filter" (F): a searchable list of the unset fields; picking one turns the same popover into
 * that field's editor, which moves to the field's chip once it is set. Backspace in the empty search removes the last removable chip.
 */
export function AddFilterMenu({
  unset,
  removable,
  values,
  picked,
  onPick,
  pickedChip,
  onChange,
}: AddFilterMenuProps) {
  const { message, text } = useMessages();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const disabled = unset.length === 0;

  // The pick is dropped on opening, not closing: the editor keeps its place while it fades out.
  const show = () => {
    setOpen(true);
    onPick(undefined);
    setQuery("");
  };
  const close = () => setOpen(false);
  useFilterHotkey(show, !disabled && !open);

  const onSearchKeyDown = (event: React.KeyboardEvent) => {
    const last = removable.at(-1);
    if (event.key !== "Backspace" || query !== "" || last === undefined) return;
    event.preventDefault();
    onChange(last.name, undefined);
  };

  return (
    <Popover open={open} onOpenChange={(next) => (next ? show() : close())}>
      <ButtonGroup>
        <PopoverTrigger
          render={<Button variant="outline" />}
          disabled={disabled}
          aria-keyshortcuts="F"
        >
          <IconPlus data-icon="inline-start" aria-hidden="true" />
          {text("table-builder.filter.add")}
          <Kbd data-icon="inline-end" aria-hidden="true" className="h-4 min-w-4 text-[10px]">
            F
          </Kbd>
        </PopoverTrigger>
      </ButtonGroup>
      <PopoverContent anchor={pickedChip} align="start" className={`${editorPopoverClass} gap-0`}>
        {picked === undefined ? (
          <Command label={text("table-builder.filter.addMenu")}>
            <CommandInput
              aria-label={text("table-builder.filter.addMenu")}
              placeholder={text("table-builder.filter.searchFields")}
              value={query}
              onValueChange={setQuery}
              onKeyDown={onSearchKeyDown}
              autoComplete="off"
            />
            <CommandList label={text("table-builder.filter.fieldList")}>
              <CommandEmpty>{text("table-builder.filter.noFields")}</CommandEmpty>
              <CommandGroup>
                {unset.map((field) => (
                  <CommandItem
                    key={field.name}
                    // cmdk tells items apart by value, and two fields may share a label.
                    value={`${message(field.label)} ${field.name}`}
                    onSelect={() => onPick(field)}
                  >
                    {message(field.label)}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        ) : (
          <>
            {values[picked.name] === undefined && (
              <PopoverHeader className="px-3 pt-2 pb-1">
                <PopoverTitle>{message(picked.label)}</PopoverTitle>
              </PopoverHeader>
            )}
            <FieldEditor
              field={picked}
              value={values[picked.name] as never}
              onChange={(value) => onChange(picked.name, value)}
              onDone={close}
            />
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}
