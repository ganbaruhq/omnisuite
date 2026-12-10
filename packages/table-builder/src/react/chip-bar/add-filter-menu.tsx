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
import { Popover, PopoverContent, PopoverTrigger } from "@omnisuite/ui/components/popover";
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
  readonly onChange: (name: string, value: unknown) => void;
}

/**
 * "+ Filter" (F): a searchable list of the unset fields; picking one turns the same popover into
 * that field's editor. Backspace in the empty search removes the last removable chip.
 */
export function AddFilterMenu({ unset, removable, values, onChange }: AddFilterMenuProps) {
  const { message, text } = useMessages();
  const [open, setOpen] = React.useState(false);
  const [picking, setPicking] = React.useState<FilterField>();
  const [query, setQuery] = React.useState("");
  const disabled = unset.length === 0;

  const close = () => {
    setOpen(false);
    setPicking(undefined);
    setQuery("");
  };
  useFilterHotkey(() => setOpen(true), !disabled && !open);

  const onSearchKeyDown = (event: React.KeyboardEvent) => {
    const last = removable.at(-1);
    if (event.key !== "Backspace" || query !== "" || last === undefined) return;
    event.preventDefault();
    onChange(last.name, undefined);
  };

  return (
    <Popover open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
      <ButtonGroup>
        <PopoverTrigger
          render={<Button variant="outline" />}
          disabled={disabled}
          aria-keyshortcuts="F"
        >
          <IconPlus data-icon="inline-start" aria-hidden="true" />
          {text("table-builder.filter.add")}
          <Kbd aria-hidden="true">F</Kbd>
        </PopoverTrigger>
      </ButtonGroup>
      <PopoverContent align="start" className={editorPopoverClass}>
        {picking === undefined ? (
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
                    onSelect={() => setPicking(field)}
                  >
                    {message(field.label)}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        ) : (
          <FieldEditor
            field={picking}
            value={values[picking.name] as never}
            onChange={(value) => onChange(picking.name, value)}
            onDone={close}
          />
        )}
      </PopoverContent>
    </Popover>
  );
}
