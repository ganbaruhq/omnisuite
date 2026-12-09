import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import {
  Calendar,
  CalendarGrid,
  CalendarHeader,
  CalendarMonths,
  type CalendarValue,
} from "@omnisuite/ui/components/calendar";

const today = "2026-10-16";
const booked = ["2026-10-08", { from: "2026-10-20", to: "2026-10-22" }];
const priceOf = (date: string) => `$${80 + ((Number(date.slice(8)) * 7) % 5) * 10}`;

const meta = { title: "React/Form/Calendar" } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => <Calendar today={today} defaultValue={today} />,
};

function Stay() {
  const [range, setRange] = React.useState<CalendarValue>(["2026-10-24", "2026-10-28"]);
  return (
    <div className="grid gap-2">
      <Calendar
        mode="range"
        months={2}
        pageBy="page"
        monthFormat="short"
        today={today}
        min={today}
        unavailable={booked}
        minDays={2}
        value={range}
        onValueChange={setRange}
      />
      <output className="px-2 text-xs text-muted-foreground">
        {Array.isArray(range) ? range.join(" → ") : "Pick a check-in day"}
      </output>
    </div>
  );
}

export const Range: Story = { render: () => <Stay /> };

export const Booked: Story = {
  render: () => <Calendar today={today} unavailable={[...booked, { weekday: [0] }]} />,
};

export const Prices: Story = {
  render: () => (
    <Calendar mode="range" today={today} min={today} detail={priceOf} unavailable={booked} />
  ),
};

export const WeekNumbers: Story = {
  render: () => <Calendar today={today} weekStartsOn={1} showWeekNumber defaultValue={today} />,
};

export const Multiple: Story = {
  render: () => (
    <Calendar mode="multiple" today={today} defaultValue={["2026-10-07", "2026-10-16"]} />
  ),
};

export const Sizes: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-6">
      {(["sm", "default", "lg"] as const).map((size) => (
        <Calendar key={size} size={size} today={today} defaultValue={today} />
      ))}
    </div>
  ),
};

/** The parts, composed: a bordered surface with the header under the months. */
export const Composed: Story = {
  render: () => (
    <Calendar months={2} today={today} className="rounded-lg border">
      <CalendarMonths>
        <CalendarGrid offset={0} />
        <CalendarGrid offset={1} />
      </CalendarMonths>
      <CalendarHeader />
    </Calendar>
  ),
};
