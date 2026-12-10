import * as React from "react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@omnisuite/ui/components/command";
import { isSearchable, type OptionsField } from "../../../core/filters/kinds/options.ts";
import { useMessages } from "../../provider.tsx";
import { ClearRow } from "./clear-row.tsx";
import type { EditorProps } from "./types.ts";

/** The picked values after toggling one, in the options' order, or `undefined` when none. */
function toggled(field: OptionsField, picked: readonly string[], value: string) {
  const next = new Set(picked);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  const values = field.options.map((option) => option.value).filter((each) => next.has(each));
  return values.length === 0 ? undefined : values;
}

/** A checkbox list, applied on each toggle. Searchable above 8 options or when declared so. */
export function OptionsEditor({ field, value, onChange, onDone }: EditorProps<OptionsField>) {
  const { message, text } = useMessages();
  const label = message(field.label);
  const picked = value ?? [];
  const full = field.max !== undefined && picked.length >= field.max;
  const searchable = isSearchable(field);
  const root = React.useRef<HTMLDivElement>(null);
  // The editor may replace the field list inside an open popover, which moves no focus; and
  // without a search box, the list itself takes the keys.
  React.useEffect(() => {
    if (!searchable) root.current?.focus();
  }, [searchable]);
  return (
    <Command ref={root} label={label} tabIndex={searchable ? undefined : -1}>
      {searchable ? (
        <CommandInput
          aria-label={label}
          placeholder={text("table-builder.options.search", { label })}
          autoComplete="off"
          autoFocus
        />
      ) : null}
      <CommandList label={label}>
        <CommandEmpty>{text("table-builder.options.noResults")}</CommandEmpty>
        <CommandGroup>
          {field.options.map((option) => {
            const checked = picked.includes(option.value);
            const optionLabel = message(option.label);
            return (
              <CommandItem
                key={option.value}
                value={`${optionLabel} ${option.value}`}
                data-checked={checked}
                aria-checked={checked}
                disabled={full && !checked}
                onSelect={() => onChange(toggled(field, picked, option.value))}
              >
                {optionLabel}
              </CommandItem>
            );
          })}
        </CommandGroup>
        {value === undefined || field.default !== undefined ? null : (
          <ClearRow
            onClear={() => {
              onChange(undefined);
              onDone();
            }}
          />
        )}
      </CommandList>
    </Command>
  );
}
