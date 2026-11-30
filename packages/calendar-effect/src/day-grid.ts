import { Mount, Subscription, UiSchema } from "@effect/ui";
import { Html } from "@effect/ui/html";
import {
  dayGrid,
  dayGridTimeline,
  dayGridKeyAction,
  evaluateDayGridEdit,
  editCapabilityOf,
  resizableEdgesOf,
  TimelineInputError,
  type EditingInput,
  type DayGridInput,
  type DayGridKeyAction,
  type CalendarEvent,
  type CalendarEventInput,
  type DayGridPlacement,
} from "@omnisuite/calendar-core";
import { Schema, Stream } from "effect";
import {
  beginGesture,
  cancelGesture,
  decodeEditing,
  editingKeyOf,
  editorEventFields,
  editorFields,
  editorViewOf,
  idleEditor,
  reconcileGesture,
  settleGesture,
  showEvaluation,
  stepGesture,
  type EditorContext,
  type EditorStep,
} from "./editor.js";
import { DayGridPointer, DayGridPointerFact } from "./day-grid-pointer.js";
import { remembering } from "./remember.js";
import { Temporal } from "temporal-polyfill";
import { cn } from "cn";
import {
  eventClipped,
  GanttNavigation,
  GanttToolbar,
  SegmentedControl,
  toneDot,
  toneSurface,
  type GanttTone,
} from "./gantt.js";
import { draggedOriginal } from "./host.js";
import { declared, isArray, isFunction, isObject } from "./schema.js";

const Views = Schema.Literals(["month", "week", "list"]);
const Message = UiSchema.TaggedEnum({
  Pointer: { fact: DayGridPointerFact },
  Key: {
    eventId: Schema.String,
    action: declared<DayGridKeyAction>(isObject),
    startsBefore: Schema.Boolean,
    endsAfter: Schema.Boolean,
    bar: Schema.Boolean,
  },
  Blurred: { eventId: Schema.String },
  Focused: { eventId: Schema.String },
  Reconciled: {},
  Previous: {},
  Next: {},
  Today: {},
  PickView: { view: Views },
});

export const DayGridProps = Schema.Struct({
  /** Enables day moves and bar resizing in month and week views; proposals leave events unchanged. */
  editing: Schema.optional(declared<EditingInput>(isObject)),
  events: declared<readonly CalendarEventInput[]>(isArray),
  /** Initial local date. Defaults to the day of now in timeZone. */
  anchor: Schema.optional(Schema.String),
  view: Schema.optional(Views),
  now: Schema.String,
  timeZone: Schema.String,
  weekStart: Schema.optional(Schema.Number),
  monthLaneLimit: Schema.optional(Schema.Number),
  eventTone: Schema.optional(declared<(event: CalendarEvent) => GanttTone>(isFunction)),
});
export type DayGridProps = typeof DayGridProps.Type;

const dateOf = (now: string, zone: string) =>
  Temporal.Instant.from(now).toZonedDateTimeISO(zone).toPlainDate().toString();

/** Proposed changes and rules that threw, with the same payloads as the board. */
export const DayGridEvents = UiSchema.TaggedEnum(editorEventFields);
const Model = Schema.Struct({
  anchor: Schema.String,
  view: Views,
  ...editorFields,
  days: Schema.Number,
  focusAfter: Schema.NullOr(Schema.String),
  focused: Schema.NullOr(Schema.String),
});
type Model = typeof Model.Type;

const eventVersions = new WeakMap<object, number>();
let lastEventVersion = 0;
const eventVersionOf = (events: readonly CalendarEventInput[]) => {
  let version = eventVersions.get(events);
  if (version === undefined) {
    version = ++lastEventVersion;
    eventVersions.set(events, version);
  }
  return version;
};

const inputOf = (props: DayGridProps, model: Pick<Model, "anchor" | "view">): DayGridInput => ({
  events: props.events,
  now: props.now,
  timeZone: props.timeZone,
  anchor: model.anchor,
  view: model.view,
  ...(props.weekStart !== undefined && { weekStart: props.weekStart }),
  ...(props.monthLaneLimit !== undefined && { monthLaneLimit: props.monthLaneLimit }),
});
// A gesture asks for these on every pointer move, and they change only with what is listed.
const layouts = remembering<ReturnType<typeof dayGrid>>();
const previews = remembering<ReturnType<typeof dayGrid>>();
const contexts = remembering<EditorContext | undefined>();
const layoutPartsOf = (props: DayGridProps, model: Pick<Model, "anchor" | "view">) => [
  model.anchor,
  model.view,
  props.now,
  props.timeZone,
  props.weekStart,
  props.monthLaneLimit,
];
const layoutOf = (props: DayGridProps, model: Pick<Model, "anchor" | "view">) =>
  layouts(props.events, layoutPartsOf(props, model), () => dayGrid(inputOf(props, model)));
const contextOf = (props: DayGridProps, model: Model): EditorContext | undefined =>
  contexts(props.events, [...layoutPartsOf(props, model), props.editing], () => {
    const editing = decodeEditing(props.editing, undefined);
    if (!editing || editing instanceof TimelineInputError || model.view === "list")
      return undefined;
    const timeline = dayGridTimeline(inputOf(props, model), layoutOf(props, model));
    return { timeline, editing, rows: timeline.rows, describe: undefined };
  });
const evaluate = (model: Model, context: EditorContext, days = model.days) => {
  const gesture = model.gesture;
  return !gesture
    ? undefined
    : evaluateDayGridEdit(
        context.timeline,
        context.editing,
        gesture.operation === "resize" && gesture.edge
          ? { operation: "resize", eventId: gesture.eventId, edge: gesture.edge, days }
          : { operation: "move", eventId: gesture.eventId, days },
      );
};

export const DayGrid = Html.component({
  name: "DayGrid",
  props: DayGridProps,
  model: Model,
  events: DayGridEvents,
  message: Message,
}).make({
  init: ({ props }) => ({
    ...idleEditor,
    days: 0,
    focusAfter: null,
    focused: null,
    anchor: props.anchor ?? dateOf(props.now, props.timeZone),
    view: props.view ?? "month",
  }),
  subscriptions: ({ model, props }) =>
    model.gesture
      ? [
          Subscription.make(
            "day-grid-edit",
            [
              eventVersionOf(props.events),
              editingKeyOf(props.editing),
              props.timeZone,
              model.view,
              model.anchor,
            ],
            () => Stream.concat(Stream.make(Message.Reconciled()), Stream.never),
          ),
        ]
      : [],
  update: {
    Reconciled: ($) => {
      const context = contextOf($.props, $.model);
      const reconciled = reconcileGesture($.model, context);
      const step =
        reconciled.current && context
          ? showEvaluation(reconciled.state, evaluate(reconciled.state, context))
          : { state: reconciled.state, notices: [] };
      return $.set(step.state).emit(...step.notices);
    },
    Focused: ($, { eventId }) => $.set({ ...$.model, focused: eventId }),
    Blurred: ($, { eventId }) => {
      const model = { ...$.model, focused: null };
      return $.set(
        model.gesture?.input === "keyboard" && model.gesture.eventId === eventId
          ? cancelGesture(model, "blur")
          : model,
      );
    },
    Pointer: ($, { fact }) => {
      const context = contextOf($.props, $.model);
      if (!context) return $.model;
      let model = $.model;
      if (fact._tag === "Started") {
        const event = context.timeline.events.find((event) => event.id === fact.eventId);
        if (!event || (!fact.edge && !editCapabilityOf(event, context.editing).time)) return model;
        const begun = beginGesture({ ...model, focusAfter: null, days: 0 }, context, {
          input: "pointer",
          operation: fact.edge ? "resize" : "move",
          eventId: fact.eventId,
          resourceId: event.resourceIds[0]!,
          ...(fact.edge && { edge: fact.edge }),
        });
        if (!begun) return model;
        const step = showEvaluation(begun, evaluate(begun, context));
        return $.set(step.state).emit(...step.notices);
      }
      if (model.gesture?.input !== "pointer") return model;
      if (fact._tag === "Ended" && fact.canceled)
        return $.set({ ...cancelGesture(model, "escape"), focusAfter: model.gesture.eventId });
      model = { ...model, days: fact.days ?? model.days };
      const evaluation = fact.days === null ? undefined : evaluate(model, context);
      const shown = showEvaluation(model, evaluation);
      const step = fact._tag === "Ended" ? settleGesture(shown.state, context, evaluation) : shown;
      return $.set({
        ...step.state,
        focusAfter: fact._tag === "Ended" ? model.gesture!.eventId : null,
      }).emit(...(fact._tag === "Ended" ? [...shown.notices, ...step.notices] : step.notices));
    },
    Key: ($, { eventId, action, startsBefore, endsAfter, bar }) => {
      if ($.model.focused !== eventId) return $.model;
      const context = contextOf($.props, $.model);
      if (!context) return $.model;
      const event = context.timeline.events.find((event) => event.id === eventId);
      if (!event) return $.model;
      const capability = editCapabilityOf(event, context.editing);
      let model = $.model;
      if (action.kind === "cancel")
        return model.gesture?.input === "keyboard" ? $.set(cancelGesture(model, "escape")) : model;
      if (
        model.gesture &&
        (model.gesture.input !== "keyboard" || model.gesture.eventId !== eventId)
      )
        return model;
      if (action.kind === "confirm" && model.gesture) {
        const step = settleGesture(model, context, evaluate(model, context));
        return $.set({ ...step.state, focusAfter: eventId }).emit(...step.notices);
      }
      if (
        !model.gesture ||
        (action.kind === "step" && action.edge && model.gesture.edge !== action.edge)
      ) {
        const edge = action.kind === "step" ? action.edge : undefined;
        if (
          edge
            ? !bar || !resizableEdgesOf({ startsBefore, endsAfter }, capability.duration)[edge]
            : !capability.time || action.kind !== "confirm"
        )
          return model;
        const base = model.gesture ? cancelGesture(model, "escape") : model;
        const begun = beginGesture({ ...base, days: 0, focusAfter: null }, context, {
          input: "keyboard",
          eventId,
          resourceId: event.resourceIds[0]!,
          operation: edge ? "resize" : "move",
          ...(edge && { edge }),
        });
        if (!begun) return model;
        model = begun;
      }
      if (action.kind === "step") {
        if (model.gesture?.operation === "resize" && Math.abs(action.days) === 7) return model;
        model = { ...stepGesture(model, action.days), days: model.days + action.days };
      }
      const step: EditorStep<Model> = showEvaluation(model, evaluate(model, context));
      return $.set(step.state).emit(...step.notices);
    },
    Previous: ($) =>
      $.set({
        ...cancelGesture($.model, "escape"),
        focusAfter: null,
        anchor: Temporal.PlainDate.from($.model.anchor)
          .subtract($.model.view === "month" ? { months: 1 } : { weeks: 1 })
          .toString(),
      }),
    Next: ($) =>
      $.set({
        ...cancelGesture($.model, "escape"),
        focusAfter: null,
        anchor: Temporal.PlainDate.from($.model.anchor)
          .add($.model.view === "month" ? { months: 1 } : { weeks: 1 })
          .toString(),
      }),
    Today: ($) =>
      $.set({
        ...cancelGesture($.model, "escape"),
        focusAfter: null,
        anchor: dateOf($.props.now, $.props.timeZone),
      }),
    PickView: ($, { view }) =>
      $.set({ ...cancelGesture($.model, "escape"), focusAfter: null, view }),
  },
  view: (h, model) => {
    const props = h.props;
    const decodedEditing = decodeEditing(props.editing, undefined);
    if (decodedEditing instanceof TimelineInputError)
      return h.div
        .attrs({ "data-status": "invalid", role: "alert" })
        .children(
          ...decodedEditing.issues.map((issue) =>
            h.p.children(issue.path.join(".") + ": " + issue.message),
          ),
        );
    const context = contextOf(props, model);
    const editor = context ? editorViewOf(model, context).editor : undefined;
    const evaluation = model.gesture?.preview?.evaluation;
    const preview =
      context && evaluation
        ? previews(
            props.events,
            [
              ...layoutPartsOf(props, model),
              evaluation.proposal.eventId,
              evaluation.proposal.after.start,
              evaluation.proposal.after.end,
            ],
            () =>
              dayGrid({
                ...inputOf(props, model),
                events: props.events.map((event) =>
                  event.id === evaluation.proposal.eventId ? evaluation.proposal.after : event,
                ),
              }),
          )
        : undefined;
    const layout = layoutOf(props, model);
    const toneOf = (item: DayGridPlacement) => props.eventTone?.(item.event) ?? "primary";
    const editableOf = (item: DayGridPlacement) => {
      const capability = editCapabilityOf(item.event, context?.editing);
      const edges = resizableEdgesOf(item, item.bar && capability.duration);
      return capability.time || edges.start || edges.end;
    };
    const dotOf = (item: DayGridPlacement) =>
      h.span
        .class(cn("inline-block size-2 shrink-0 rounded-full", toneDot[toneOf(item)]))
        .attr("aria-hidden", "true");
    const list = () => {
      const days = layout.weeks.flatMap((week) => week.days).filter((day) => day.events.length);
      return h.div
        .attrs({ "data-day-grid-list": "", role: "list", "aria-label": "Events this week" })
        .class("min-h-72 border-t border-border/50")
        .children(
          days.length === 0
            ? h.p
                .class("py-20 text-center text-xs text-muted-foreground")
                .children("No events this week.")
            : undefined,
          ...days.map((day) =>
            h.section
              .key(day.date.toString())
              .attr("role", "listitem")
              .class("group")
              .children(
                h.h3
                  .class(
                    "flex justify-between gap-3 border-b border-border/50 bg-muted/60 px-4 py-2 text-xs font-medium text-muted-foreground",
                  )
                  .attr("aria-current", day.today ? "date" : undefined)
                  .children(
                    h.span.class(cn(day.today && "text-primary")).children(
                      day.date.toLocaleString("en-GB", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      }),
                      day.today ? " · Today" : "",
                    ),
                    h.span.children(day.date.toLocaleString("en-GB", { weekday: "long" })),
                  ),
                h.ul.children(
                  ...day.events.map((item) =>
                    h.li
                      .key(item.event.id)
                      .attr("data-tone", toneOf(item))
                      .class(
                        "flex min-h-9 items-center gap-3 border-b border-border/50 px-4 py-2 text-xs transition-colors group-last:last:border-b-0 hover:bg-muted/40",
                      )
                      .children(
                        h.span
                          .class("w-28 shrink-0 text-muted-foreground tabular-nums sm:w-44")
                          .children(item.allDay ? "all-day" : item.time),
                        dotOf(item),
                        h.span.class("min-w-0 font-medium break-words").children(item.event.title),
                      ),
                  ),
                ),
              ),
          ),
        );
    };
    const grid = () =>
      h.div
        .attrs({ tabindex: "0", "aria-label": "Scroll calendar" })
        .class(
          "overflow-x-auto border-t border-border/50 focus-visible:outline-2 focus-visible:outline-ring",
        )
        .children(
          h.div
            .attrs({ role: "grid", "aria-label": layout.title, "data-day-grid-view": model.view })
            .class("min-w-[42rem]")
            .children(
              h.div
                .attr("role", "row")
                .class("grid grid-cols-7 border-b border-border/50")
                .children(
                  ...Array.from({ length: 7 }, (_, i) =>
                    h.div
                      .key(String(i))
                      .attr("role", "columnheader")
                      .class(
                        "border-e border-border/50 py-2 text-center text-xs text-muted-foreground last:border-e-0",
                      )
                      .children(
                        layout.start.add({ days: i }).toLocaleString("en-GB", { weekday: "short" }),
                      ),
                  ),
                ),
              ...layout.weeks.map((week, weekIndex) => {
                const previewWeek = preview?.weeks[weekIndex];
                const previewItems =
                  previewWeek?.placements.filter(
                    (item) => item.event.id === model.gesture?.eventId,
                  ) ?? [];
                // The dragged event first, so that it lies under the events laid around the
                // preview.
                const placements = previewWeek
                  ? [
                      ...week.placements.filter((item) => item.event.id === model.gesture?.eventId),
                      ...previewWeek.placements.filter(
                        (item) => item.event.id !== model.gesture?.eventId,
                      ),
                    ]
                  : week.placements;
                const lanes = Math.max(
                  Math.min(layout.laneLimit, week.laneCount),
                  ...previewItems.map((item) => item.lane + 1),
                );
                const height =
                  model.view === "month"
                    ? Math.max(146, 64 + lanes * 24)
                    : Math.max(380, 48 + lanes * 24);
                return h.div
                  .key(week.days[0]?.date.toString() ?? "")
                  .attr("role", "row")
                  .class("relative grid grid-cols-7 border-b border-border/50 last:border-b-0")
                  .style({ minHeight: `${height}px` })
                  .children(
                    ...week.days.map((day) =>
                      h.div
                        .key(day.date.toString())
                        .attrs({
                          role: "gridcell",
                          "aria-current": day.today ? "date" : undefined,
                          "aria-label": context
                            ? [
                                day.date.toString(),
                                ...day.events
                                  .filter(
                                    (item) => item.lane >= layout.laneLimit || !editableOf(item),
                                  )
                                  .map((item) => item.time + " " + item.event.title),
                              ].join(": ")
                            : `${day.date.toString()}${day.events.length ? ": " + day.events.map((item) => item.time + " " + item.event.title).join(", ") : ", no events"}`,
                          "data-date": day.date.toString(),
                        })
                        .class(
                          cn(
                            "min-w-0 border-e border-border/50 px-1.5 py-1 text-right last:border-e-0",
                            // Shaded as a quiet slot is on the board.
                            day.outsideMonth && "bg-foreground/[0.03] text-muted-foreground",
                          ),
                        )
                        .children(
                          h.span
                            .class(
                              cn(
                                "inline-flex size-6 items-center justify-center rounded-md text-xs font-medium tabular-nums",
                                day.today && "bg-primary text-primary-foreground",
                              ),
                            )
                            .children(String(day.date.day)),
                          day.hiddenCount
                            ? h.span
                                .class("absolute bottom-2 block text-xs text-muted-foreground")
                                .children(`+${day.hiddenCount} more`)
                            : undefined,
                        ),
                    ),
                    ...placements
                      .filter((item) => item.lane < layout.laneLimit)
                      .map((item) => {
                        const capability = editCapabilityOf(item.event, context?.editing);
                        const edges = resizableEdgesOf(item, item.bar && capability.duration);
                        const editable = editableOf(item);
                        const dragging = model.gesture?.eventId === item.event.id;
                        return h.div
                          .key(item.event.id)
                          .attrs({
                            "aria-hidden": editable ? undefined : "true",
                            role: editable ? "button" : undefined,
                            tabindex: editable ? "0" : undefined,
                            "aria-label": editable
                              ? item.event.title +
                                ", " +
                                item.event.start.toZonedDateTimeISO(props.timeZone).toString() +
                                " – " +
                                item.event.end.toZonedDateTimeISO(props.timeZone).toString()
                              : undefined,
                            "aria-keyshortcuts": editable
                              ? [
                                  capability.time &&
                                    "Enter Space ArrowLeft ArrowRight ArrowUp ArrowDown",
                                  edges.start && "Alt+ArrowLeft Alt+ArrowRight",
                                  edges.end && "Shift+ArrowLeft Shift+ArrowRight",
                                ]
                                  .filter(Boolean)
                                  .join(" ")
                              : undefined,
                            "data-editable": editable ? "" : undefined,
                            "data-movable": editable ? String(capability.time) : undefined,
                            "data-resizable": editable
                              ? String(item.bar && capability.duration)
                              : undefined,
                            "data-dragging": dragging ? "true" : undefined,
                            "data-day-grid-event": item.event.id,
                            "data-tone": toneOf(item),
                            "data-starts-before": item.startsBefore ? "" : undefined,
                            "data-ends-after": item.endsAfter ? "" : undefined,
                          })
                          .class(
                            cn(
                              "absolute flex h-[22px] min-w-0 items-center gap-1.5 overflow-hidden px-1.5 text-xs",
                              // An event over several days is a bar in its tone; one within
                              // a day is a line of text.
                              item.bar && cn("rounded-md", toneSurface[toneOf(item)], eventClipped),
                              editable &&
                                "select-none cursor-grab focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2",
                            ),
                          )
                          .style({
                            touchAction: editable ? "none" : undefined,
                            // Kept in its place, disabled, under the preview.
                            ...(dragging && draggedOriginal),
                            top: `${33 + item.lane * 24}px`,
                            insetInlineStart: `calc(${(item.offset * 100) / 7}% + 3px)`,
                            width: `calc(${(item.span * 100) / 7}% - 6px)`,
                          })
                          .on(
                            "keydown",
                            (key) => {
                              const action = editable ? dayGridKeyAction(key) : undefined;
                              if (!action || model.focused !== item.event.id) return undefined;
                              const active =
                                model.gesture?.input === "keyboard" &&
                                model.gesture.eventId === item.event.id;
                              if (
                                !active &&
                                (action.kind === "cancel" ||
                                  (action.kind === "confirm" && !capability.time) ||
                                  (action.kind === "step" && (!action.edge || !edges[action.edge])))
                              )
                                return undefined;
                              return action
                                ? Message.Key({
                                    eventId: item.event.id,
                                    action,
                                    startsBefore: item.startsBefore,
                                    endsAfter: item.endsAfter,
                                    bar: item.bar,
                                  })
                                : undefined;
                            },
                            { preventDefault: true },
                          )
                          .on("focus", Message.Focused({ eventId: item.event.id }))
                          .on("blur", Message.Blurred({ eventId: item.event.id }))
                          .children(
                            ...(["start", "end"] as const).map((edge) =>
                              edges[edge]
                                ? h.span
                                    .attrs({
                                      "aria-hidden": "true",
                                      "data-day-grid-resize-handle": "",
                                      "data-edge": edge,
                                    })
                                    .class(
                                      cn(
                                        "absolute inset-y-0 z-10 w-2 cursor-col-resize after:absolute after:inset-y-1.5 after:w-1 after:rounded-sm after:bg-muted-foreground after:opacity-0 after:transition-opacity hover:after:opacity-100",
                                        edge === "start"
                                          ? "start-0 after:start-0.5"
                                          : "end-0 after:end-0.5",
                                      ),
                                    )
                                    .style({ touchAction: "none" })
                                : undefined,
                            ),
                            dotOf(item),
                            !item.allDay && !item.startsBefore
                              ? h.span
                                  .class("shrink-0 text-muted-foreground tabular-nums")
                                  .children(item.time)
                              : undefined,
                            h.span.class("truncate font-medium").children(item.event.title),
                          );
                      }),
                    ...previewItems.map((item) =>
                      h.div
                        .attrs({
                          "data-day-grid-preview": "",
                          "data-event-id": item.event.id,
                          "data-status": evaluation?.status,
                          "aria-hidden": "true",
                        })
                        .class(
                          cn(
                            // Drawn as a bar in the event's tone, unless it may not go there.
                            "pointer-events-none absolute flex h-[22px] items-center overflow-hidden rounded-md px-1.5 text-xs font-medium whitespace-nowrap",
                            evaluation?.status === "rejected"
                              ? cn(toneSurface.destructive, "text-destructive")
                              : toneSurface[toneOf(item)],
                          ),
                        )
                        .style({
                          top: `${33 + item.lane * 24}px`,
                          insetInlineStart: `calc(${(item.offset * 100) / 7}% + 3px)`,
                          width: `calc(${(item.span * 100) / 7}% - 6px)`,
                        })
                        .children(
                          evaluation?.status === "rejected" ? "Not allowed" : item.event.title,
                        ),
                    ),
                  );
              }),
            ),
        );
    return h.section
      .attrs({
        "aria-label": "Day calendar",
        "data-status": "ready",
        "data-gesture": model.gesture?.input,
        "data-operation": model.gesture?.operation,
      })
      .onMount(
        DayGridPointer({
          enabled: context !== undefined,
          active: model.gesture !== undefined,
          focusAfter: model.focusAfter,
        }).pipe(Mount.map((fact) => Message.Pointer({ fact }))),
      )
      .class("overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs")
      .children(
        h.div.class("p-4").children(
          GanttToolbar(h, {
            title: layout.title,
            controls: [
              GanttNavigation(h, {
                onToday: Message.Today(),
                onPrevious: Message.Previous(),
                onNext: Message.Next(),
              }),
              SegmentedControl(h, {
                label: "Calendar view",
                value: model.view,
                items: [
                  { value: "month", label: "Month" },
                  { value: "week", label: "Week" },
                  { value: "list", label: "List" },
                ],
                onPick: (view) => Message.PickView({ view }),
              }),
            ],
          }),
        ),
        model.view === "list" ? list() : grid(),
        props.editing
          ? h.div
              .attrs({
                role: "status",
                "aria-live": "polite",
                "aria-atomic": "true",
                "data-day-grid-status": "",
              })
              .class("sr-only")
              .children(editor?.message ?? model.outcome)
          : undefined,
      );
  },
});
