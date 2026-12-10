import * as React from "react";
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@omnisuite/ui/components/command";
import { Text } from "@omnisuite/ui/components/text";
import {
  LOOKUP_DEBOUNCE_MS,
  LOOKUP_MIN_LENGTH,
  type LookupField,
} from "../../../core/filters/kinds/lookup.ts";
import { useLabelMemory } from "../../label-memory.tsx";
import { useMessages } from "../../provider.tsx";
import { useFieldSources } from "../sources.tsx";
import { ClearRow } from "./clear-row.tsx";
import type { EditorProps } from "./types.ts";
import { useDebouncedSearch, type SearchView } from "./use-debounced-search.ts";

const NOTICES = {
  tooShort: "table-builder.lookup.tooShort",
  searching: "table-builder.lookup.loading",
  failed: "table-builder.lookup.failed",
  empty: "table-builder.lookup.noResults",
  found: "table-builder.lookup.more",
} as const satisfies Record<SearchView["phase"], string>;

/**
 * A debounced search over the page's source. Picking a result, or the row for typed text the
 * source takes as a value (a pasted id), applies it and closes; a result's label is remembered
 * for the chip.
 */
export function LookupEditor({ field, value, onChange, onDone }: EditorProps<LookupField>) {
  const { message, text } = useMessages();
  const source = useFieldSources().lookup(field);
  const memory = useLabelMemory();
  const [typed, setTyped] = React.useState("");
  const minLength = field.minLength ?? LOOKUP_MIN_LENGTH;
  const view = useDebouncedSearch(source, typed, {
    debounceMs: field.debounceMs ?? LOOKUP_DEBOUNCE_MS,
    minLength,
  });
  const pasted = typed.trim() === "" ? undefined : source.typedValue?.(typed.trim());
  const label = message(field.label);
  const notice =
    view.phase === "found" && !view.hasMore
      ? undefined
      : text(NOTICES[view.phase], {
          min: minLength,
          query: view.phase === "empty" ? view.query : "",
        });
  const apply = (next: string) => {
    onChange(next);
    onDone();
  };
  return (
    <Command shouldFilter={false} label={label}>
      <CommandInput
        aria-label={label}
        value={typed}
        onValueChange={setTyped}
        placeholder={field.placeholder === undefined ? label : message(field.placeholder)}
        autoComplete="off"
        spellCheck={false}
        // The editor may replace the field list inside an open popover, which moves no focus.
        autoFocus
      />
      <CommandList label={label}>
        {pasted === undefined ? null : (
          <CommandGroup>
            <CommandItem value="__typed" onSelect={() => apply(pasted)}>
              {text("table-builder.lookup.typed", { value: pasted })}
            </CommandItem>
          </CommandGroup>
        )}
        <CommandGroup heading={notice}>
          {view.phase === "found"
            ? view.items.map((item) => (
                <CommandItem
                  key={item.value}
                  value={`item:${item.value}`}
                  onSelect={() => {
                    memory.remember(field.name, item.value, item.label);
                    apply(item.value);
                  }}
                >
                  <span className="flex flex-col">
                    {item.label}
                    {item.detail === undefined ? null : (
                      <Text as="span" variant="secondary" size="xs">
                        {item.detail}
                      </Text>
                    )}
                  </span>
                </CommandItem>
              ))
            : null}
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
