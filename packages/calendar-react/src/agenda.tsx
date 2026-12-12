import { agendaOf, agendaPeriodOf, type AgendaView } from "@omnisuite/calendar-core";
import { Badge } from "@omnisuite/ui/components/badge";
import { layerCardSecondaryClasses } from "@omnisuite/ui/lib/recipes/layer-card";
import { tableRowClasses } from "@omnisuite/ui/lib/recipes/table";
import { useMemo, type ReactNode } from "react";
import { Temporal } from "temporal-polyfill";

export interface AgendaEvent {
  readonly id: string;
  readonly title: string;
  /** ISO instants with offsets. The end is exclusive. */
  readonly start: string;
  readonly end: string;
}

interface Period {
  /** Local ISO date in the period to display. */
  readonly anchor: string;
  readonly view: AgendaView;
  /** ISO weekday, Monday (1) by default. */
  readonly weekStart?: number;
}

/** The inclusive local dates to request from a date-filtered API. */
export function agendaRange({ anchor, view, weekStart = 1 }: Period) {
  const period = agendaPeriodOf({ anchor: Temporal.PlainDate.from(anchor), view, weekStart });
  return { from: period.start.toString(), to: period.end.subtract({ days: 1 }).toString() };
}

export interface AgendaProps<T extends AgendaEvent = AgendaEvent> extends Period {
  readonly events: readonly T[];
  readonly timeZone: string;
  readonly locale?: string;
  readonly today?: string;
  readonly todayLabel?: string;
  readonly empty?: ReactNode;
  /** When set, include unoccupied days in an otherwise occupied period. */
  readonly emptyDay?: ReactNode;
  readonly renderEvent?: (event: T, time: string) => ReactNode;
  readonly invalid?: ReactNode;
}

/** The read-only agenda list. The parent controls the period and owns the scroll area. */
export function Agenda<T extends AgendaEvent>({
  anchor,
  view,
  weekStart = 1,
  timeZone,
  locale = "en-GB",
  today = Temporal.Now.plainDateISO(timeZone).toString(),
  todayLabel = "Today",
  events,
  empty = "No events in this period.",
  emptyDay,
  invalid = "Could not display these events.",
  renderEvent,
}: AgendaProps<T>) {
  const agenda = useMemo(() => {
    try {
      return agendaOf({
        anchor: Temporal.PlainDate.from(anchor),
        view,
        weekStart,
        timeZone,
        events: events.map((event) => ({
          id: event.id,
          title: event.title,
          start: Temporal.Instant.from(event.start),
          end: Temporal.Instant.from(event.end),
          original: event,
        })),
      });
    } catch (error) {
      if (error instanceof RangeError) return null;
      throw error;
    }
  }, [anchor, view, weekStart, timeZone, events]);

  if (!agenda) return <div role="alert">{invalid}</div>;
  if (!agenda.days.length) return <>{empty}</>;

  const entriesByDay = new Map(agenda.days.map((day) => [day.date.toString(), day.entries]));
  const dates: Temporal.PlainDate[] = [];
  for (
    let date = agenda.start;
    Temporal.PlainDate.compare(date, agenda.end) < 0;
    date = date.add({ days: 1 })
  ) {
    if (emptyDay !== undefined || entriesByDay.has(date.toString())) dates.push(date);
  }

  return (
    <div
      data-agenda-root=""
      data-agenda-view={view}
      className="bg-background text-sm text-foreground"
    >
      {dates.map((date, index) => {
        const iso = date.toString();
        const current = iso === today;
        const entries = entriesByDay.get(iso);
        const label = date.toLocaleString(locale, {
          weekday: "long",
          day: "2-digit",
          month: "2-digit",
        });
        return (
          <div key={iso} data-agenda-group={iso}>
            {view === "year" && date.month !== dates[index - 1]?.month && (
              <h3 className="border-b px-4 py-3 text-sm font-semibold">
                {date.toLocaleString(locale, { month: "long", year: "numeric" })}
              </h3>
            )}
            <h4
              data-agenda-day={iso}
              aria-current={current ? "date" : undefined}
              className={[
                ...layerCardSecondaryClasses,
                "sticky top-0 z-10 justify-between border-b border-border bg-elevated aria-[current=date]:text-foreground",
              ].join(" ")}
            >
              <time dateTime={iso}>{label}</time>
              {current && (
                <Badge
                  variant="color"
                  size="sm"
                  className="bg-primary text-primary-foreground ring-transparent"
                >
                  {todayLabel}
                </Badge>
              )}
            </h4>
            {entries ? (
              <ul aria-label={label}>
                {entries.map(({ event, time }) => (
                  <li
                    key={event.id}
                    data-event-id={event.id}
                    className={[
                      ...tableRowClasses,
                      "flex min-h-10 items-start gap-3 border-border px-4 py-2",
                    ].join(" ")}
                  >
                    {renderEvent ? (
                      renderEvent(event.original, time)
                    ) : (
                      <>
                        <span className="shrink-0 text-muted-foreground tabular-nums">{time}</span>
                        <span
                          aria-hidden="true"
                          className="mt-1.5 size-2 shrink-0 rounded-full bg-primary"
                        />
                        <span className="min-w-0 font-medium wrap-break-word">{event.title}</span>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="border-b border-border px-4 py-2 text-muted-foreground">
                {emptyDay}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
