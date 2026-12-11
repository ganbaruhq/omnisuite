import { CommandGroup, CommandItem, CommandSeparator } from "@omnisuite/ui/components/command";
import { useMessages } from "../../provider.tsx";

/** The "clear filter" row under an editor's list, for a set field with no default. */
export function ClearRow({ onClear }: { readonly onClear: () => void }) {
  const { text } = useMessages();
  return (
    <>
      <CommandSeparator />
      <CommandGroup>
        <CommandItem value="__clear" onSelect={onClear}>
          {text("table-builder.filter.clear")}
        </CommandItem>
      </CommandGroup>
    </>
  );
}
