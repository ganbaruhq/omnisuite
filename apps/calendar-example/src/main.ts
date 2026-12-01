import { mountAgendaExample } from "./agenda-example";
import { mountDayGridExample } from "./day-grid-example";
import { mountBoard } from "./mount";
import { frontDeskProps } from "./props";
import { mountRoomWeekExample } from "./room-week-example";
import { mountThemeSwitcher } from "./theme-switcher";
import { mountTimeGridExample } from "./time-grid-example";
import "./styles.css";

// Five views drawn by `@omnisuite/calendar-effect`, one under the other. First a board: the front
// desk's nested rooms, with no end in time. It loads each window as the viewer nears it.
// `props.ts` has two more to swap in: `housekeepingProps` loads its rooms a page at a time,
// `everyBedProps` has hundreds of rows. Then the same rooms a week at a time, as a grid of days,
// and one calendar three ways: by the hour, by the day, and as an agenda.
const root = document.getElementById("root")!;
root.className = "mx-auto max-w-6xl space-y-10 p-4 sm:p-8";
const section = () => root.appendChild(document.createElement("div"));
// Above them all, the theme: the default one, or flat, with square corners and no shadows.
mountThemeSwitcher(section());
const props = frontDeskProps();
mountBoard(section(), {
  ...props,
  // A drag or a resize moves by a quarter of an hour here; the sample's own step is an hour.
  editing: props.editing && { ...props.editing, snap: "PT15M" },
  endless: true,
  // A collapsed floor or room shows the stays under it, stacked in its own row.
  stackCollapsed: true,
});
mountRoomWeekExample(section());
mountTimeGridExample(section());
mountDayGridExample(section());
mountAgendaExample(section());
