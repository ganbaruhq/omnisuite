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

/** A picked value's label: the page's, the one remembered from a pick, or the value itself. */
function useLabelOf(field: LookupField) {
  const source = useFieldSources().lookup(field);
  const memory = useLabelMemory();
  return (value: string): string => {
    const page = source.selectedLabel(value);
    return (
      (page.status === "ok" ? page.label : undefined) ?? memory.recall(field.name, value) ?? value
    );
  };
}

/**
 * A debounced search over the page's source. Picking a result, or the row for typed text the
 * source takes as a value (a pasted id), applies it and closes; a result's label is remembered
 * for the chip. A `multiple` field toggles each pick instead and stays open, with the picked
 * values listed first.
 */
export function LookupEditor({ field, value, onChange, onDone }: EditorProps<LookupField>) {
  const { message, text } = useMessages();
  const source = useFieldSources().lookup(field);
  const memory = useLabelMemory();
  const labelOf = useLabelOf(field);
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
      : ((view.phase === "failed" ? view.message : undefined) ??
        text(NOTICES[view.phase], {
          min: minLength,
          query: view.phase === "empty" ? view.query : "",
        }));
  const multiple = field.multiple === true;
  const picked: readonly string[] =
    value === undefined ? [] : typeof value === "string" ? [value] : value;
  const full = multiple && field.max !== undefined && picked.length >= field.max;
  const pick = (next: string) => {
    if (!multiple) {
      onChange(next);
      onDone();
      return;
    }
    const values = picked.includes(next)
      ? picked.filter((each) => each !== next)
      : full
        ? picked
        : [...picked, next];
    onChange(values.length === 0 ? undefined : values);
  };
  const results = view.phase === "found" ? view.items : [];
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
        {multiple && picked.length > 0 ? (
          <CommandGroup>
            {picked.map((each) => (
              <CommandItem
                key={each}
                value={`picked:${each}`}
                data-checked
                aria-checked
                onSelect={() => pick(each)}
              >
                {labelOf(each)}
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}
        {pasted === undefined || (multiple && picked.includes(pasted)) ? null : (
          <CommandGroup>
            <CommandItem value="__typed" disabled={full} onSelect={() => pick(pasted)}>
              {text("table-builder.lookup.typed", { value: pasted })}
            </CommandItem>
          </CommandGroup>
        )}
        <CommandGroup heading={notice}>
          {results
            .filter((item) => !multiple || !picked.includes(item.value))
            .map((item) => (
              <CommandItem
                key={item.value}
                value={`item:${item.value}`}
                {...(multiple ? { "data-checked": false, "aria-checked": false } : {})}
                disabled={full}
                onSelect={() => {
                  memory.remember(field.name, item.value, item.label);
                  pick(item.value);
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
            ))}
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
