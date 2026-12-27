import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { CapacityTimeline, type CapacityEvent } from "@omnisuite/calendar-react";

const at = (time: string) => `2026-12-14T${time}+07:00`;
const session = (
  id: string,
  title: string,
  resourceId: string,
  from: string,
  to: string,
): CapacityEvent => ({ id, title, resourceIds: [resourceId], start: at(from), end: at(to) });

const resources = [
  { id: "main", title: "Zoom – Main campus", capacity: 2 },
  { id: "online", title: "Zoom – Online classes", capacity: 3 },
  { id: "backup", title: "Zoom – Backup", capacity: 1 },
  { id: "webinar", title: "Webinar hall" },
];

const events = [
  session("1", "IELTS Foundation 12", "main", "08:00", "10:00"),
  session("2", "Grammar 04", "main", "08:30", "10:30"),
  session("3", "Speaking Club", "main", "09:00", "11:00"),
  session("4", "Writing Clinic", "main", "09:30", "10:30"),
  session("5", "IELTS Intensive 07", "main", "10:30", "12:30"),
  session("6", "Pronunciation 21", "online", "08:00", "09:30"),
  session("7", "TOEIC 600", "online", "08:00", "10:00"),
  session("8", "Reading 15", "online", "09:00", "11:00"),
  session("9", "Teacher training", "backup", "13:00", "15:00"),
  session("10", "Mock test briefing", "backup", "14:30", "16:00"),
  session("11", "Open day", "webinar", "09:00", "12:00"),
];

const meta = {
  title: "React/Components/Capacity timeline",
  component: CapacityTimeline,
  parameters: { layout: "padded" },
  args: {
    label: "Zoom accounts on 14 December",
    resourceHeader: "Account",
    start: at("08:00"),
    end: at("18:00"),
    timeZone: "Asia/Ho_Chi_Minh",
    resources,
    events,
  },
} satisfies Meta<typeof CapacityTimeline>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Sessions over an account's limit sit in a red row under it. */
export const OverLimit: Story = {};

/** Drag an event to another time or account, or focus it and press Enter, arrows, Enter. */
export const DragAndDrop: Story = {
  render: function Movable(args) {
    const [moved, setMoved] = useState(args.events);
    return (
      <CapacityTimeline
        {...args}
        events={moved}
        onEventMove={({ event, start, end, resourceIds }) =>
          setMoved((current) =>
            current.map((item) =>
              item.id === event.id ? { ...item, start, end, resourceIds } : item,
            ),
          )
        }
      />
    );
  },
};

/** Tinted by default, or white with a border. */
export const Variants: Story = {
  render: (args) => (
    <div className="grid gap-6">
      <CapacityTimeline {...args} label="Tinted" eventVariant="tinted" />
      <CapacityTimeline {...args} label="Outline" eventVariant="outline" />
    </div>
  ),
};

/** White events with a border. */
export const Outline: Story = { args: { eventVariant: "outline" } };

export const WithinLimit: Story = {
  args: { events: events.filter(({ id }) => !["3", "4", "10"].includes(id)) },
};

/** Two days in a short scroll area: the axis and the account column stay in view. */
export const Scrolling: Story = {
  args: { end: "2026-12-15T18:00+07:00", className: "max-h-64" },
};
