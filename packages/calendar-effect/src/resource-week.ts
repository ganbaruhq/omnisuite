import type { Html } from "@effect/ui/html";
import type {
  CalendarEvent,
  CalendarEventInput,
  CalendarNodeInput,
  EventPlacement,
  TimelineRow,
  TimelineSlot,
} from "@omnisuite/calendar-core";
import { Icon } from "@omnisuite/ui/effect/lib/icons";
import { cn } from "cn";
import { Temporal } from "temporal-polyfill";
import { eventClipped, toneDot, toneSurface, type GanttTone } from "./gantt.js";
import { ResourceTimeline } from "./resource-timeline.js";

// A week of resources: a row for each resource and a column for each of seven days, with the
// events of a row drawn over the days they touch, as a month grid draws a week. The week always
// fills the board's width, so there is nothing to scroll sideways: a page moves it a week at a
// time with `steppedWeek`. It is read-only.

const zoned = (moment: string, timeZone: string) => {
  try {
    return Temporal.Instant.from(moment).toZonedDateTimeISO(timeZone);
  } catch {
    return Temporal.ZonedDateTime.from(moment).withTimeZone(timeZone);
  }
};

/**
 * The week that holds `anchor` in `timeZone`, from the start of its first day to the start of
 * the day after its last. `weekStart` is an ISO weekday, Monday (1) by default.
 */
export function weekRangeOf(anchor: string, timeZone = "UTC", weekStart = 1) {
  const day = zoned(anchor, timeZone).toPlainDate();
  const first = day.subtract({ days: (day.dayOfWeek - weekStart + 7) % 7 });
  return {
    start: first.toZonedDateTime(timeZone).toString(),
    end: first.add({ days: 7 }).toZonedDateTime(timeZone).toString(),
  };
}

/** An anchor in the week before or after the one that holds `anchor`. */
export const steppedWeek = (anchor: string, direction: -1 | 1, timeZone = "UTC") =>
  zoned(anchor, timeZone)
    .add({ days: 7 * direction })
    .toString();

export interface ResourceWeekOptions<TData = unknown> {
  /** A moment in the week to show. */
  readonly anchor: string;
  readonly timeZone?: string | undefined;
  /** The ISO weekday the week starts on. Defaults to Monday (1). */
  readonly weekStart?: number | undefined;
  readonly resources: readonly CalendarNodeInput[];
  readonly events: readonly CalendarEventInput<TData>[];
  /** The accessible name of the board, such as "Rooms this week". */
  readonly label: string;
  /** The heading of the resource column, such as "Room". */
  readonly resourceHeader: string;
  /** The accessible name of an event, such as its title and times. */
  readonly eventLabel: (placement: EventPlacement<TData>, timeZone: string) => string;
  readonly eventTone?: ((event: CalendarEvent<TData>) => GanttTone) | undefined;
  /** How many lines of events a row draws before a day counts the rest. Defaults to 3. */
  readonly lineLimit?: number | undefined;
  /** A moment whose day is marked as today. */
  readonly now?: string | undefined;
  /** A collapsed parent shows the events of the rows under it in its own row. */
  readonly stackCollapsed?: boolean | undefined;
  readonly locale?: string | undefined;
  /** Classes for the board, after its own: a height or a border. */
  readonly class?: string | undefined;
}

interface Line<TData> {
  readonly placement: EventPlacement<TData>;
  /** The first and the last slot the event touches. */
  readonly first: number;
  readonly last: number;
  line: number;
}

/**
 * Each event over the slots it touches, on a line that is free in all of them: the earlier
 * first, and of those that start together the longer, so a long event keeps a line near the top.
 */
export function weekLinesOf<TData>(
  slots: readonly Pick<TimelineSlot, "offset" | "span">[],
  placements: readonly EventPlacement<TData>[],
) {
  const edge = 1e-9;
  if (slots.length === 0) return { items: [] as Line<TData>[], lines: 0 };
  const items = placements.map((placement): Line<TData> => {
    const end = placement.offset + placement.span;
    let first = 0;
    while (
      first + 1 < slots.length &&
      slots[first]!.offset + slots[first]!.span <= placement.offset + edge
    )
      first += 1;
    // An event with no length is in the slot it falls in.
    let last = first;
    while (last + 1 < slots.length && slots[last + 1]!.offset < end - edge) last += 1;
    return { placement, first, last, line: 0 };
  });
  items.sort(
    (a, b) => a.first - b.first || b.last - a.last || a.placement.offset - b.placement.offset,
  );
  const taken = slots.map((): boolean[] => []);
  for (const item of items) {
    let line = 0;
    for (let index = item.first; index <= item.last; index++)
      if (taken[index]![line]) {
        line += 1;
        index = item.first - 1;
      }
    item.line = line;
    for (let index = item.first; index <= item.last; index++) taken[index]![line] = true;
  }
  return { items, lines: Math.max(0, ...taken.map((cell) => cell.length)) };
}

// A line is 18px with 2px under it, 6px below the row's top.
const lineTop = (line: number) => 6 + line * 20;
const row = "flex w-full border-b border-border/50";
const sidebar = "w-32 shrink-0 border-e border-border/50 sm:w-52";

/**
 * A `ResourceTimeline` of one week drawn as a grid of days. Invalid input is listed in place of
 * the board.
 */
export const ResourceWeekBoard = <Msg, TData = unknown>(
  h: Html.H<Msg>,
  options: ResourceWeekOptions<TData>,
) => {
  const timeZone = options.timeZone ?? "UTC";
  const locale = options.locale ?? "en-GB";
  const lineLimit = Math.max(1, Math.floor(options.lineLimit ?? 3));
  let range: { start: string; end: string };
  try {
    range = weekRangeOf(options.anchor, timeZone, options.weekStart);
  } catch {
    // Left as given, for the timeline to say what is wrong with it.
    range = { start: options.anchor, end: options.anchor };
  }
  let today: Temporal.PlainDate | undefined;
  try {
    today = options.now ? zoned(options.now, timeZone).toPlainDate() : undefined;
  } catch {
    today = undefined;
  }
  const toneOf = (event: CalendarEvent<any>) => options.eventTone?.(event) ?? "primary";

  return ResourceTimeline(h, {
    props: {
      range,
      slotDuration: "P1D",
      timeZone,
      resources: options.resources,
      events: options.events,
      ...(options.stackCollapsed && { stackCollapsed: true }),
    },
    view: (timeline) => {
      if (timeline.status === "invalid")
        return h.div
          .attr("role", "alert")
          .class("p-4 text-sm text-destructive")
          .children(
            h.ul
              .class("list-disc ps-5")
              .children(
                ...timeline.error.issues.map((issue) =>
                  h.li.children(h.code.children(issue.path.join(".")), `: ${issue.message}`),
                ),
              ),
          );
      const { slots, span } = timeline.timeline;
      const share = (of: number) => `${((of / span) * 100).toFixed(4)}%`;

      const days = (shown: TimelineRow, placements: readonly EventPlacement<any>[] | undefined) => {
        const { items, lines } = weekLinesOf(slots, placements ?? []);
        // What each day has below the lines that are drawn.
        const hidden = slots.map((): string[] => []);
        for (const item of items)
          if (item.line >= lineLimit)
            for (let index = item.first; index <= item.last; index++)
              hidden[index]!.push(item.placement.event.title);
        return h.div
          .attrs({
            role: items.length > 0 ? "list" : undefined,
            "aria-label": items.length > 0 ? shown.resource.title : undefined,
            "data-week-days": "",
          })
          .class("relative flex min-w-0 flex-1")
          .style({ minHeight: `${Math.max(44, lineTop(Math.min(lines, lineLimit)) + 4)}px` })
          .children(
            ...slots.map((slot, index) => {
              const more = hidden[index]!;
              return h.div
                .key(slot.start.toString())
                .attr("data-week-day", slot.start.toPlainDate().toString())
                .class(
                  "min-w-0 border-e border-border/50 px-2 pb-1 text-xs text-muted-foreground last:border-e-0",
                )
                .style({
                  flex: `0 0 ${share(slot.span)}`,
                  paddingBlockStart: more.length > 0 ? `${lineTop(lineLimit)}px` : undefined,
                })
                .children(
                  more.length > 0
                    ? h.span
                        .attrs({ role: "listitem", title: more.join(", "), "data-week-more": "" })
                        .class("block truncate")
                        .children(`+${more.length} more`)
                    : undefined,
                );
            }),
            ...items
              .filter((item) => item.line < lineLimit)
              .map(({ placement, first, last, line }) => {
                const tone = toneOf(placement.event);
                const start = slots[first]!.offset;
                const end = slots[last]!.offset + slots[last]!.span;
                // Clear of the lines of the grid, except where the event goes on past the week.
                const before = placement.startsBefore ? "0px" : "4px";
                const after = placement.endsAfter ? "0px" : "4px";
                return h.div
                  .key(placement.occurrenceId)
                  .attrs({
                    role: "listitem",
                    "aria-label": options.eventLabel(placement, timeZone),
                    title: placement.event.title,
                    "data-week-event": "",
                    "data-event-id": placement.event.id,
                    "data-days": String(last - first + 1),
                    "data-starts-before": placement.startsBefore ? "" : undefined,
                    "data-ends-after": placement.endsAfter ? "" : undefined,
                  })
                  .class(
                    cn(
                      "absolute flex h-[18px] min-w-0 items-center gap-1.5 overflow-hidden px-1.5 text-xs",
                      // As on the month grid: an event over several days is a bar in its tone;
                      // one within a day is a line of text.
                      (last > first || placement.startsBefore || placement.endsAfter) &&
                        cn("rounded-md", toneSurface[tone], eventClipped),
                    ),
                  )
                  .style({
                    top: `${lineTop(line)}px`,
                    insetInlineStart: `calc(${share(start)} + ${before})`,
                    width: `calc(${share(end - start)} - ${before} - ${after})`,
                  })
                  .children(
                    h.span
                      .attr("aria-hidden", "true")
                      .class(cn("size-1.5 shrink-0 rounded-full", toneDot[tone])),
                    h.span.class("truncate font-medium").children(placement.event.title),
                  );
              }),
          );
      };

      const name = (shown: TimelineRow) => {
        const disclosure = timeline.disclosure(
          h.button.class(
            "flex size-6 shrink-0 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring aria-expanded:[&>svg]:rotate-90",
          ),
          shown,
        );
        return h.div
          .class(cn(sidebar, "text-xs"))
          .style({ paddingInlineStart: `${0.5 + shown.depth * 0.4375}rem` })
          .children(
            // On the row's first line, however many lines the row has.
            h.div.class("flex h-9 items-center gap-1 pe-2.5").children(
              disclosure
                ? disclosure.children(
                    Icon(h, "chevron-right").class("size-3.5 transition-transform"),
                  )
                : h.span.attr("aria-hidden", "true").class("w-6 shrink-0"),
              h.span
                .class(
                  cn(
                    "flex-1 truncate font-medium",
                    shown.kind === "group" && "text-muted-foreground",
                  ),
                )
                .attrs({
                  role: shown.kind === "group" ? "heading" : undefined,
                  "aria-level": shown.kind === "group" ? String(shown.depth + 1) : undefined,
                })
                .children(shown.resource.title),
            ),
          );
      };

      const rowOf = (shown: TimelineRow, last: boolean) => {
        const placements =
          timeline.stackOf(shown)?.placements ??
          (shown.kind === "resource" ? shown.placements : undefined);
        // The board's own border closes the last row.
        const line = h.div.key(shown.resource.id).class(cn(row, last && "border-b-0"));
        return shown.kind === "group"
          ? timeline.groupRow(line, shown).children(name(shown), days(shown, placements))
          : timeline.resourceRow(line, shown).children(name(shown), days(shown, placements));
      };

      return timeline.root(h.div).children(
        timeline
          .viewport(
            h.div
              .attr("aria-label", options.label)
              .class(
                cn(
                  "relative isolate max-h-[70vh] rounded-lg border bg-background focus-visible:outline-2 focus-visible:outline-ring",
                  options.class,
                ),
              ),
          )
          .children(
            h.div.class(cn(row, "sticky top-0 z-10 h-14 bg-background text-xs")).children(
              h.div
                .class(cn(sidebar, "flex items-end p-2.5 font-medium text-muted-foreground"))
                .children(h.span.class("truncate").children(options.resourceHeader)),
              timeline.axis(h.div.class("min-w-0 flex-1")).children(
                ...slots.map((slot) => {
                  const date = slot.start.toPlainDate();
                  const current = today?.equals(date) === true;
                  return timeline
                    .axisSlot(
                      h.div
                        .key(slot.start.toString())
                        .attr("aria-current", current ? "date" : undefined)
                        .class(
                          "flex flex-col items-center justify-center gap-0.5 overflow-hidden border-e border-border/50 whitespace-nowrap last:border-e-0",
                        ),
                      slot,
                    )
                    .children(
                      h.span
                        .class("text-muted-foreground")
                        .children(slot.start.toLocaleString(locale, { weekday: "short" })),
                      h.strong
                        .class(
                          cn(
                            "inline-flex size-6 items-center justify-center rounded-md font-medium tabular-nums",
                            current && "bg-primary text-primary-foreground",
                          ),
                        )
                        .children(String(date.day)),
                    );
                }),
              ),
            ),
            timeline
              .rows(h.div)
              .children(
                ...timeline.shownRows.map((item) =>
                  timeline
                    .rowItem(h.div.key(item.row.resource.id), item)
                    .children(rowOf(item.row, item.index === timeline.visibleRows.length - 1)),
                ),
              ),
          ),
      );
    },
  });
};
