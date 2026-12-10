import * as React from "react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@omnisuite/ui/components/command";
import type { TextField } from "../../../core/filters/kinds/text.ts";
import { useMessages } from "../../provider.tsx";
import { ClearRow } from "./clear-row.tsx";
import type { EditorProps } from "./types.ts";

/** A text input whose "Apply" row (Enter) applies the text and closes. Typing applies nothing. */
export function TextEditor({ field, value, onChange, onDone }: EditorProps<TextField>) {
  const { message, text } = useMessages();
  const [draft, setDraft] = React.useState(value ?? "");
  const typed = draft.trim();
  const label = message(field.label);
  return (
    <Command shouldFilter={false} label={label}>
      <CommandInput
        aria-label={label}
        value={draft}
        onValueChange={setDraft}
        placeholder={field.placeholder === undefined ? label : message(field.placeholder)}
        autoComplete="off"
        spellCheck={false}
        // The editor may replace the field list inside an open popover, which moves no focus.
        autoFocus
      />
      <CommandList label={label}>
        <CommandEmpty>{text("table-builder.text.hint")}</CommandEmpty>
        {typed === "" ? null : (
          <CommandGroup>
            <CommandItem
              value="__apply"
              onSelect={() => {
                onChange(typed);
                onDone();
              }}
            >
              {text("table-builder.text.apply", { text: typed })}
            </CommandItem>
          </CommandGroup>
        )}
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
