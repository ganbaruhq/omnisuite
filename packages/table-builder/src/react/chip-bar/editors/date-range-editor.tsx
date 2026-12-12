import * as React from "react";
import {
  Calendar,
  CalendarGrid,
  CalendarHeader,
  CalendarHeading,
  CalendarMonths,
  CalendarNext,
  CalendarPrevious,
} from "@omnisuite/ui/components/calendar";
import { Command, CommandGroup, CommandItem, CommandList } from "@omnisuite/ui/components/command";
import { dayIn } from "../../../core/date-range.ts";
import type { DateRangeField } from "../../../core/filters/kinds/date-range.ts";
import { useMessages } from "../../provider.tsx";
import type { EditorProps } from "./types.ts";

/** The month before `day`'s, as `YYYY-MM`, so a range ending on `day` shows in the right month. */
function monthBefore(day: string): string {
  const [year = 0, month = 1] = day.split("-").map(Number);
  const first = new Date(Date.UTC(year, month - 2, 1));
  return first.toISOString().slice(0, 7);
}

/**
 * The presets beside a two-month calendar. Picking a preset, or both ends of a range, applies it
 * and closes. A dateRange field always has a value, so there is no clear row.
 */
export function DateRangeEditor({ field, value, onChange, onDone }: EditorProps<DateRangeField>) {
  const { locale, message, text } = useMessages();
  const presets = React.useRef<HTMLDivElement>(null);
  // The editor may replace the field list inside an open popover, which moves no focus.
  React.useEffect(() => presets.current?.focus(), []);
  const today = dayIn(new Date());
  const preset = value !== undefined && "preset" in value ? value.preset : undefined;
  const range = value !== undefined && !("preset" in value) ? value : undefined;
  const presetsLabel = text("table-builder.dateRange.presets");
  return (
    <div data-editor-width="fit" className="flex flex-col sm:flex-row">
      {/* The kit's command fills its box; beside the calendar the box keeps to the presets' width. */}
      <div className="border-b border-border/50 sm:w-40 sm:border-r sm:border-b-0">
        <Command ref={presets} label={presetsLabel} tabIndex={-1} defaultValue={preset ?? ""} loop>
          <CommandList label={presetsLabel}>
            <CommandGroup>
              {field.presets.map(({ id, label }) => (
                <CommandItem
                  key={id}
                  value={id}
                  data-checked={id === preset}
                  aria-checked={id === preset}
                  onSelect={() => {
                    onChange({ preset: id });
                    onDone();
                  }}
                >
                  {message(label)}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </div>
      <Calendar
        aria-label={text("table-builder.dateRange.calendar")}
        mode="range"
        size="sm"
        months={2}
        fixedWeeks
        weekdayFormat="narrow"
        locale={locale}
        today={today}
        {...(field.max === "today" ? { max: today } : {})}
        defaultMonth={monthBefore(range?.to ?? today)}
        value={range === undefined ? null : [range.from, range.to]}
        onValueChange={(next) => {
          if (!Array.isArray(next) || next.length !== 2) return;
          const [from, to] = next;
          onChange({ from, to });
          onDone();
        }}
      >
        <CalendarHeader>
          <CalendarPrevious aria-label={text("table-builder.dateRange.previous")} />
          <CalendarHeading />
          <CalendarNext aria-label={text("table-builder.dateRange.next")} />
        </CalendarHeader>
        <CalendarMonths>
          <CalendarGrid offset={0} />
          <CalendarGrid offset={1} />
        </CalendarMonths>
      </Calendar>
    </div>
  );
}
