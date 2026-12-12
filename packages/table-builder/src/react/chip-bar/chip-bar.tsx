import * as React from "react";
import { Button } from "@omnisuite/ui/components/button";
import { ButtonGroup } from "@omnisuite/ui/components/button-group";
import { isAtDefault, type AnyFilterValues } from "../../core/filters/sanitize.ts";
import type { AnyFilterSources } from "../../core/filters/sources.ts";
import type { FilterField } from "../../core/filters/types.ts";
import { LabelMemoryProvider } from "../label-memory.tsx";
import { useMessages } from "../provider.tsx";
import { AddFilterMenu } from "./add-filter-menu.tsx";
import { FilterChip } from "./filter-chip.tsx";
import { FilterSourcesProvider } from "./sources.tsx";

/** The filter set the bar edits: a `useTableState` result's `filters`, or the page's own. */
export interface ChipBarFilters {
  readonly fields: readonly FilterField[];
  readonly values: AnyFilterValues;
  set(name: string, value: unknown): void;
  reset(): void;
}

const NO_SOURCES: AnyFilterSources = {};

export interface FilterChipBarProps {
  readonly filters: ChipBarFilters;
  /**
   * The data the page loads for its fields, by field name (type it as
   * `FilterSources<typeof config>`): a loaded options list, or a lookup's search.
   */
  readonly sources?: AnyFilterSources;
  /** Names the bar for assistive tech. Default "Filters". */
  readonly "aria-label"?: string;
}

/**
 * The "add filter" chip bar: a chip per set field in declaration order, "+ Filter" for the rest,
 * and Reset while any field differs from its default. Every change applies at once. The labels
 * of lookup results picked in it are remembered until it unmounts.
 */
export function FilterChipBar({
  filters,
  sources = NO_SOURCES,
  "aria-label": ariaLabel,
}: FilterChipBarProps) {
  const { text } = useMessages();
  const { fields, values } = filters;
  const [picked, setPicked] = React.useState<FilterField>();
  const [pickedChip, setPickedChip] = React.useState<HTMLElement | null>(null);
  const shown = fields.filter((field) => values[field.name] !== undefined);
  const unset = fields.filter((field) => values[field.name] === undefined);
  const removable = shown.filter((field) => field.default === undefined);
  const changed = fields.some((field) => !isAtDefault(field, values[field.name]));
  const set = (name: string, value: unknown) => filters.set(name, value);
  return (
    <FilterSourcesProvider sources={sources}>
      <LabelMemoryProvider>
        {/* The chips are button groups of their own; the bar wraps them as the width runs out. */}
        <div
          role="group"
          aria-label={ariaLabel ?? text("table-builder.filter.bar")}
          className="flex flex-wrap items-stretch gap-1.5"
        >
          {shown.map((field) => (
            <FilterChip
              key={field.name}
              field={field}
              value={values[field.name]}
              onChange={(value) => set(field.name, value)}
              valueRef={field.name === picked?.name ? setPickedChip : undefined}
            />
          ))}
          <AddFilterMenu
            unset={unset}
            removable={removable}
            values={values}
            picked={picked}
            onPick={setPicked}
            pickedChip={pickedChip}
            onChange={set}
          />
          {changed ? (
            <ButtonGroup>
              <Button variant="ghost" onClick={() => filters.reset()}>
                {text("table-builder.filter.reset")}
              </Button>
            </ButtonGroup>
          ) : null}
        </div>
      </LabelMemoryProvider>
    </FilterSourcesProvider>
  );
}
