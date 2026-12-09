import { buttonVariants } from "@omnisuite/ui/lib/recipes/button";

// Craft adapted from Fluid Functionalism's calendar (https://www.fluidfunctionalism.com/docs/calendar),
// on UI SDK's headless calendar instead of DayPicker + Motion.
//
// `--calendar-cell` sizes every part: days, the weekday row (80%, whole pixels), the week number
// column (75%) and the nav buttons. The numbers stay on the body type size.
//   sm 32 · default 36 · lg 40 · with a detail line 56
export type CalendarSize = "sm" | "default" | "lg";

export const calendarClasses =
  "relative isolate flex w-fit flex-col gap-2 p-2 text-sm [--calendar-cell:calc(var(--spacing)*9)] data-[size=sm]:[--calendar-cell:calc(var(--spacing)*8)] data-[size=lg]:[--calendar-cell:calc(var(--spacing)*10)] data-detail:[--calendar-cell:calc(var(--spacing)*14)] data-disabled:opacity-50";

export const calendarHeaderClasses = "flex h-(--calendar-cell) items-center justify-between gap-2";

export const calendarHeadingClasses = "px-1 text-sm font-medium";

export const calendarNavClasses = `${buttonVariants({ variant: "ghost", size: "icon" })} size-[calc(var(--calendar-cell)*0.78)] data-disabled:pointer-events-none data-disabled:opacity-40`;

// Months sit side by side and wrap under each other when the container is too narrow.
export const calendarMonthsClasses = "flex flex-wrap gap-6";

export const calendarGridClasses = "border-collapse";

export const calendarWeekdayClasses =
  "h-[calc(var(--calendar-cell)*0.8)] h-[round(down,calc(var(--calendar-cell)*0.8),1px)] w-(--calendar-cell) p-0 text-xs font-normal text-muted-foreground";

export const calendarWeekNumberClasses =
  "w-[calc(var(--calendar-cell)*0.75)] p-0 text-center text-xs font-normal text-muted-foreground/70 tabular-nums";

// The cell carries the range band in `::before`: one slice per day, from the start's center to
// the end's center, rounded where a week row ends. The fluid highlight paints above the band and
// under the label, so a selected fill always covers it.
export const calendarDayClasses = [
  "group/calendar-day relative size-(--calendar-cell) cursor-pointer p-0 text-center align-middle outline-none select-none",
  "data-disabled:cursor-not-allowed",
  "before:absolute before:inset-y-0 before:hidden before:bg-muted",
  "data-range-middle:before:block data-range-middle:before:inset-x-0",
  "data-range-start:before:block data-range-start:before:right-0 data-range-start:before:left-1/2",
  "data-range-end:before:block data-range-end:before:right-1/2 data-range-end:before:left-0",
  "data-range-start:data-range-end:before:hidden",
  "first:before:rounded-l-md last:before:rounded-r-md",
].join(" ");

// Selection fills the label but never changes its weight; only today is semibold, with a dot
// that takes the fill's text color when today is picked. A day that would end the range being
// picked fills with an inner ring, so the proposed end reads apart from a committed one.
export const calendarDayLabelClasses = [
  "relative z-2 flex size-full flex-col items-center justify-center rounded-md tabular-nums transition-colors duration-75 motion-reduce:transition-none",
  "[[data-today]>&]:font-semibold [[data-today]>&]:after:absolute [[data-today]>&]:after:bottom-1 [[data-today]>&]:after:size-1 [[data-today]>&]:after:rounded-full [[data-today]>&]:after:bg-current",
  "[[data-detail]_[data-today]>&]:after:hidden",
  "[[data-outside]>&]:text-muted-foreground/70",
  "[[data-disabled]>&]:text-muted-foreground/50 [[data-unavailable]>&]:line-through",
  "[[data-selected]:not([data-range-middle])>&]:bg-primary [[data-selected]:not([data-range-middle])>&]:text-primary-foreground",
  "[[data-preview][data-range-end]>&]:bg-primary [[data-preview][data-range-end]>&]:text-primary-foreground [[data-preview][data-range-end]:not([data-range-start])>&]:outline-1 [[data-preview][data-range-end]:not([data-range-start])>&]:-outline-offset-2 [[data-preview][data-range-end]:not([data-range-start])>&]:outline-background",
  "[:focus-visible>&]:ring-2 [:focus-visible>&]:ring-ring/50",
].join(" ");

// A caption-size line 8px under the number, muted, one line tall even when empty so rows align;
// on a filled day it takes the fill's color.
export const calendarDayDetailClasses =
  "mt-2 h-3 text-xs/none font-normal text-muted-foreground [[data-selected]:not([data-range-middle])_&]:text-current [[data-preview][data-range-end]_&]:text-current";

// One highlight for every month on screen. It glides between days and snaps when the months turn.
export const calendarHighlightClasses =
  "pointer-events-none absolute top-0 left-0 z-1 h-(--calendar-highlight-height) w-(--calendar-highlight-width) translate-x-(--calendar-highlight-x) translate-y-(--calendar-highlight-y) rounded-md bg-foreground/6 opacity-0 transition-[translate,width,height,opacity] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] data-visible:opacity-100 motion-reduce:transition-[opacity]";
