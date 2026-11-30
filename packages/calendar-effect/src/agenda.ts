import { Mount, UiSchema } from "@effect/ui";
import { Html } from "@effect/ui/html";
import {
  agendaOf,
  agendaPeriodOf,
  stepAgendaAnchor,
  decodeTimelineResult,
  type CalendarEvent,
  type CalendarEventInput,
} from "@omnisuite/calendar-core";
import { Switch } from "@omnisuite/ui/effect/components/switch";
import { Effect, Queue, Schema, Stream } from "effect";
import { Temporal } from "temporal-polyfill";
import { cn } from "cn";
import {
  GanttNavigation,
  GanttToolbar,
  SegmentedControl,
  toneDot,
  type GanttTone,
} from "./gantt.js";
import { declared, isArray, isFunction } from "./schema.js";

const views = ["year", "month", "week"] as const;
const View = Schema.Literals(views);
const Message = UiSchema.TaggedEnum({
  PickView: { view: View },
  Previous: {},
  Next: {},
  Today: {},
  ToggledEndless: { checked: Schema.Boolean },
  SawEdge: { edge: Schema.Literals(["start", "end"]), visible: Schema.Boolean },
  SawTop: { date: Schema.String },
});
export const AgendaProps = Schema.Struct({
  events: declared<readonly CalendarEventInput[]>(isArray),
  now: Schema.String,
  timeZone: Schema.String,
  /** ISO date. Defaults to the local date of now. */
  anchor: Schema.optional(Schema.String),
  view: Schema.optional(View),
  weekStart: Schema.optional(Schema.Number),
  /**
   * Given, the toolbar has an "Infinite scroll" switch that starts on or off. On, the list goes on
   * into the periods before and after as the viewer nears either end, until no event is earlier
   * or later, and the title and the arrows follow the period at the top of the list.
   */
  endless: Schema.optional(Schema.Boolean),
  eventTone: Schema.optional(declared<(event: CalendarEvent) => GanttTone>(isFunction)),
  class: Schema.optional(Schema.String),
});
export type AgendaProps = typeof AgendaProps.Type;

const todayOf = (props: Pick<AgendaProps, "now" | "timeZone">) =>
  Temporal.Instant.from(props.now).toZonedDateTimeISO(props.timeZone).toPlainDate();

/**
 * Follows whether an end of the list is near: inside the agenda's scroll area or within one more
 * height of it above or below, so the next period is drawn before the viewer runs out of list.
 * Looked at on mount, on a scroll, and when layout moves the end with no scroll.
 */
const WatchAgendaEdge = Mount.makeStream("WatchAgendaEdge", {}, (node: unknown) => {
  if (
    typeof HTMLElement === "undefined" ||
    !(node instanceof HTMLElement) ||
    typeof IntersectionObserver === "undefined"
  )
    return Stream.never as Stream.Stream<boolean>;
  return Stream.callback<boolean>((queue) =>
    Effect.acquireRelease(
      Effect.sync(() => {
        const scroller = node.closest("[data-agenda-scroll]");
        let wasVisible: boolean | undefined;
        const look = () => {
          const box = node.getBoundingClientRect();
          const view = scroller?.getBoundingClientRect();
          const visible =
            !view ||
            (box.top <= view.bottom + view.height && box.bottom >= view.top - view.height);
          if (visible === wasVisible) return;
          wasVisible = visible;
          Queue.offerUnsafe(queue, visible);
        };
        const observer = new IntersectionObserver(look, {
          root: scroller,
          rootMargin: "100% 0px 100% 0px",
        });
        observer.observe(node);
        scroller?.addEventListener("scroll", look, { passive: true });
        look();
        return () => {
          observer.disconnect();
          scroller?.removeEventListener("scroll", look);
        };
      }),
      (stop) => Effect.sync(stop),
    ),
  );
});

/**
 * Says which day is at the top of the agenda's scroll area ("" for a list with no day), and holds
 * that day where it is when the list changes around it: a period drawn above would otherwise
 * push it down. A list that no longer has the day starts from its top.
 */
const WatchAgendaTop = Mount.makeStream("WatchAgendaTop", {}, (node: unknown) => {
  const scroller =
    typeof HTMLElement !== "undefined" && node instanceof HTMLElement
      ? node.closest<HTMLElement>("[data-agenda-scroll]")
      : null;
  if (!scroller || typeof MutationObserver === "undefined")
    return Stream.never as Stream.Stream<string>;
  return Stream.callback<string>((queue) =>
    Effect.acquireRelease(
      Effect.sync(() => {
        let held: { readonly date: string; readonly offset: number } | undefined;
        let said: string | undefined;
        const offsetOf = (group: Element) =>
          group.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
        const look = () => {
          const top = scroller.getBoundingClientRect().top;
          const group = [...scroller.querySelectorAll<HTMLElement>("[data-agenda-group]")].find(
            (candidate) => candidate.getBoundingClientRect().bottom > top + 1,
          );
          const date = group?.dataset.agendaGroup ?? "";
          held = group && date ? { date, offset: offsetOf(group) } : undefined;
          if (date === said) return;
          said = date;
          Queue.offerUnsafe(queue, date);
        };
        const hold = () => {
          const group =
            held && scroller.querySelector(`[data-agenda-group="${held.date}"]`);
          if (group && held) scroller.scrollTop += offsetOf(group) - held.offset;
          else scroller.scrollTop = 0;
          look();
        };
        const observer = new MutationObserver(hold);
        observer.observe(scroller, { childList: true, subtree: true });
        scroller.addEventListener("scroll", look, { passive: true });
        look();
        return () => {
          observer.disconnect();
          scroller.removeEventListener("scroll", look);
        };
      }),
      (stop) => Effect.sync(stop),
    ),
  );
});

/** A read-only agenda with its own period navigation; no event measurements or observers. */
export const Agenda = Html.component({
  name: "Agenda",
  props: AgendaProps,
  model: Schema.Struct({
    anchor: Schema.String,
    view: View,
    endless: Schema.Boolean,
    /** The periods shown before the anchored one. */
    before: Schema.Number,
    /** The periods shown after the anchored one. */
    more: Schema.Number,
    /** The day at the top of an endless list, once it is known; "" when the list has no day. */
    top: Schema.optional(Schema.String),
  }),
  message: Message,
}).make({
  init: ({ props }) => ({
    anchor: props.anchor ?? todayOf(props).toString(),
    view: props.view ?? "month",
    endless: props.endless ?? false,
    before: 0,
    more: 0,
  }),
  update: {
    PickView: ($, { view }) =>
      $.evolve({ view, anchor: $.model.top || $.model.anchor, before: 0, more: 0, top: undefined }),
    Previous: ($) =>
      $.evolve({
        anchor: stepAgendaAnchor(
          Temporal.PlainDate.from($.model.top || $.model.anchor),
          $.model.view,
          -1,
        ).toString(),
        before: 0,
        more: 0,
        top: undefined,
      }),
    Next: ($) =>
      $.evolve({
        anchor: stepAgendaAnchor(
          Temporal.PlainDate.from($.model.top || $.model.anchor),
          $.model.view,
          1,
        ).toString(),
        before: 0,
        more: 0,
        top: undefined,
      }),
    Today: ($) =>
      $.evolve({ anchor: todayOf($.props).toString(), before: 0, more: 0, top: undefined }),
    // Switched off, the list is the one period the viewer was looking at.
    ToggledEndless: ($, { checked }) =>
      $.evolve({
        endless: checked,
        anchor: $.model.top || $.model.anchor,
        before: 0,
        more: 0,
        top: undefined,
      }),
    // An end is only watched while an event lies beyond it, so each sighting adds one period.
    SawEdge: ($, { edge, visible }) =>
      !visible || !$.model.endless
        ? $.model
        : edge === "start"
          ? $.evolve({ before: $.model.before + 1 })
          : $.evolve({ more: $.model.more + 1 }),
    SawTop: ($, { date }) => ($.model.endless ? $.evolve({ top: date }) : $.model),
  },
  view: (h, model) => {
    const props = h.props;
    const options = {
      anchor: Temporal.PlainDate.from(model.anchor),
      view: model.view,
      timeZone: props.timeZone,
      weekStart: props.weekStart ?? 1,
    };
    const period = agendaPeriodOf(options);
    // The anchored period, with one more on a side for each time the viewer neared that end.
    const anchors = [options.anchor];
    for (let added = 0; added < (model.endless ? model.before : 0); added++)
      anchors.unshift(stepAgendaAnchor(anchors[0]!, model.view, -1));
    for (let added = 0; added < (model.endless ? model.more : 0); added++)
      anchors.push(stepAgendaAnchor(anchors.at(-1)!, model.view, 1));
    const first = agendaPeriodOf({ ...options, anchor: anchors[0]! });
    const last = agendaPeriodOf({ ...options, anchor: anchors.at(-1)! });
    // An endless list is titled by the period at its top.
    const shown =
      model.endless && model.top
        ? agendaPeriodOf({ ...options, anchor: Temporal.PlainDate.from(model.top) })
        : period;
    const decoded = decodeTimelineResult({
      events: props.events,
      resources: [],
      timeZone: props.timeZone,
      range: {
        start: first.start.toZonedDateTime(props.timeZone).toString(),
        end: last.end.toZonedDateTime(props.timeZone).toString(),
      },
      slotDuration: "P1D",
    });
    const agenda =
      decoded._tag === "Success"
        ? {
            days: anchors.flatMap(
              (anchor) => agendaOf({ ...options, anchor, events: decoded.success.events }).days,
            ),
          }
        : undefined;
    const shownEnd = last.end.toZonedDateTime(props.timeZone).toInstant();
    const shownStart = first.start.toZonedDateTime(props.timeZone).toInstant();
    const events = model.endless && decoded._tag === "Success" ? decoded.success.events : [];
    const hasLater = events.some((event) => Temporal.Instant.compare(event.end, shownEnd) > 0);
    const hasEarlier = events.some(
      (event) => Temporal.Instant.compare(event.start, shownStart) < 0,
    );
    const edge = (side: "start" | "end", count: number) =>
      // Keyed by the periods shown, so each one added looks for the end again.
      h.div
        .key(`${side}-${count}`)
        .attr("data-agenda-edge", side)
        .class("h-px")
        .onMount(
          WatchAgendaEdge().pipe(
            Mount.map((visible) => Message.SawEdge({ edge: side, visible })),
          ),
        );
    const today = todayOf(props);
    return h.section
      .attrs({ "data-agenda-root": "", "data-agenda-view": model.view, "aria-label": "Agenda" })
      .class(
        cn("overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs", props.class),
      )
      .children(
        h.div.class("p-4").children(
          GanttToolbar(h, {
            title: shown.title,
            controls: [
              ...(props.endless === undefined
                ? []
                : [
                    h.label
                      .class("flex items-center gap-2 text-xs font-medium text-muted-foreground")
                      .children(
                        Switch(h, {
                          props: { checked: model.endless },
                          size: "sm",
                          onToggle: ({ checked }) => Message.ToggledEndless({ checked }),
                          view: (parts) => parts.box(h),
                        }),
                        "Infinite scroll",
                      ),
                  ]),
              GanttNavigation(h, {
                onToday: Message.Today(),
                onPrevious: Message.Previous(),
                onNext: Message.Next(),
              }),
              SegmentedControl(h, {
                label: "Agenda view",
                value: model.view,
                items: views.map((value) => ({
                  value,
                  label: value.charAt(0).toUpperCase() + value.slice(1),
                })),
                onPick: (view) => Message.PickView({ view }),
              }),
            ],
          }),
        ),
        h.div
          .attrs({
            "data-agenda-scroll": "",
            tabindex: "0",
            role: "region",
            "aria-label": shown.title,
          })
          .class(
            // The agenda holds its own place when a period is drawn above (`WatchAgendaTop`).
            "max-h-[60vh] min-h-32 overflow-auto border-t [overflow-anchor:none] focus-visible:outline-2 focus-visible:outline-ring",
          )
          .children(
            // Nothing is drawn above until the day to hold in place is known.
            hasEarlier && model.top !== undefined ? edge("start", model.before) : undefined,
            !agenda
              ? h.p
                  .attr("role", "alert")
                  .class("p-6 text-sm text-destructive")
                  .children("Could not display these events.")
              : agenda.days.length === 0
                ? h.p
                    .attr("role", "status")
                    .class("p-10 text-center text-xs text-muted-foreground")
                    .children("No events in this period.")
                : h.div.children(
                    ...agenda.days.map((day, index) =>
                      // The last row of the last day leaves the bottom line to the card.
                      h.div
                        .key(day.date.toString())
                        .attr("data-agenda-group", day.date.toString())
                        .class("group")
                        .children(
                          model.view === "year" &&
                            day.monthLabel !== agenda.days[index - 1]?.monthLabel
                            ? h.h3
                                .attr("data-agenda-month", day.date.toString().slice(0, 7))
                                .class(
                                  "border-b border-border/50 px-4 pt-4 pb-2 text-sm font-semibold",
                                )
                                .children(day.monthLabel)
                            : undefined,
                          h.h4
                            .attrs({
                              "data-agenda-day": day.date.toString(),
                              "aria-current": day.date.equals(today) ? "date" : undefined,
                            })
                            .class(
                              // As a group's row on the board, and under the scroll's top edge.
                              "sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border/50 bg-muted/90 px-4 py-2 text-xs font-medium text-muted-foreground backdrop-blur-md",
                            )
                            .children(
                              h.span
                                .class(cn(day.date.equals(today) && "text-primary"))
                                .children(day.dateLabel, day.date.equals(today) ? " · Today" : ""),
                              h.span.children(day.weekday),
                            ),
                          h.ul.attr("aria-label", day.dateLabel).children(
                            ...day.entries.map((entry) => {
                              const tone = props.eventTone?.(entry.event) ?? "primary";
                              return h.li
                                .key(entry.event.id)
                                .attrs({ "data-event-id": entry.event.id, "data-tone": tone })
                                .class(
                                  "flex min-h-9 items-start gap-3 border-b border-border/50 px-4 py-2 text-xs transition-colors group-last:last:border-b-0 hover:bg-muted/40",
                                )
                                .children(
                                  h.span
                                    .class(
                                      "w-28 shrink-0 leading-5 text-muted-foreground tabular-nums sm:w-44",
                                    )
                                    .children(entry.time),
                                  h.span
                                    .attr("aria-hidden", "true")
                                    .class(
                                      cn("mt-1.5 size-2 shrink-0 rounded-full", toneDot[tone]),
                                    ),
                                  h.span
                                    .class("min-w-0 leading-5 font-medium break-words")
                                    .children(entry.event.title),
                                );
                            }),
                          ),
                        ),
                    ),
                  ),
            hasLater ? edge("end", model.more) : undefined,
            model.endless
              ? h.div
                  .key("top")
                  .attr("hidden", "")
                  .onMount(WatchAgendaTop().pipe(Mount.map((date) => Message.SawTop({ date }))))
              : undefined,
          ),
      );
  },
});
