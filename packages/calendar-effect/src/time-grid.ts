import { Component, Mount, UiSchema } from "@effect/ui";
import { Html } from "@effect/ui/html";
import {
  decodeTimelineResult,
  editCapabilityOf,
  resizableEdgesOf,
  TimelineInputError,
  type EditingInput,
  timeGridLayout,
  timeGridMinuteOf,
  type CalendarEvent,
  type CalendarEventInput,
  type TimeGridView,
} from "@omnisuite/calendar-core";
import { cn } from "cn";
import { Effect, Schema, Stream } from "effect";
import { Temporal } from "temporal-polyfill";
import {
  eventClipped,
  GanttNavigation,
  GanttToolbar,
  SegmentedControl,
  toneSurface,
  type GanttTone,
} from "./gantt.js";
import {
  decodeEditing,
  EditorEvents,
  editorViewOf,
  reconcileGesture,
  type EditorContext,
} from "./editor.js";
import { applyTimeGridFact, idleTimeGridEditor, timeGridEditorFields } from "./time-grid-editor.js";
import { minuteHeight, TimeGridFact, TimeGridPointer } from "./time-grid-pointer.js";
import { draggedOriginal } from "./host.js";
import { remembering } from "./remember.js";
import { declared, isArray, isFunction, isObject } from "./schema.js";

const pixelsPerMinute = minuteHeight;
const dayHeight = 1440 * pixelsPerMinute;
// An event is a block in a pale wash of its tone.
// As a card on the board: a drag must not select the text it passes over.
const eventBlock =
  "select-none " +
  "overflow-hidden rounded-md text-xs focus-visible:z-20 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring";
const line = "border-border";
// An all-day bar and the lane it sits in: 2px between bars, 3px above the first.
const allDayBar = 32;
const allDayLane = allDayBar + 2;
// As other calendars lay a day out. A strip at the end of each day stays bare, so a time that
// already has an event can still be clicked or dragged on. Events that overlap share the rest in
// columns, and each one that has a column after it runs on under that column, so the later event
// lies on top of the earlier one with its start still showing.
const dayGutter = 12;
const pieceColumns = (piece: { column: number; columnCount: number; columnSpan: number }) => {
  const left = piece.column / piece.columnCount;
  const last = piece.column + piece.columnSpan >= piece.columnCount;
  const width = last ? 1 - left : Math.min(1 - left, (piece.columnSpan / piece.columnCount) * 1.7);
  return {
    left: `calc((100% - ${dayGutter}px) * ${left} + 2px)`,
    width: `calc((100% - ${dayGutter}px) * ${width} - 4px)`,
  };
};
// A gap of 2px from the lines above and below (the line itself takes the first pixel); none at
// an edge where the event runs on into another day.
const pieceBox = (piece: {
  offset: number;
  span: number;
  startsBefore: boolean;
  endsAfter: boolean;
}) => {
  const above = piece.startsBefore ? 0 : 3;
  const below = piece.endsAfter ? 0 : 2;
  return {
    top: `${piece.offset * pixelsPerMinute + above}px`,
    height: `${piece.span * pixelsPerMinute - above - below}px`,
  };
};

const OpenWorkingHours = Mount.makeStream("TimeGridWorkingHours", {}, (node: HTMLElement) =>
  Stream.fromEffect(
    Effect.sync(() => {
      node.scrollTop = 7 * 60 * pixelsPerMinute;
      return Component.noop;
    }),
  ),
);

const Message = UiSchema.TaggedEnum({
  Edit: { fact: TimeGridFact },
  Previous: {},
  Next: {},
  Today: {},
  PickView: { view: Schema.Literals(["week", "day"]) },
});

const dateOf = (value: string, timeZone: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? Temporal.PlainDate.from(value)
    : Temporal.Instant.from(value).toZonedDateTimeISO(timeZone).toPlainDate();

export const TimeGridProps = Schema.Struct({
  events: declared<readonly CalendarEventInput[]>(isArray),
  /** Moment for today's highlight, the now line and the Today button. */
  now: Schema.String,
  timeZone: Schema.optional(Schema.String),
  anchor: Schema.optional(Schema.String),
  view: Schema.optional(Schema.Literals(["week", "day"])),
  /** ISO weekday; Monday = 1 (default), Sunday = 7. */
  weekStart: Schema.optional(Schema.Number),
  eventTone: Schema.optional(declared<(event: CalendarEvent) => GanttTone>(isFunction)),
  label: Schema.optional(Schema.String),
  /** Enables proposal-based editing. Invalid options render an invalid view. */
  editing: Schema.optional(declared<EditingInput>(isObject)),
});
export type TimeGridProps = typeof TimeGridProps.Type;
export const TimeGridEvents = EditorEvents;
export type TimeGridEvents = typeof TimeGridEvents.Type;

// A gesture asks for these on every pointer move, and they change only with what is listed.
const contexts = remembering<EditorContext | undefined>();
const timelines = remembering<ReturnType<typeof decodeTimelineResult>>();
const layouts = remembering<ReturnType<typeof timeGridLayout>>();
const previews = remembering<ReturnType<typeof timeGridLayout>>();

const contextOf = (
  props: TimeGridProps,
  anchor: string,
  view: TimeGridView,
): EditorContext | undefined =>
  contexts(props.events, [anchor, view, props.timeZone, props.weekStart, props.editing], () =>
    freshContextOf(props, anchor, view),
  );
const freshContextOf = (
  props: TimeGridProps,
  anchor: string,
  view: TimeGridView,
): EditorContext | undefined => {
  const editing = decodeEditing(props.editing, undefined);
  if (!editing || editing instanceof TimelineInputError) return undefined;
  const layout = timeGridLayout({
    events: [],
    anchor,
    view,
    timeZone: props.timeZone ?? "UTC",
    weekStart: props.weekStart ?? 1,
  });
  const resources = [...new Set(props.events.flatMap((event) => event.resourceIds))].map((id) => ({
    id,
    title: id,
  }));
  const decoded = decodeTimelineResult({
    range: { start: layout.days[0]!.start.toString(), end: layout.days.at(-1)!.end.toString() },
    slotDuration: "P1D",
    resources,
    events: props.events,
    timeZone: props.timeZone ?? "UTC",
  });
  return decoded._tag === "Success"
    ? { timeline: decoded.success, editing, rows: decoded.success.rows, describe: undefined }
    : undefined;
};

/** A week/day calendar; optional editing emits proposals for the application to apply. */
export const TimeGrid = Html.component({
  name: "TimeGrid",
  props: TimeGridProps,
  model: Schema.Struct({
    ...timeGridEditorFields,
    anchor: Schema.String,
    view: Schema.Literals(["week", "day"]),
  }),
  message: Message,
  events: TimeGridEvents,
}).make({
  init: ({ props }) => ({
    ...idleTimeGridEditor,
    anchor: dateOf(props.anchor ?? props.now, props.timeZone ?? "UTC").toString(),
    view: props.view ?? "week",
  }),
  update: {
    Edit: ($, { fact }) => {
      const step = applyTimeGridFact(
        $.model,
        contextOf($.props, $.model.anchor, $.model.view),
        fact,
      );
      return $.set(step.state).emit(...step.notices);
    },
    Previous: ($) =>
      $.evolve({
        gesture: undefined,
        anchor: Temporal.PlainDate.from($.model.anchor)
          .subtract({ days: $.model.view === "week" ? 7 : 1 })
          .toString(),
      }),
    Next: ($) =>
      $.evolve({
        anchor: Temporal.PlainDate.from($.model.anchor)
          .add({ days: $.model.view === "week" ? 7 : 1 })
          .toString(),
      }),
    Today: ($) =>
      $.evolve({
        gesture: undefined,
        anchor: dateOf($.props.now, $.props.timeZone ?? "UTC").toString(),
      }),
    PickView: ($, { view }) => $.evolve({ view, gesture: undefined }),
  },
  view: (h, model) => {
    const props = h.props;
    const timeZone = props.timeZone ?? "UTC";
    try {
      const editing = decodeEditing(props.editing, undefined);
      if (editing instanceof TimelineInputError)
        return h.div
          .attrs({ role: "alert", "data-status": "invalid" })
          .class("rounded-md border p-4 text-sm text-destructive")
          .children(editing.message);
      const context = contextOf(props, model.anchor, model.view);
      model = reconcileGesture(model, context).state;
      const editor = context ? editorViewOf(model, context).editor : undefined;
      const evaluation = model.gesture?.preview?.evaluation;
      const options = {
        anchor: model.anchor,
        timeZone,
        view: model.view,
        weekStart: props.weekStart ?? 1,
        minEventMinutes: 40,
      };
      const empty = timeGridLayout({ ...options, events: [] });
      const first = empty.days[0]!;
      const last = empty.days.at(-1)!;
      const shown = [model.anchor, model.view, timeZone, options.weekStart];
      const decoded = timelines(props.events, shown, () =>
        decodeTimelineResult({
          range: { start: first.start.toString(), end: last.end.toString() },
          slotDuration: "P1D",
          timeZone,
          resources: [],
          events: props.events,
        }),
      );
      if (decoded._tag === "Failure")
        return h.div
          .attrs({ role: "alert", "data-status": "invalid" })
          .class("rounded-md border p-4 text-sm text-destructive")
          .children(decoded.failure.message);
      const originalLayout = layouts(props.events, shown, () =>
        timeGridLayout({ ...options, events: decoded.success.events }),
      );
      const proposal = evaluation?.proposal;
      const original = decoded.success.events.find((event) => event.id === proposal?.eventId);
      const preview =
        proposal && original
          ? previews(
              props.events,
              [...shown, proposal.eventId, proposal.after.start, proposal.after.end],
              () =>
                timeGridLayout({
                  ...options,
                  events: decoded.success.events.map((event) =>
                    event.id === original.id
                      ? {
                          ...event,
                          start: Temporal.Instant.from(proposal.after.start),
                          end: Temporal.Instant.from(proposal.after.end),
                        }
                      : event,
                  ),
                }),
            )
          : undefined;
      // The source keeps its place, disabled, while its neighbours make room for the preview.
      // It comes first, so that it lies under them.
      const layout =
        preview && proposal
          ? {
              ...originalLayout,
              allDayLaneCount: Math.max(originalLayout.allDayLaneCount, preview.allDayLaneCount),
              allDay: [
                ...originalLayout.allDay.filter((bar) => bar.event.id === proposal.eventId),
                ...preview.allDay.filter((bar) => bar.event.id !== proposal.eventId),
              ],
              days: originalLayout.days.map((day, index) => ({
                ...day,
                placements: [
                  ...day.placements.filter((piece) => piece.event.id === proposal.eventId),
                  ...(preview.days[index]?.placements ?? []).filter(
                    (piece) => piece.event.id !== proposal.eventId,
                  ),
                ],
              })),
            }
          : originalLayout;
      const editingAttrs = (event: CalendarEvent) => {
        const capability = editCapabilityOf(event, editing);
        return {
          "data-editable": capability.time || capability.duration ? "" : undefined,
          "data-movable": capability.time ? "" : undefined,
          "data-resizable": capability.duration ? "" : undefined,
          "data-dragging": model.gesture?.eventId === event.id ? "" : undefined,
          "aria-keyshortcuts":
            capability.time || capability.duration
              ? "Enter Space ArrowUp ArrowDown ArrowLeft ArrowRight Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight Shift+ArrowUp Shift+ArrowDown Shift+ArrowLeft Shift+ArrowRight Escape"
              : undefined,
        };
      };
      const handles = (
        piece: { event: CalendarEvent; startsBefore: boolean; endsAfter: boolean },
        allDay: boolean,
      ) => {
        const edges = resizableEdgesOf(piece, editCapabilityOf(piece.event, editing).duration);
        return (["start", "end"] as const).map((edge) =>
          edges[edge]
            ? h.span
                .attrs({
                  "data-time-grid-resize-handle": "",
                  "data-edge": edge,
                  "aria-hidden": "true",
                })
                .class(
                  cn(
                    "absolute z-20 touch-none",
                    allDay
                      ? cn("inset-y-0 w-2 cursor-ew-resize", edge === "start" ? "start-0" : "end-0")
                      : cn(
                          "inset-x-0 h-2 cursor-ns-resize",
                          edge === "start" ? "top-0" : "bottom-0",
                        ),
                  ),
                )
            : undefined,
        );
      };
      // Drawn as the event is, in its tone, unless it may not go there. Padding is added per kind
      // so that the text sits where the event's own text does.
      const previewClass = (event: CalendarEvent) =>
        cn(
          "pointer-events-none absolute z-20 overflow-hidden rounded-md text-xs leading-4 whitespace-nowrap select-none",
          evaluation?.status === "rejected"
            ? cn(toneSurface.destructive, "text-destructive")
            : toneSurface[toneOf(event)],
        );
      const previewAttrs = {
        "data-time-grid-preview": "",
        "data-operation": model.gesture?.operation,
        "data-status": evaluation?.status,
        "aria-label": editor?.message,
      };
      const now = Temporal.Instant.from(props.now);
      const today = now.toZonedDateTimeISO(timeZone).toPlainDate();
      const columns = { gridTemplateColumns: `4rem repeat(${layout.days.length}, minmax(0, 1fr))` };
      const width = model.view === "week" ? "min-w-[48rem]" : "min-w-[20rem]";
      const toneOf = (event: CalendarEvent) => props.eventTone?.(event) ?? "primary";
      // Saturday and Sunday are shaded as a quiet slot is on the board.
      const quiet = (date: Temporal.PlainDate) => date.dayOfWeek >= 6 && "bg-foreground/[0.03]";
      return h.section
        .attrs({
          "aria-label": props.label ?? "Time grid",
          "data-time-grid": model.view,
          "data-gesture": model.gesture?.input,
          "data-operation": model.gesture?.operation,
          "data-status": "ready",
        })
        .onMount(
          TimeGridPointer({
            enabled: editing !== undefined,
            active: model.gesture?.eventId ?? null,
          }).pipe(Mount.map((fact) => Message.Edit({ fact }))),
        )
        .class("overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs")
        .children(
          editing
            ? h.div
                .attrs({ role: "status", "aria-live": "polite", "aria-atomic": "true" })
                .class("sr-only")
                .children(editor?.message ?? model.outcome)
            : undefined,
          h.div.class("p-4").children(
            GanttToolbar(h, {
              title: layout.title,
              description: timeZone,
              controls: [
                GanttNavigation(h, {
                  onToday: Message.Today(),
                  onPrevious: Message.Previous(),
                  onNext: Message.Next(),
                }),
                SegmentedControl<typeof Message.Type, TimeGridView>(h, {
                  label: "Calendar view",
                  value: model.view,
                  items: [
                    { value: "week", label: "Week" },
                    { value: "day", label: "Day" },
                  ],
                  onPick: (view) => Message.PickView({ view }),
                }),
              ],
            }),
          ),
          h.div
            .attrs({ "data-time-grid-viewport": "", tabindex: "0", "aria-label": "Calendar hours" })
            .class(
              cn(
                "relative isolate max-h-[70vh] overflow-auto border-t focus-visible:outline-2 focus-visible:outline-ring",
                line,
              ),
            )
            .onMount(OpenWorkingHours())
            .children(
              h.div.class(cn("relative", width)).children(
                h.div
                  .attr("data-time-grid-sticky", "")
                  // Pulled one pixel over the hours, so its bottom line covers the hour line
                  // under it instead of doubling it.
                  .class("sticky top-0 z-30 -mb-px bg-card")
                  .children(
                    h.div
                      .class(cn("grid border-b", line))
                      .style(columns)
                      .children(
                        h.div
                          .key("zone-axis")
                          .class(
                            cn(
                              "sticky start-0 z-40 flex flex-col items-end justify-end border-e bg-card p-2 text-[0.625rem] leading-tight text-muted-foreground",
                              line,
                            ),
                          )
                          .children("GMT", h.br, now.toZonedDateTimeISO(timeZone).offset),
                        ...layout.days.map((day) => {
                          const isToday = day.date.equals(today);
                          return h.div
                            .key(day.date.toString())
                            .attrs({
                              "data-time-grid-header": day.date.toString(),
                              "aria-current": isToday ? "date" : undefined,
                              "aria-label": day.label,
                            })
                            .class(
                              cn(
                                "flex flex-col items-center gap-0.5 border-e px-2 py-2 text-xs whitespace-nowrap last:border-e-0",
                                line,
                                quiet(day.date),
                              ),
                            )
                            .children(
                              h.span
                                .class("text-muted-foreground")
                                .children(day.date.toLocaleString("en-GB", { weekday: "short" })),
                              h.strong
                                .class(cn("font-medium", isToday && "text-primary"))
                                .children(String(day.date.day)),
                            );
                        }),
                      ),
                    h.div
                      .class(cn("grid border-b", line))
                      .style(columns)
                      .children(
                        h.div
                          .key("all-day-axis")
                          .class(
                            cn(
                              "sticky start-0 z-40 border-e bg-card px-2 py-2 text-right text-xs text-muted-foreground",
                              line,
                            ),
                          )
                          .children("All-day"),
                        // Four lanes and half of the next, which says there is more: past
                        // that the bars scroll on their own, so that however many there are
                        // the hours stay in reach. No scrollbar, which would take width from
                        // the days and put them out of line with the hours.
                        h.div
                          .key("all-day-scroll")
                          .attr("data-time-grid-all-day-scroll", "")
                          .class(
                            "max-h-[156px] overflow-x-hidden overflow-y-auto overscroll-contain [scrollbar-width:none]",
                          )
                          .style({ gridColumn: `2 / span ${layout.days.length}` })
                          .children(
                            h.div
                              .attrs({ role: "list", "aria-label": "All-day events" })
                              .class("relative")
                              .style({
                                // As much under the last bar as above the first.
                                height: `${layout.allDayLaneCount * allDayLane + 4}px`,
                              })
                              .children(
                                ...layout.days.map((day, index) =>
                                  h.div
                                    .key(day.date.toString())
                                    .class(
                                      cn(
                                        "absolute inset-y-0 border-e last:border-e-0",
                                        line,
                                        quiet(day.date),
                                      ),
                                    )
                                    .style({
                                      left: `${(index / layout.days.length) * 100}%`,
                                      width: `${100 / layout.days.length}%`,
                                    }),
                                ),
                                ...(
                                  preview?.allDay.filter(
                                    (bar) => bar.event.id === proposal?.eventId,
                                  ) ?? []
                                ).map((bar) =>
                                  h.div
                                    .key("preview-" + bar.event.id)
                                    .attrs(previewAttrs)
                                    .class(
                                      cn(
                                        previewClass(bar.event),
                                        "flex items-center px-2.5 font-medium",
                                      ),
                                    )
                                    .style({
                                      top: `${bar.lane * allDayLane + 3}px`,
                                      left: `calc(${(bar.offset / layout.days.length) * 100}% + 2px)`,
                                      width: `calc(${(bar.span / layout.days.length) * 100}% - 4px)`,
                                      height: `${allDayBar}px`,
                                    })
                                    .children(
                                      evaluation?.status === "rejected"
                                        ? "Not allowed"
                                        : bar.event.title,
                                    ),
                                ),
                                ...layout.allDay.map((bar) =>
                                  h.div
                                    .key(bar.event.id)
                                    .attrs({
                                      ...editingAttrs(bar.event),
                                      role: "listitem",
                                      tabindex: "0",
                                      "data-time-grid-all-day": bar.event.id,
                                      "data-tone": toneOf(bar.event),
                                      "data-starts-before": bar.startsBefore ? "true" : undefined,
                                      "data-ends-after": bar.endsAfter ? "true" : undefined,
                                      "aria-label": `${bar.event.title}, all-day${bar.startsBefore ? ", continues from earlier" : ""}${bar.endsAfter ? ", continues later" : ""}`,
                                      title: `${bar.event.title} · All-day`,
                                    })
                                    .class(
                                      cn(
                                        eventBlock,
                                        editingAttrs(bar.event)["data-movable"] !== undefined &&
                                          "cursor-grab",
                                        toneSurface[toneOf(bar.event)],
                                        eventClipped,
                                        "absolute flex items-center gap-2 px-2.5",
                                      ),
                                    )
                                    .style({
                                      ...(model.gesture?.eventId === bar.event.id &&
                                        draggedOriginal),
                                      touchAction:
                                        editingAttrs(bar.event)["data-editable"] !== undefined
                                          ? "none"
                                          : undefined,
                                      top: `${bar.lane * allDayLane + 3}px`,
                                      left: `calc(${(bar.offset / layout.days.length) * 100}% + 2px)`,
                                      width: `calc(${(bar.span / layout.days.length) * 100}% - 4px)`,
                                      height: `${allDayBar}px`,
                                    })
                                    .children(
                                      ...handles(bar, true),
                                      h.span
                                        .class("truncate font-medium")
                                        .children(bar.event.title),
                                    ),
                                ),
                              ),
                          ),
                      ),
                  ),
                h.div
                  .class("grid")
                  .style(columns)
                  .children(
                    h.div
                      .key("hour-axis")
                      .attr("data-time-grid-hours", "")
                      .class(cn("sticky start-0 z-20 border-e bg-card", line))
                      .style({ height: `${dayHeight}px` })
                      .children(
                        ...Array.from({ length: 24 }, (_, hour) =>
                          h.div
                            .key(String(hour))
                            .class("absolute end-2 text-xs text-muted-foreground tabular-nums")
                            .style({ top: `${hour * 60 * pixelsPerMinute + 2}px` })
                            .children(`${String(hour).padStart(2, "0")}:00`),
                        ),
                      ),
                    ...layout.days.map((day) =>
                      h.div
                        .key(day.date.toString())
                        .attrs({
                          role: "list",
                          "aria-label": day.label,
                          "data-time-grid-day": day.date.toString(),
                        })
                        .class(cn("relative border-e last:border-e-0", line, quiet(day.date)))
                        .style({ height: `${dayHeight}px` })
                        .children(
                          ...Array.from({ length: 48 }, (_, halfHour) =>
                            h.div
                              .key(String(halfHour))
                              .attr("aria-hidden", "true")
                              .class(
                                cn(
                                  "pointer-events-none absolute inset-x-0 border-t",
                                  halfHour % 2 === 0 ? "border-border" : "border-border/50",
                                ),
                              )
                              .style({ top: `${halfHour * 30 * pixelsPerMinute}px` }),
                          ),
                          ...(
                            preview?.days.find((item) => item.date.equals(day.date))?.placements ??
                            []
                          )
                            .filter((piece) => piece.event.id === proposal?.eventId)
                            .map((piece) =>
                              h.div
                                .key("preview-" + piece.event.id)
                                .attrs(previewAttrs)
                                .class(
                                  cn(
                                    previewClass(piece.event),
                                    "px-2 font-medium",
                                    piece.span < 50 ? "flex items-center" : "py-1",
                                  ),
                                )
                                .style({
                                  ...pieceBox(piece),
                                  ...pieceColumns(piece),
                                })
                                .children(
                                  evaluation?.status === "rejected"
                                    ? "Not allowed"
                                    : `${piece.event.title} · ${piece.timeLabel}`,
                                ),
                            ),
                          ...day.placements.map((piece) =>
                            h.div
                              .key(piece.event.id)
                              .attrs({
                                role: "listitem",
                                tabindex: "0",
                                ...editingAttrs(piece.event),
                                "data-time-grid-event": piece.event.id,
                                "data-tone": toneOf(piece.event),
                                "data-starts-before": piece.startsBefore ? "true" : undefined,
                                "data-ends-after": piece.endsAfter ? "true" : undefined,
                                "aria-label": `${piece.event.title}, ${day.label}, ${piece.timeLabel}`,
                                title: `${piece.event.title} · ${piece.timeLabel} · ${piece.start.toZonedDateTimeISO(timeZone).offset}`,
                              })
                              .class(
                                cn(
                                  eventBlock,
                                  editingAttrs(piece.event)["data-movable"] !== undefined &&
                                    "cursor-grab",
                                  toneSurface[toneOf(piece.event)],
                                  "absolute z-(--time-grid-stack) flex px-2 leading-4 data-starts-before:rounded-t-none data-ends-after:rounded-b-none",
                                  // Lying over another event: an edge of the card's colour
                                  // parts it from the one under it. Others have none.
                                  piece.column > 0 && "ring-1 ring-card",
                                  // Too short for two lines: the time goes after the title.
                                  piece.span < 50 ? "items-center gap-2" : "flex-col py-1.5",
                                ),
                              )
                              .style({
                                // Clear of the hour's line above and of the event below, by as
                                // much as it is clear of the day's lines at its sides.
                                touchAction:
                                  editingAttrs(piece.event)["data-editable"] !== undefined
                                    ? "none"
                                    : undefined,
                                ...pieceBox(piece),
                                ...pieceColumns(piece),
                                // A later column lies on top of the ones before it; the dragged
                                // event, kept in its place disabled, under them all.
                                "--time-grid-stack": String(
                                  model.gesture?.eventId === piece.event.id ? 0 : piece.column + 1,
                                ),
                                ...(model.gesture?.eventId === piece.event.id && draggedOriginal),
                              })
                              .children(
                                ...handles(piece, false),
                                h.div
                                  .class(
                                    cn(
                                      "flex min-w-0 items-center gap-1.5",
                                      // The title keeps its room; the time has what is left.
                                      piece.span < 50 && "max-w-full shrink-0",
                                    ),
                                  )
                                  .children(
                                    h.span
                                      .class("truncate font-medium")
                                      .children(piece.event.title),
                                  ),
                                h.div
                                  .class(
                                    cn(
                                      "truncate text-muted-foreground tabular-nums",
                                      piece.span < 50 && "min-w-0 shrink-[99]",
                                    ),
                                  )
                                  .children(piece.timeLabel),
                              ),
                          ),
                          day.date.equals(today)
                            ? h.div
                                .attrs({
                                  "data-time-grid-now": "",
                                  "aria-label": `Now, ${now.toZonedDateTimeISO(timeZone).toPlainTime().toString({ smallestUnit: "minute" })}`,
                                })
                                .class(
                                  "pointer-events-none absolute inset-x-0 z-10 border-t border-primary",
                                )
                                .style({
                                  top: `${timeGridMinuteOf(now, timeZone) * pixelsPerMinute}px`,
                                })
                                .children(
                                  // The board's own marker, on its side.
                                  h.span
                                    .attr("aria-hidden", "true")
                                    .class(
                                      "absolute start-0 top-0 -translate-y-1/2 rounded-e-md bg-primary px-1.5 py-0.5 text-[0.625rem] leading-none font-medium whitespace-nowrap text-primary-foreground",
                                    )
                                    .children("Now"),
                                )
                            : undefined,
                        ),
                    ),
                  ),
              ),
            ),
        );
    } catch (error) {
      return h.div
        .attrs({ role: "alert", "data-status": "invalid" })
        .class("rounded-md border p-4 text-sm text-destructive")
        .children(error instanceof Error ? error.message : "The calendar cannot be shown.");
    }
  },
});
