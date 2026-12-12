import * as React from "react";
import { IconX } from "@tabler/icons-react";
import { Button } from "@omnisuite/ui/components/button";
import { ButtonGroup, ButtonGroupText } from "@omnisuite/ui/components/button-group";
import { Popover, PopoverContent, PopoverTrigger } from "@omnisuite/ui/components/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@omnisuite/ui/components/tooltip";
import type { FilterField } from "../../core/filters/types.ts";
import { useMessages } from "../provider.tsx";
import { useChipLabel } from "./chip-label.ts";
import { editorPopoverClass, FieldEditor } from "./field-editor.tsx";

export interface FilterChipProps {
  readonly field: FilterField;
  readonly value: unknown;
  readonly onChange: (value: unknown) => void;
  /** The value button, for the add menu to open its editor beside. */
  readonly valueRef?: React.Ref<HTMLButtonElement> | undefined;
}

/**
 * One set field: `label | value | ×`. The value opens the field's editor; a field with a default
 * has no ×. A bare value, such as an id with no label, is cut short with the full value in a
 * tooltip.
 */
export function FilterChip({ field, value, onChange, valueRef }: FilterChipProps) {
  const { message, text } = useMessages();
  const [open, setOpen] = React.useState(false);
  const label = message(field.label);
  const valueLabel = useChipLabel(field, value);
  const editLabel = text("table-builder.filter.edit", { label, value: valueLabel.text });
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <ButtonGroup>
        <ButtonGroupText>{label}</ButtonGroupText>
        {valueLabel.tooltip === undefined ? (
          <PopoverTrigger
            ref={valueRef}
            render={<Button variant="outline" />}
            aria-label={editLabel}
          >
            {valueLabel.text}
          </PopoverTrigger>
        ) : (
          <Tooltip>
            <TooltipTrigger
              ref={valueRef}
              render={<PopoverTrigger render={<Button variant="outline" />} />}
              aria-label={editLabel}
            >
              <span className="max-w-48 truncate">{valueLabel.text}</span>
            </TooltipTrigger>
            <TooltipContent>{valueLabel.tooltip}</TooltipContent>
          </Tooltip>
        )}
        {field.default === undefined ? (
          <Button
            variant="outline"
            size="icon-sm"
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
