import * as React from "react";
import { IconX } from "@tabler/icons-react";
import { Button } from "@omnisuite/ui/components/button";
import { ButtonGroup, ButtonGroupText } from "@omnisuite/ui/components/button-group";
import { Popover, PopoverContent, PopoverTrigger } from "@omnisuite/ui/components/popover";
import type { FilterField } from "../../core/filters/types.ts";
import { useMessages } from "../provider.tsx";
import { useChipLabel } from "./chip-label.ts";
import { editorPopoverClass, FieldEditor } from "./field-editor.tsx";

export interface FilterChipProps {
  readonly field: FilterField;
  readonly value: unknown;
  readonly onChange: (value: unknown) => void;
}

/**
 * One set field: `label | value | ×`. The value opens the field's editor; a field with a default
 * has no ×.
 */
export function FilterChip({ field, value, onChange }: FilterChipProps) {
  const { message, text } = useMessages();
  const [open, setOpen] = React.useState(false);
  const label = message(field.label);
  const valueLabel = useChipLabel(field, value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <ButtonGroup>
        <ButtonGroupText>{label}</ButtonGroupText>
        <PopoverTrigger
          render={<Button variant="outline" />}
          aria-label={text("table-builder.filter.edit", { label, value: valueLabel })}
        >
          {valueLabel}
        </PopoverTrigger>
        {field.default === undefined ? (
          <Button
            variant="outline"
            size="icon"
            aria-label={text("table-builder.filter.remove", { label })}
            onClick={() => onChange(undefined)}
          >
            <IconX aria-hidden="true" />
          </Button>
        ) : null}
      </ButtonGroup>
      <PopoverContent align="start" className={editorPopoverClass}>
        <FieldEditor
          field={field}
          value={value as never}
          onChange={onChange}
          onDone={() => setOpen(false)}
        />
      </PopoverContent>
    </Popover>
  );
}
