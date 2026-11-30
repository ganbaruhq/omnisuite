import { Command, Component, UiSchema } from "@effect/ui";
import { Html } from "@effect/ui/html";
import { Toggle } from "@omnisuite/ui/effect/components/toggle";
import type { EditingInput, EventProposal } from "@omnisuite/calendar-core";
import {
  declared,
  extendedNavigation,
  extendedViewOf,
  isObject,
  navigationViewOf,
  noExtent,
  rangeTextOf,
  steppedAnchor,
  TimelineEdge,
  TimelineExtent,
  TimelineNavigation,
  timelineScales,
  watchStore,
} from "@omnisuite/calendar-effect";
import {
  GanttBoard,
  GanttNavigation,
  GanttToolbar,
  SegmentedControl,
} from "@omnisuite/calendar-effect/gantt";
import { Effect, Schema } from "effect";
import { isWeekend, slotLabel, slotWidth, stayText, timeOf, timeZones, words } from "./board";
import type { SampleBoard, StayKind } from "@omnisuite/calendar-sample-data/sample-timeline";
import type { ResourceQueries } from "@omnisuite/calendar-sample-data/resource-queries";
import type { WindowQueries } from "@omnisuite/calendar-sample-data/window-queries";

// A hostel's rooms as a Gantt board, drawn by `GanttBoard` from `@omnisuite/calendar-effect`.
// The page keeps where the board is in time and decides on each proposal; the board draws the
// rest. With `queries` it loads events window by window as the viewer moves through time; with
// `resourceQueries` it loads the rooms a page or a branch at a time; with `editing` its events
// move and resize, by pointer or keyboard; and with `endless` scrolling to either end of the
// range shows the window beyond it.

export type SampleEvent = SampleBoard["events"][number];
export type SampleProposal = EventProposal<{ kind: StayKind }>;

const Message = UiSchema.TaggedEnum({
  PickedPreset: { preset: Schema.Literals(timelineScales) },
  PickedTimeZone: { timeZone: Schema.String },
  ClickedPrevious: {},
  ClickedNext: {},
  ClickedToday: {},
  ReachedEdge: { edge: TimelineEdge },
  ChangedQueries: {},
  ToggledStack: { pressed: Schema.Boolean },
  ToggledSidebar: { collapsed: Schema.Boolean },
  Proposed: { proposal: declared<SampleProposal>(isObject) },
});

/** What the board emits: each proposal the calendar made, once the board has decided on it. */
export const FrontDeskEvents = UiSchema.TaggedEnum({
  Proposed: { proposal: declared<SampleProposal>(isObject) },
});

/**
 * Accepts a proposal: the calendar changes nothing itself, so the board updates the event in the
 * application's query cache, which publishes new events to the page.
 */
const AcceptProposal = Command.make(
  "AcceptProposal",
  {
    args: {
      queries: declared<WindowQueries<SampleEvent>>(isObject),
      proposal: declared<SampleProposal>(isObject),
    },
  },
  ({ queries, proposal }) =>
    Effect.sync(() => queries.update(proposal.after)).pipe(Effect.as(Component.noop)),
);

/**
 * A resource timeline with a toolbar for the scale and the time zone, and, with `queries`, for
 * moving to the window before or after. It is read-only unless `editing` is given; with
 * `resourceQueries` the rooms load a page or a branch at a time.
 */
export const FrontDesk = Html.component({
  name: "FrontDesk",
  props: Schema.Struct({
    /** The resources and events to show. With `queries`, the events are what has loaded. */
    input: declared<SampleBoard>((u) => typeof u === "object" && u !== null),
    queries: Schema.optional(declared<WindowQueries<SampleEvent>>((u) => typeof u === "object")),
    /** Loads the rooms a page or a branch at a time; `input.resources` are then not used. */
    resourceQueries: Schema.optional(declared<ResourceQueries>((u) => typeof u === "object")),
    anchor: Schema.optional(Schema.String),
    title: Schema.optional(Schema.String),
    /** The moment to mark as now, and where "Today" leads. Without it there is neither. */
    now: Schema.optional(Schema.String),
    /** Lets the events move and resize. Without it the board is read-only. */
    editing: Schema.optional(
      declared<EditingInput<{ kind: StayKind }>>((u) => typeof u === "object" && u !== null),
    ),
    /**
     * Whether the board accepts proposals, by updating the event in `queries`. Defaults to true;
     * without `queries` there is nothing to update, so proposals are only reported.
     */
    acceptProposals: Schema.optional(Schema.Boolean),
    /**
     * Scrolling within reach of either end of the range adds the window beyond it, and loads
     * it by itself. Without it the board shows one window, moved with the arrows.
     */
    endless: Schema.optional(Schema.Boolean),
    /**
     * A collapsed floor or room shows the stays of the rooms and beds under it. Given, the
     * toolbar offers a toggle that starts at this value; left out, there is no toggle.
     */
    stackCollapsed: Schema.optional(Schema.Boolean),
  }),
  model: Schema.Struct({
    ...TimelineNavigation.fields,
    ...TimelineExtent.fields,
    revision: Schema.Number,
    stacked: Schema.Boolean,
    sidebarCollapsed: Schema.Boolean,
  }),
  message: Message,
  events: FrontDeskEvents,
}).make({
  init: ({ props }) => ({
    anchor: props.anchor ?? "2026-10-26T12:00Z",
    preset: "day",
    timeZone: "UTC",
    ...noExtent,
    revision: 0,
    stacked: props.stackCollapsed ?? false,
    sidebarCollapsed: false,
  }),
  update: {
    // A new scale or a jump starts from one window again.
    PickedPreset: ($, { preset }) => $.set({ ...$.model, ...noExtent, preset }),
    PickedTimeZone: ($, { timeZone }) => $.evolve({ timeZone }),
    ClickedPrevious: ($) => $.set({ ...$.model, ...noExtent, anchor: steppedAnchor($.model, -1) }),
    ClickedNext: ($) => $.set({ ...$.model, ...noExtent, anchor: steppedAnchor($.model, 1) }),
    ClickedToday: ($) =>
      $.props.now ? $.set({ ...$.model, ...noExtent, anchor: $.props.now }) : $.model,
    ReachedEdge: ($, { edge }) => $.set({ ...$.model, ...extendedNavigation($.model, edge) }),
    ChangedQueries: ($) => $.evolve({ revision: (revision) => revision + 1 }),
    ToggledStack: ($, { pressed }) => $.evolve({ stacked: pressed }),
    ToggledSidebar: ($, { collapsed }) => $.evolve({ sidebarCollapsed: collapsed }),
    Proposed: ($, { proposal }) => {
      const reported = $.emit(FrontDeskEvents.Proposed({ proposal }));
      return $.props.acceptProposals !== false && $.props.queries
        ? reported.run(AcceptProposal.make({ queries: $.props.queries, proposal }))
        : reported;
    },
  },
  subscriptions: ({ props }) => [
    ...(props.queries
      ? [watchStore("queries", props.queries, () => Message.ChangedQueries())]
      : []),
    ...(props.resourceQueries
      ? [watchStore("resource-queries", props.resourceQueries, () => Message.ChangedQueries())]
      : []),
  ],
  view: (h, model) => {
    const props = h.props;
    const extended = props.endless ? extendedViewOf(model, model) : undefined;
    const view = extended ?? navigationViewOf(model);
    const windows = extended?._tag === "Success" ? extended.success.windows : undefined;
    const title = props.title ?? "Front desk";
    const titleId = `${title.toLowerCase().replaceAll(/\W+/g, "-")}-title`;
    const loaded = props.queries?.getSnapshot();
    const loadedResources = props.resourceQueries?.getSnapshot();
    return h.section
      .attr("aria-labelledby", titleId)
      .class("mx-auto flex max-w-6xl flex-col overflow-hidden rounded-xl border bg-card shadow-xs")
      .children(
        h.div.class("p-4").children(
          GanttToolbar(h, {
            title,
            titleId,
            description:
              view._tag === "Success"
                ? `${rangeTextOf(view.success)} · ${model.timeZone}`
                : "The timeline cannot be shown.",
            controls: [
              props.queries && view._tag === "Success"
                ? GanttNavigation(h, {
                    onToday: props.now ? Message.ClickedToday() : undefined,
                    onPrevious: Message.ClickedPrevious(),
                    onNext: Message.ClickedNext(),
                  })
                : undefined,
              props.stackCollapsed === undefined
                ? undefined
                : Toggle(h, {
                    props: { pressed: model.stacked },
                    variant: "outline",
                    size: "sm",
                    onToggle: ({ pressed }) => Message.ToggledStack({ pressed }),
                  })
                    .class("text-xs")
                    .attr("title", "Show the stays under a collapsed room on its own row")
                    .children("Stack collapsed"),
              SegmentedControl(h, {
                label: "Scale",
                value: model.preset,
                items: timelineScales.map((value) => ({
                  value,
                  label: value[0]!.toUpperCase() + value.slice(1),
                })),
                onPick: (preset) => Message.PickedPreset({ preset }),
              }),
              SegmentedControl(h, {
                label: "Time zone",
                value: model.timeZone,
                items: timeZones.map((value) => ({ value, label: value })),
                onPick: (timeZone) => Message.PickedTimeZone({ timeZone }),
              }),
            ],
          }),
        ),
        view._tag === "Success"
          ? GanttBoard<typeof Message.Type, { kind: StayKind }>(h, {
              props: {
                range: view.success.range,
                slotDuration: view.success.slotDuration,
                timeZone: view.success.timeZone,
                resources: loadedResources ? loadedResources.resources : props.input.resources,
                events: loaded ? loaded.events : props.input.events,
                loading: props.queries &&
                  loaded && {
                    coverage: loaded.coverage,
                    onLoadWindow: props.queries.observe,
                    windows,
                  },
                resourceLoading: props.resourceQueries &&
                  loadedResources && {
                    coverage: loadedResources.coverage,
                    onLoad: props.resourceQueries.observe,
                  },
                ...(props.editing && { editing: props.editing }),
              },
              proposed: (proposal) => Message.Proposed({ proposal }),
              reachedEdge: props.endless ? (edge) => Message.ReachedEdge({ edge }) : undefined,
              stackCollapsed: model.stacked,
              sidebarCollapsed: model.sidebarCollapsed,
              toggledSidebar: (collapsed) => Message.ToggledSidebar({ collapsed }),
              label: "Room timeline",
              resourceHeader: "Room",
              slotLabel: (slot, previous) => slotLabel(model.preset, slot, previous),
              slotWidth: slotWidth[model.preset],
              isQuietSlot: model.preset === "day" ? isWeekend : undefined,
              eventLabel: ({ event }, timeZone) =>
                `${event.title}, ${timeOf(event.start, timeZone)} – ${timeOf(event.end, timeZone)}`,
              eventTone: (event) => (event.data?.kind === "maintenance" ? "warning" : "primary"),
              eventDetail: ({ event }, timeZone) => stayText(event, timeZone),
              now: props.now,
              words,
              class: "max-h-[60vh] rounded-none border-x-0 border-b-0",
            })
          : h.div
              .attr("role", "alert")
              .class("border-t p-4 text-sm text-destructive")
              .children(
                h.ul
                  .class("list-disc ps-5")
                  .children(
                    ...view.failure.issues.map((issue) =>
                      h.li.children(h.code.children(issue.path.join(".")), `: ${issue.message}`),
                    ),
                  ),
              ),
      );
  },
});
