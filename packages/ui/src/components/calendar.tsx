"use client";

import * as React from "react";
import * as CalendarPrimitive from "@ui-sdk/react/calendar";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { cn } from "cn";
import {
  ListHighlight,
  type ListHighlightHandle,
  type ListHighlightPointerTarget,
} from "@omnisuite/ui/components/list-highlight";
import {
  calendarClasses,
  calendarDayClasses,
  calendarDayDetailClasses,
  calendarDayLabelClasses,
  calendarGridClasses,
  calendarHeaderClasses,
  calendarHeadingClasses,
  calendarHighlightClasses,
  calendarMonthsClasses,
  calendarNavClasses,
  calendarWeekNumberClasses,
  calendarWeekdayClasses,
  type CalendarSize,
} from "@omnisuite/ui/lib/recipes/calendar";

// One highlight for every month on screen: it follows the pointer, then keyboard focus.
const calendarDayTarget: ListHighlightPointerTarget = {
  mode: "pointer",
  selector: '[data-slot="calendar-day"]',
};

type ClassName<State> = string | ((state: State) => string | undefined) | undefined;

// Parts take a class string or a function of their state; keep the recipe under either.
function withClasses<State>(base: string, className: ClassName<State>) {
  return typeof className === "function"
    ? (state: State) => cn(base, className(state))
    : cn(base, className);
}

/** A line under a day's number, such as a price. */
type CalendarDetail = (date: string) => React.ReactNode;

interface CalendarDisplay {
  readonly detail: CalendarDetail | null;
  readonly showWeekNumber: boolean;
  readonly idBase: string;
}

const CalendarDisplayContext = React.createContext<CalendarDisplay>({
  detail: null,
  showWeekNumber: false,
  idBase: "calendar",
});

type CalendarProps = Omit<React.ComponentProps<typeof CalendarPrimitive.Calendar>, "children"> & {
  children?: React.ReactNode;
  size?: CalendarSize;
  /** A line under each day's number, like a price. Cells grow to 56px. Keep it pure. */
  detail?: CalendarDetail;
  /** An ISO 8601 week number before each week. */
  showWeekNumber?: boolean;
};

/**
 * Picks one date, several, or a range from month grids. Dates are ISO strings (`"2026-10-16"`).
 * Without children it draws a header and `months` grids; compose the parts for anything else.
 * Unavailable days (booked) are struck through and stay focusable; days past `min` and `max`
 * are only muted.
 */
function Calendar({
  className,
  size = "default",
  detail,
  showWeekNumber = false,
  months = 1,
  onMonthChange,
  children,
  ...props
}: CalendarProps) {
  const idBase = React.useId();
  const highlightRef = React.useRef<ListHighlightHandle>(null);
  const display = React.useMemo(
    () => ({ detail: detail ?? null, showWeekNumber, idBase }),
    [detail, showWeekNumber, idBase],
  );
  const handleMonthChange: NonNullable<CalendarProps["onMonthChange"]> = (month, details) => {
    // The months turn under the highlight: the next day it shows, it jumps to.
    highlightRef.current?.hide();
    onMonthChange?.(month, details);
  };

  return (
    <CalendarDisplayContext.Provider value={display}>
      <CalendarPrimitive.Calendar
        data-slot="calendar"
        data-size={size}
        {...(detail ? { "data-detail": "" } : {})}
        months={months}
        onMonthChange={handleMonthChange}
        className={withClasses(calendarClasses, className)}
        {...props}
      >
        {children ?? (
          <>
            <CalendarHeader />
            <CalendarMonths>
              {Array.from({ length: months }, (_, offset) => (
                <CalendarGrid key={offset} offset={offset} />
              ))}
            </CalendarMonths>
          </>
        )}
        <ListHighlight
          data-omnisuite-slot="calendar-highlight"
          ref={highlightRef}
          target={calendarDayTarget}
          className={calendarHighlightClasses}
        />
      </CalendarPrimitive.Calendar>
    </CalendarDisplayContext.Provider>
  );
}

/** Previous, the heading and Next on one row. Pass children to lay the row out yourself. */
function CalendarHeader({ className, children, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-omnisuite-slot="calendar-header"
      className={cn(calendarHeaderClasses, className)}
      {...props}
    >
      {children ?? (
        <>
          <CalendarPrevious />
          <CalendarHeading />
          <CalendarNext />
        </>
      )}
    </div>
  );
}

function CalendarHeading({
  className,
  ...props
}: React.ComponentProps<typeof CalendarPrimitive.CalendarHeading>) {
  return (
    <CalendarPrimitive.CalendarHeading
      data-slot="calendar-heading"
      className={withClasses(calendarHeadingClasses, className)}
      {...props}
    />
  );
}

function CalendarPrevious({
  className,
  children,
  ...props
}: React.ComponentProps<typeof CalendarPrimitive.CalendarPrevious>) {
  return (
    <CalendarPrimitive.CalendarPrevious
      data-slot="calendar-previous"
      className={withClasses(calendarNavClasses, className)}
      {...props}
    >
      {children ?? <IconChevronLeft aria-hidden="true" />}
    </CalendarPrimitive.CalendarPrevious>
  );
}

function CalendarNext({
  className,
  children,
  ...props
}: React.ComponentProps<typeof CalendarPrimitive.CalendarNext>) {
  return (
    <CalendarPrimitive.CalendarNext
      data-slot="calendar-next"
      className={withClasses(calendarNavClasses, className)}
      {...props}
    >
      {children ?? <IconChevronRight aria-hidden="true" />}
    </CalendarPrimitive.CalendarNext>
  );
}

/** The grids, side by side, wrapping under each other when they don't fit. */
function CalendarMonths({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-omnisuite-slot="calendar-months"
      className={cn(calendarMonthsClasses, className)}
      {...props}
    />
  );
}

/** One month. Without children it draws the weekday row and the weeks. */
function CalendarGrid({
  className,
  children,
  ...props
}: React.ComponentProps<typeof CalendarPrimitive.CalendarGrid>) {
  const { showWeekNumber } = React.useContext(CalendarDisplayContext);
  return (
    <CalendarPrimitive.CalendarGrid
      data-slot="calendar-grid"
      className={withClasses(calendarGridClasses, className)}
      {...props}
    >
      {children ??
        (showWeekNumber ? (
          (grid) => <WeekNumberedWeeks grid={grid} />
        ) : (
          <>
            <CalendarPrimitive.CalendarWeekdays>
              {(index) => <CalendarWeekday index={index} />}
            </CalendarPrimitive.CalendarWeekdays>
            <CalendarPrimitive.CalendarWeeks>
              {(cell) => <CalendarDay value={cell.date} />}
            </CalendarPrimitive.CalendarWeeks>
          </>
        ))}
    </CalendarPrimitive.CalendarGrid>
  );
}

// ISO 8601: the week a Thursday falls in, whichever day the row starts on.
function isoWeek(week: readonly CalendarPrimitive.CalendarGridCell[]) {
  const thursday = week.find((cell) => new Date(`${cell.date}T00:00:00Z`).getUTCDay() === 4);
  const day = new Date(`${(thursday ?? week[0])?.date}T00:00:00Z`);
  const firstOfYear = Date.UTC(day.getUTCFullYear(), 0, 1);
  return Math.floor((day.getTime() - firstOfYear) / 86_400_000 / 7) + 1;
}

function WeekNumberedWeeks({ grid }: { grid: CalendarPrimitive.CalendarGridState }) {
  return (
    <>
      <thead>
        <tr>
          <th scope="col" className={calendarWeekNumberClasses}>
            <span className="sr-only">Week</span>
          </th>
          {grid.weekdays.map((weekday, index) => (
            <CalendarWeekday key={weekday} index={index} />
          ))}
        </tr>
      </thead>
      <tbody>
        {grid.weeks.map((week) => (
          <tr key={week[0]?.date}>
            <th scope="row" className={calendarWeekNumberClasses}>
              {isoWeek(week)}
            </th>
            {week.map((cell) =>
              cell.hidden ? (
                <td key={cell.date} />
              ) : (
                <CalendarDay key={cell.date} value={cell.date} />
              ),
            )}
          </tr>
        ))}
      </tbody>
    </>
  );
}

function CalendarWeekday({
  className,
  ...props
}: React.ComponentProps<typeof CalendarPrimitive.CalendarWeekday>) {
  return (
    <CalendarPrimitive.CalendarWeekday
      data-slot="calendar-weekday"
      className={withClasses(calendarWeekdayClasses, className)}
      {...props}
    />
  );
}

/** A day: its number, today's dot, and the calendar's `detail` line when it has one. */
function CalendarDay({
  className,
  value,
  children,
  ...props
}: React.ComponentProps<typeof CalendarPrimitive.CalendarDay>) {
  const { detail, idBase } = React.useContext(CalendarDisplayContext);
  const detailId = `${idBase}-${value}-detail`;
  return (
    <CalendarPrimitive.CalendarDay
      data-slot="calendar-day"
      value={value}
      className={withClasses(calendarDayClasses, className)}
      {...(detail ? { "aria-describedby": detailId } : {})}
      {...props}
    >
      {children ??
        ((day) => (
          <span data-omnisuite-slot="calendar-day-label" className={calendarDayLabelClasses}>
            {day.label}
            {detail ? (
              <span id={detailId} className={calendarDayDetailClasses}>
                {day.outside ? null : detail(day.date)}
              </span>
            ) : null}
          </span>
        ))}
    </CalendarPrimitive.CalendarDay>
  );
}

const createCalendarController = CalendarPrimitive.createCalendarController;

export {
  Calendar,
  CalendarDay,
  CalendarGrid,
  CalendarHeader,
  CalendarHeading,
  CalendarMonths,
  CalendarNext,
  CalendarPrevious,
  CalendarWeekday,
  createCalendarController,
};
export type { CalendarDetail, CalendarProps, CalendarSize };
export type {
  CalendarController,
  CalendarDayState,
  CalendarValue,
  DateMatchers,
} from "@ui-sdk/react/calendar";
