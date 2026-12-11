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
import { useFieldSources } from "../sources.tsx";
import { ClearRow } from "./clear-row.tsx";
import type { EditorProps } from "./types.ts";

interface Item {
  readonly value: string;
  readonly label: string;
}

/** The picked values after toggling one, in the list's order, or `undefined` when none. */
function toggled(items: readonly Item[], picked: readonly string[], value: string) {
  const next = new Set(picked);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  const values = items.map((item) => item.value).filter((each) => next.has(each));
  return values.length === 0 ? undefined : values;
}

/**
 * A checkbox list, applied on each toggle. Searchable above 8 options, when declared so, or when
 * the page loads the list; until it loads, picked values show raw under a loading notice.
 */
export function OptionsEditor({ field, value, onChange, onDone }: EditorProps<OptionsField>) {
  const { message, text } = useMessages();
  const source = useFieldSources().options(field);
  const label = message(field.label);
  const picked = value ?? [];
  const full = field.max !== undefined && picked.length >= field.max;
  const searchable = isSearchable(field);
  const known = new Set(source.options.map((option) => option.value));
  const items: readonly Item[] = [
    ...source.options.map((option) => ({ value: option.value, label: message(option.label) })),
    ...picked.filter((each) => !known.has(each)).map((each) => ({ value: each, label: each })),
  ];
  const notice =
    source.status === "ok"
      ? undefined
      : text(
          source.status === "loading"
            ? "table-builder.options.loading"
            : "table-builder.options.failed",
        );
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
        <CommandEmpty>{notice ?? text("table-builder.options.noResults")}</CommandEmpty>
        <CommandGroup heading={items.length === 0 ? undefined : notice}>
          {items.map((item) => {
            const checked = picked.includes(item.value);
            return (
              <CommandItem
                key={item.value}
                value={`${item.label} ${item.value}`}
                data-checked={checked}
                aria-checked={checked}
                disabled={full && !checked}
                onSelect={() => onChange(toggled(items, picked, item.value))}
              >
                {item.label}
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
