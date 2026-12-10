import { Button } from "@omnisuite/ui/components/button";
import { ButtonGroup } from "@omnisuite/ui/components/button-group";
import { isAtDefault, type AnyFilterValues } from "../../core/filters/sanitize.ts";
import type { FilterField } from "../../core/filters/types.ts";
import { useMessages } from "../provider.tsx";
import { AddFilterMenu } from "./add-filter-menu.tsx";
import { FilterChip } from "./filter-chip.tsx";

/** The filter set the bar edits: a `useTableState` result's `filters`, or the page's own. */
export interface ChipBarFilters {
  readonly fields: readonly FilterField[];
  readonly values: AnyFilterValues;
  set(name: string, value: unknown): void;
  reset(): void;
}

export interface FilterChipBarProps {
  readonly filters: ChipBarFilters;
  /** Names the bar for assistive tech. Default "Filters". */
  readonly "aria-label"?: string;
}

/**
 * The "add filter" chip bar: a chip per set field in declaration order, "+ Filter" for the rest,
 * and Reset while any field differs from its default. Every change applies at once.
 */
export function FilterChipBar({ filters, "aria-label": ariaLabel }: FilterChipBarProps) {
  const { text } = useMessages();
  const { fields, values } = filters;
  const shown = fields.filter((field) => values[field.name] !== undefined);
  const unset = fields.filter((field) => values[field.name] === undefined);
  const removable = shown.filter((field) => field.default === undefined);
  const changed = fields.some((field) => !isAtDefault(field, values[field.name]));
  const set = (name: string, value: unknown) => filters.set(name, value);
  return (
    <ButtonGroup aria-label={ariaLabel ?? text("table-builder.filter.bar")} className="flex-wrap">
      {shown.map((field) => (
        <FilterChip
          key={field.name}
          field={field}
          value={values[field.name]}
          onChange={(value) => set(field.name, value)}
        />
      ))}
      <AddFilterMenu unset={unset} removable={removable} values={values} onChange={set} />
      {changed ? (
        <ButtonGroup>
          <Button variant="ghost" onClick={() => filters.reset()}>
            {text("table-builder.filter.reset")}
          </Button>
        </ButtonGroup>
      ) : null}
    </ButtonGroup>
  );
}
