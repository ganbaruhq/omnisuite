import type { View } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import {
  slotBoxOf,
  type CalendarEvent,
  type EventPlacement,
  type EventProposal,
  type TimelineResourceRow,
  type TimelineRow,
  type TimelineSlot,
} from "@omnisuite/calendar-core";
import { Button } from "@omnisuite/ui/effect/components/button";
import { SegmentedRadioGroup } from "@omnisuite/ui/effect/components/segmented-control";
import { Icon } from "@omnisuite/ui/effect/lib/icons";
import { cn } from "cn";
import { instantOffsetOf } from "./navigation.js";
import type { ResourceScopeLoading } from "./resource-loading.js";
import { ResourceTimeline, type ResourceTimelineProps } from "./resource-timeline.js";
import { TimelineScrollbars } from "./scrollbars.js";
import type { TimelineEdge, VirtualRowsOptions } from "./viewport.js";

// The resource timeline drawn as a Gantt board: a sticky column of resources beside a grid of
// time, with events as cards. `GanttBoard` draws every part of `ResourceTimeline`, so a page
// gives it the data and a few words; `GanttToolbar`, `GanttNavigation` and `SegmentedControl`
// draw what goes above it. Sizes are the board's own CSS variables, to override with a class:
// `--gantt-sidebar` (the resource column), `--gantt-row` (one lane) and `--gantt-header`.

/** The colour of an event's dot, and of its card while it is the one being previewed. */
export type GanttTone = "primary" | "destructive" | "success" | "warning" | "muted";

/** The colour of the dot that names an event's tone, on every view. */
export const toneDot: Record<GanttTone, string> = {
  primary: "bg-primary",
  destructive: "bg-destructive",
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  muted: "bg-muted-foreground",
};

/**
 * An event on a calendar: a pale wash of its tone, with no border and no shadow. The wash is
 * mixed into the card's own colour, so it is opaque and the grid's lines do not show through.
 */
export const toneSurface: Record<GanttTone, string> = {
  primary: "bg-[color-mix(in_oklab,var(--color-primary)_14%,var(--color-card))]",
  destructive: "bg-[color-mix(in_oklab,var(--color-destructive)_14%,var(--color-card))]",
  success: "bg-[color-mix(in_oklab,var(--color-emerald-500)_16%,var(--color-card))]",
  warning: "bg-[color-mix(in_oklab,var(--color-amber-500)_20%,var(--color-card))]",
  muted: "bg-[color-mix(in_oklab,var(--color-muted-foreground)_14%,var(--color-card))]",
};
/** An event that goes on past the edge of what is shown has square corners there. */
export const eventClipped = "data-starts-before:rounded-s-none data-ends-after:rounded-e-none";

/** The two lines of an axis slot: a quieter one above the one that names the slot. */
export interface GanttSlotLabel {
  readonly top: string;
  readonly bottom: string;
}

/** What a board says about a branch of resources that is not simply loaded, and what it offers. */
export interface GanttBranchText {
  readonly message: string;
  readonly action?: {
    /** The words on the button. */
    readonly verb: string;
    /** Its accessible name, before the parent's title. */
    readonly label: string;
    readonly kind: "retry" | "more";
  };
}

/** Every sentence a board can show. A page overrides the ones that should name its own things. */
export interface GanttWords {
  readonly windowUnknown: string;
  readonly windowPending: string;
  readonly windowEmpty: string;
  readonly windowFailed: string;
  readonly retry: string;
  readonly retrying: string;
  readonly listLoading: string;
  readonly listLoadingMore: string;
  readonly listEmpty: string;
  readonly listFailed: string;
  readonly now: string;
  readonly hideSidebar: string;
  readonly showSidebar: string;
  branch(loading: ResourceScopeLoading, title: string): GanttBranchText | undefined;
}

export const ganttWords: GanttWords = {
  windowUnknown: "Events for this window have not been requested.",
  windowPending: "Loading events for this window…",
  windowEmpty: "Nothing is scheduled in this window.",
  windowFailed: "Could not load events for this window.",
  retry: "Retry",
  retrying: "Retrying…",
  listLoading: "Loading…",
  listLoadingMore: "Loading more…",
  listEmpty: "There is nothing to show.",
  listFailed: "Could not load more. What is loaded is still shown.",
  now: "Now",
  hideSidebar: "Collapse the resource column",
  showSidebar: "Expand the resource column",
  branch: (loading, title) => {
    switch (loading.state.status) {
      case "pending":
        return { message: "Loading…" };
      case "failed":
        return {
          message: `Could not load what is under ${title}.`,
          action: { verb: "Retry", label: "Retry loading", kind: "retry" },
        };
      case "loaded-empty":
        return { message: `Nothing to show under ${title}.` };
      case "loaded":
        return loading.hasMore
          ? {
              message: "More are available.",
              action: { verb: "Load more", label: "Load more under", kind: "more" },
            }
          : undefined;
      default:
        return undefined;
    }
  },
};

/**
 * Where a lazy parent's children end among the visible rows: the status of that branch goes just
 * after its last descendant, so that "Load more" sits below the children it would add to. Parents
 * nested in each other end at the same row, innermost first.
 */
export function branchEnds(rows: readonly TimelineRow[], collapsedIds: ReadonlySet<string>) {
  const ends = new Map<number, TimelineRow[]>();
  rows.forEach((row, index) => {
    if (!row.resource.lazyChildren || collapsedIds.has(row.resource.id)) return;
    let last = index;
    while (rows[last + 1] && rows[last + 1]!.depth > row.depth) last += 1;
    ends.set(last, [row, ...(ends.get(last) ?? [])]);
  });
  return ends;
}

const row = "flex w-max min-w-full";
const sidebarCell =
  // Opaque: what scrolls under the column, such as what a failed window says, must not show.
  // The shadow draws the row's bottom line over itself, opaque too, so nothing shows in the
  // line between two cells either.
  "sticky start-0 z-20 w-(--gantt-sidebar) shrink-0 border-e border-border/50 bg-background shadow-[0_1px_0_color-mix(in_oklab,var(--border)_50%,var(--background))]";
const statusCell = "sticky start-0 z-20 flex items-center gap-2 px-2.5 py-1.5 text-xs";
const card =
  "my-0.5 flex min-w-0 items-center gap-2 overflow-hidden rounded-md border px-2.5 text-xs";
const clipped =
  "data-starts-before:rounded-s-none data-starts-before:border-s-0 data-ends-after:rounded-e-none data-ends-after:border-e-0";
// The width at which a card shows its own title (`@[4rem]`), the least a card is drawn at
// (`min-w-7`: both resize handles and a middle left to drag by), and the space kept around a
// title drawn beside its card.
const titleFits = "4rem";
const narrowest = "1.75rem";
const besideGap = "0.375rem";
// A strip just outside an event's edge, so the whole card stays the part to drag by. Its grip
// shows while the pointer is on the card or the strip.
const resizeHandle =
  "z-10 w-2 cursor-col-resize after:absolute after:inset-y-1.5 after:w-1 after:rounded-full after:bg-muted-foreground after:opacity-0 after:transition-opacity group-hover/event:after:opacity-50 hover:after:opacity-80 data-[edge=start]:-translate-x-full data-[edge=start]:after:start-px data-[edge=end]:translate-x-full data-[edge=end]:after:end-px rtl:data-[edge=start]:translate-x-full rtl:data-[edge=end]:-translate-x-full";

export interface GanttBoardOptions<Msg, TData = unknown> {
  /** The range, the resources and the events, with loading and editing: the timeline's props. */
  readonly props: ResourceTimelineProps;
  /** The message for a proposal the timeline emits; without it proposals are dropped. */
  readonly proposed?: ((proposal: EventProposal<TData>) => Msg) | undefined;
  /** The accessible name of the board, such as "Room timeline". */
  readonly label: string;
  /** The heading of the resource column, such as "Room". */
  readonly resourceHeader: string;
  readonly slotLabel: (slot: TimelineSlot, previous: TimelineSlot | undefined) => GanttSlotLabel;
  /** Slots to shade, such as weekends or the hours a desk is closed. */
  readonly isQuietSlot?: ((slot: TimelineSlot) => boolean) | undefined;
  /** The least width of one slot, as a CSS length. Defaults to `7rem`. */
  readonly slotWidth?: string | undefined;
  /**
   * A collapsed parent shows the events of the rows under it, stacked in its own row. They are
   * read-only there: expand the parent to move or resize one.
   */
  readonly stackCollapsed?: boolean | undefined;
  /** Folds the resource column to a narrow strip, which leaves the lanes the width. */
  readonly sidebarCollapsed?: boolean | undefined;
  /**
   * Given, the resource column's heading has a button that folds and unfolds the column; the
   * message says whether it should now be collapsed.
   */
  readonly toggledSidebar?: ((collapsed: boolean) => Msg) | undefined;
  /** The accessible name of an event, such as its title and times. */
  readonly eventLabel: (placement: EventPlacement<TData>, timeZone: string) => string;
  readonly eventTone?: ((event: CalendarEvent<TData>) => GanttTone) | undefined;
  /** A quieter second text on an event's card, shown where the card is wide enough. */
  readonly eventDetail?:
    | ((placement: EventPlacement<TData>, timeZone: string) => string | undefined)
    | undefined;
  /** A quieter text at the end of a resource's cell, such as how many events it has. */
  readonly resourceDetail?: ((row: TimelineResourceRow) => string | undefined) | undefined;
  /** A moment to mark with a line across the board, shown while it is in the range. */
  readonly now?: string | undefined;
  readonly words?: Partial<GanttWords> | undefined;
  /**
   * Only the rows near what the viewer sees are drawn, so a board of thousands of resources
   * scrolls like one of ten. On by default; `false` draws every row, and an object tunes it.
   */
  readonly virtualRows?: boolean | VirtualRowsOptions | undefined;
  /**
   * The message for the viewer scrolling within reach of the start or the end of the range,
   * for a page that extends the range there: see `extendedViewOf`. Without it the board ends
   * where its range does.
   */
  readonly reachedEdge?: ((edge: TimelineEdge) => Msg) | undefined;
  /** Classes for the scrolling board, after its own: a height, a border, or the variables. */
  readonly class?: string | undefined;
}

/**
 * A `ResourceTimeline` drawn as a Gantt board, with nothing left to style: the resource column
 * and the axis stay in view while the rows scroll, a group heads its rows, events are cards
 * that move and resize when `props.editing` is given, and loading says what it is doing where it
 * happens. Invalid props are listed in place of the board.
 */
export const GanttBoard = <Msg, TData = unknown>(
  h: Html.H<Msg>,
  options: GanttBoardOptions<Msg, TData>,
) => {
  const words = { ...ganttWords, ...options.words };
  const folded = options.sidebarCollapsed === true;
  const slotWidth = options.slotWidth ?? "7rem";
  // The least width of a card in slots, at the least width of a slot, so that lanes keep
  // apart the cards that would be drawn over one another. Known only for widths in rem.
  const rems = (length: string) => Number(/^([\d.]+)rem$/.exec(length)?.[1] ?? Number.NaN);
  const minEventSpan = rems(narrowest) / rems(slotWidth);
  const lanes = (className?: string) =>
    h.div
      .class(cn("flex-1", className))
      .style({ minWidth: `calc(var(--timeline-span) * ${slotWidth})` });
  const tone = (event: CalendarEvent<any>) => toneDot[options.eventTone?.(event) ?? "primary"];
  const spinner = () => Icon(h, "loader").class("size-3.5 animate-spin text-muted-foreground");
  const action = () => Button(h, { size: "xs", variant: "outline" });
  const virtualRows =
    options.virtualRows === false
      ? undefined
      : typeof options.virtualRows === "object"
        ? options.virtualRows
        : {};

  return ResourceTimeline(h, {
    props: {
      ...options.props,
      ...(minEventSpan > 0 && Number.isFinite(minEventSpan) && { minEventSpan }),
      ...(options.stackCollapsed && { stackCollapsed: true }),
      ...(virtualRows && { virtualRows }),
      ...(options.reachedEdge && { edges: true }),
    },
    onEmit: {
      Proposed: ({ proposal }) => options.proposed?.(proposal as EventProposal<TData>),
      // A rule that throws rejects the destination, which the preview already shows.
      RuleFailed: () => undefined,
      ReachedEdge: ({ edge }) => options.reachedEdge?.(edge),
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
      const { collapsedIds, loading, resourceLoading, visibleRows } = timeline;
      const { slots, timeZone } = timeline.timeline;
      const ends = branchEnds(visibleRows, collapsedIds);
      const nowAt = options.now ? instantOffsetOf(timeline.timeline, options.now) : undefined;
      // A level is half a chevron wide (`size-3.5`), so a child's chevron starts under the
      // middle of its parent's.
      const indent = (depth: number) => `${0.5 + depth * 0.4375}rem`;

      const branchStatus = (parent: TimelineRow) => {
        const branch = resourceLoading!.branch(parent.resource.id);
        const text = words.branch(branch, parent.resource.title);
        const button =
          text?.action &&
          (text.action.kind === "retry" ? timeline.retryResources : timeline.loadMoreResources)(
            action().attr("aria-label", `${text.action.label} ${parent.resource.title}`),
            branch,
          );
        return timeline
          .scopeStatus(
            h.div
              .key(`${parent.resource.id}-status`)
              .class(cn(row, "border-b border-border/50 empty:hidden")),
            branch,
          )
          ?.children(
            text
              ? h.div
                  .class(statusCell)
                  .style({ paddingInlineStart: `calc(${indent(parent.depth + 1)} + 1.5rem)` })
                  .children(
                    branch.state.status === "pending" ? spinner() : undefined,
                    h.span
                      .class(
                        branch.state.status === "failed"
                          ? "text-destructive"
                          : "text-muted-foreground",
                      )
                      .children(text.message),
                    button?.children(text.action!.verb),
                  )
              : undefined,
          );
      };

      const list = resourceLoading?.list;
      const listBusy = list?.state.status === "pending" || list?.state.status === "unknown";
      const listText = listBusy
        ? visibleRows.length > 0
          ? words.listLoadingMore
          : words.listLoading
        : list?.state.status === "loaded-empty"
          ? words.listEmpty
          : undefined;
      const listStatus =
        list &&
        timeline
          .scopeStatus(h.div.class(cn(row, "border-b border-border/50 empty:hidden")), list)
          ?.children(
            list.state.status === "failed"
              ? h.div
                  .class(statusCell)
                  .children(
                    h.span.class("text-destructive").children(words.listFailed),
                    timeline.retryResources(action(), list)?.children(words.retry),
                  )
              : listText
                ? h.div
                    .class(cn(statusCell, "text-muted-foreground"))
                    .children(listBusy ? spinner() : undefined, listText)
                : undefined,
          );

      const resourceCell = (shown: TimelineRow) => {
        const disclosure = timeline.disclosure(
          h.button.class(
            "flex size-6 shrink-0 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring aria-expanded:[&>svg]:rotate-90",
          ),
          shown,
        );
        const detail = shown.kind === "resource" ? options.resourceDetail?.(shown) : undefined;
        // The name sits on the row's first lane however many lanes the row has, and stays
        // under the axis while a tall row scrolls past.
        return h.div
          .class(cn(sidebarCell, "text-xs", folded && "overflow-hidden"))
          .style({ paddingInlineStart: folded ? "0" : indent(shown.depth) })
          .children(
            h.div
              // A pixel short of a row, which its bottom border takes.
              .class(
                cn(
                  "sticky top-(--gantt-header) flex h-[calc(var(--gantt-row)-1px)] items-center gap-1 pe-2.5",
                  // Folded, the names are neither seen nor reached by the keyboard.
                  folded && "invisible",
                ),
              )
              .children(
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
                detail
                  ? h.span.class("shrink-0 text-muted-foreground tabular-nums").children(detail)
                  : undefined,
              ),
          );
      };

      // A card too narrow for a word keeps only its dot, so its title is drawn after it, over
      // the empty lane as far as the next card. All in CSS, since only the browser knows how
      // wide a slot came out: the title has no width once its card is wide enough to hold it.
      type ResourceRow = Pick<
        Extract<TimelineRow, { readonly laneCount: number }>,
        "placements" | "laneCount"
      > & { readonly resource: { readonly id: string } };
      // Where the next card in a placement's lane starts, in slots: the end of the range when
      // none follows. Worked out once for a row, lane by lane, since every card asks.
      const nextStarts = new WeakMap<object, Map<EventPlacement<any>, number>>();
      const nextAfter = (shown: ResourceRow, placement: EventPlacement<any>) => {
        let starts = nextStarts.get(shown.placements);
        if (!starts) {
          starts = new Map();
          const lanes = new Map<number, EventPlacement<any>[]>();
          for (const other of shown.placements) {
            const lane = lanes.get(other.lane);
            if (lane) lane.push(other);
            else lanes.set(other.lane, [other]);
          }
          for (const lane of lanes.values()) {
            lane.sort((a, b) => a.offset - b.offset);
            for (const card of lane) {
              const end = card.offset + card.span;
              // The first card in the lane that starts at or after this one's end.
              let low = 0;
              let high = lane.length;
              while (low < high) {
                const middle = (low + high) >> 1;
                if (lane[middle]!.offset < end) low = middle + 1;
                else high = middle;
              }
              // A card with no width ends where it starts, so the search may find itself.
              const next = lane[low] === card ? lane[low + 1] : lane[low];
              starts.set(card, next?.offset ?? timeline.timeline.span);
            }
          }
        }
        return starts.get(placement) ?? timeline.timeline.span;
      };

      const titlesBeside = (shown: ResourceRow) => {
        const share = (slots: number) => `${((slots / timeline.timeline.span) * 100).toFixed(4)}%`;
        // Not for the card being moved or resized: its preview stands in for it elsewhere.
        const held = timeline.editor?.gesture?.occurrenceId;
        return timeline.shownPlacements(shown).flatMap(({ placement }) => {
          if (placement.occurrenceId === held) return [];
          const end = placement.offset + placement.span;
          const next = nextAfter(shown, placement);
          return [
            h.span
              .key(`beside:${placement.occurrenceId}`)
              .attr("aria-hidden", "true")
              .class(
                "pointer-events-none absolute flex items-center gap-1.5 overflow-hidden text-xs font-medium",
              )
              .style({
                insetInlineStart: `calc(max(${share(end)}, ${share(placement.offset)} + ${narrowest}) + ${besideGap})`,
                insetBlockStart: `${(placement.lane / shown.laneCount) * 100}%`,
                insetBlockEnd: `${((shown.laneCount - 1 - placement.lane) / shown.laneCount) * 100}%`,
                maxWidth: `min(12rem, ${share(next)} - max(${share(end)}, ${share(placement.offset)} + ${narrowest}) - 2 * ${besideGap}, (${titleFits} - ${share(placement.span)}) * 9999)`,
              })
              .children(
                h.span.class(cn("size-2 shrink-0 rounded-full", tone(placement.event))),
                h.span.class("truncate").children(placement.event.title),
              ),
          ];
        });
      };

      // `crowded`: the next card follows at once, so nothing can be drawn beside this one and
      // it keeps its dot however narrow it is. `above`: its place in the stack, the earlier
      // the higher, so a short event at its least width lies over the one after it.
      const eventCard = (
        placement: EventPlacement<any>,
        crowded: boolean,
        above: number,
        laneCount: number,
      ) => {
        const detail = options.eventDetail?.(placement, timeZone);
        return timeline
          .event(
            h.div
              .key(placement.occurrenceId)
              .attr("aria-label", options.eventLabel(placement, timeZone))
              .attr("title", placement.event.title)
              .style({ zIndex: String(above) })
              .class(
                cn(
                  "group/event mt-0.5 flex min-w-7 items-stretch rounded-md border text-xs",
                  placement.lane === laneCount - 1 && "mb-0.5",
                  clipped,
                  // A hairline border and the theme's lowest shadow lift a card off the grid; a
                  // flat theme leaves only the hairline. It is a border, not a ring, so it stays
                  // inside the card and the gap stays clear.
                  "@container border-foreground/10 bg-background shadow-xs transition-colors select-none",
                  "data-movable:cursor-grab data-movable:hover:border-foreground/20 data-editable:focus-visible:outline-2 data-editable:focus-visible:outline-offset-1 data-editable:focus-visible:outline-ring",
                ),
              ),
            placement,
          )
          .children(
            timeline.resizeHandle(h.div.key("start").class(resizeHandle), placement, "start"),
            h.div
              .key("clip")
              .class("min-w-0 flex-1 overflow-hidden rounded-[inherit]")
              .children(
                h.div
                  .key("content")
                  .class(
                    "flex h-full items-center justify-center gap-2 @[3rem]:justify-start @[3rem]:px-2.5",
                  )
                  .children(
                    h.span
                      .key("tone")
                      .attr("aria-hidden", "true")
                      .class(
                        cn(
                          "size-2 shrink-0 rounded-full",
                          !crowded && "hidden @[4rem]:block",
                          tone(placement.event),
                        ),
                      ),
                    h.span
                      .key("title")
                      .class("hidden flex-1 truncate font-medium @[4rem]:block")
                      .children(placement.event.title),
                    detail
                      ? h.span
                          .key("detail")
                          .class(
                            "hidden shrink-0 text-muted-foreground tabular-nums @[14rem]:inline",
                          )
                          .children(detail)
                      : undefined,
                  ),
              ),
            timeline.resizeHandle(h.div.key("end").class(resizeHandle), placement, "end"),
          );
      };

      const rowOf = (shown: TimelineRow) => {
        // A collapsed parent with events under it draws them stacked, in place of its own.
        const stack = timeline.stackOf(shown);
        const stackLane = () => {
          const drawn = { resource: shown.resource, ...stack! };
          return timeline
            .lane(
              lanes(
                "isolate min-h-[calc(var(--timeline-lane-count)*var(--gantt-row))] overflow-x-clip",
              ),
              drawn,
            )
            .children(
              ...titlesBeside(drawn),
              ...timeline
                .shownPlacements(drawn)
                .map(({ placement, index }) =>
                  eventCard(
                    placement,
                    nextAfter(drawn, placement) <= placement.offset + placement.span,
                    drawn.placements.length - index,
                    drawn.laneCount,
                  ),
                ),
            );
        };
        if (shown.kind === "group")
          return timeline
            .groupRow(
              h.div
                .key(shown.resource.id)
                .class(cn(row, "min-h-(--gantt-row) border-b border-border/50 bg-muted/60")),
              shown,
            )
            .children(resourceCell(shown), stack ? stackLane() : lanes());
        const previewed = timeline.editor?.preview?.placement?.event;
        if (stack)
          return timeline
            .resourceRow(
              h.div.key(shown.resource.id).class(cn(row, "border-b border-border/50")),
              shown,
            )
            .children(resourceCell(shown), stackLane());
        return timeline
          .resourceRow(
            h.div.key(shown.resource.id).class(cn(row, "border-b border-border/50")),
            shown,
          )
          .children(
            resourceCell(shown),
            timeline
              .lane(
                lanes(
                  "isolate min-h-[calc(var(--timeline-lane-count)*var(--gantt-row))] overflow-x-clip",
                ),
                shown,
              )
              .children(
                ...titlesBeside(shown),
                ...timeline
                  .shownPlacements(shown)
                  .map(({ placement, index }) =>
                    eventCard(
                      placement,
                      nextAfter(shown, placement) <= placement.offset + placement.span,
                      shown.placements.length - index,
                      shown.laneCount,
                    ),
                  ),
                timeline
                  .preview(
                    h.div
                      .key("preview")
                      .style({ zIndex: String(shown.placements.length + 1) })
                      .class(
                        cn(
                          card,
                          clipped,
                          // Drawn as the card is, unless it may not go there.
                          "@container z-10 min-w-7 border-foreground/10 bg-background px-0 text-foreground shadow-xs data-not-allowed:border-destructive data-not-allowed:bg-destructive/10",
                        ),
                      ),
                    shown,
                  )
                  ?.children(
                    // As its card: nothing inside until there is room for the title.
                    h.div
                      .class("hidden min-w-0 flex-1 items-center gap-2 px-2.5 @[4rem]:flex")
                      .children(
                        h.span
                          .attr("aria-hidden", "true")
                          .class(
                            cn(
                              "size-2 shrink-0 rounded-full",
                              previewed ? tone(previewed) : undefined,
                            ),
                          ),
                        h.span.class("truncate font-medium").children(previewed?.title ?? ""),
                      ),
                  ),
              ),
          );
      };

      const status = loading?.state.status;
      const statusWords = (of: Exclude<typeof status, "loaded" | undefined>) =>
        of === "failed"
          ? [
              h.span.class("text-destructive").children(words.windowFailed),
              timeline.retry(action())?.children(words.retry),
            ]
          : [
              of === "pending" ? spinner() : undefined,
              h.span
                .class("text-muted-foreground")
                .children(
                  of === "pending"
                    ? words.windowPending
                    : of === "loaded-empty"
                      ? words.windowEmpty
                      : words.windowUnknown,
                ),
            ];
      // A range loaded in pieces says how each piece is doing over that piece alone, so a
      // window loading ahead of the viewer shows nothing unless they get there first.
      const pieces = loading && loading.windows.length > 1 ? loading.windows : [];
      const windowStatus =
        pieces.length > 0
          ? undefined
          : timeline
              .windowStatus(
                h.div.class(cn(row, "border-b border-border/50 data-[status=loaded]:border-b-0")),
              )
              ?.children(
                status === "loaded" || status === undefined
                  ? undefined
                  : h.div.class(statusCell).children(...statusWords(status)),
              );
      const pieceStarts = pieces.map(
        (piece) => instantOffsetOf(timeline.timeline, piece.range.start) ?? 0,
      );
      const pieceStatuses =
        pieces.length === 0
          ? undefined
          : h.div
              // Under the axis, so the words sit in the middle of the rows however few there are.
              .class(
                "pointer-events-none absolute top-(--gantt-header) bottom-0 start-(--gantt-sidebar) end-0 z-10",
              )
              .children(
                ...pieces.flatMap((piece, index) => {
                  const of = loading!.states[index]?.status;
                  if (of !== "pending" && of !== "failed") return [];
                  // A window asked for again keeps its failure in view, and says it is
                  // loading in the button that asked.
                  const retrying = of === "pending" && (loading!.attempts[index] ?? 0) > 0;
                  const failed = of === "failed" || retrying;
                  const start = pieceStarts[index] ?? 0;
                  const end = pieceStarts[index + 1] ?? 100;
                  return [
                    h.div
                      .key(piece.key)
                      // Faintly shaded from edge to edge, so it is plain which stretch of time
                      // it is, with plain words in the middle: an empty state, not a card.
                      .class(
                        cn(
                          "absolute inset-y-0 flex items-center justify-center",
                          failed ? "bg-destructive/5" : "bg-foreground/[0.03]",
                        ),
                      )
                      .style({ insetInlineStart: `${start}%`, width: `${end - start}%` })
                      .children(
                        h.div
                          .attrs({
                            role: "status",
                            "aria-live": of === "failed" ? "assertive" : "polite",
                            "aria-busy": retrying ? "true" : undefined,
                            "data-status": of,
                          })
                          .class(
                            // One line beside its button, so it fits a single row.
                            "pointer-events-auto flex w-max max-w-[calc(100%-1rem)] items-center gap-2 text-center text-xs text-balance",
                          )
                          .children(
                            ...(failed
                              ? [
                                  h.span.class("text-destructive").children(words.windowFailed),
                                  timeline
                                    .retry(
                                      Button(h, { size: "xs", variant: "destructive" }).class(
                                        cn(retrying && "pointer-events-none opacity-80"),
                                      ),
                                    )
                                    ?.attrs({ "aria-disabled": retrying ? "true" : undefined })
                                    .children(
                                      retrying
                                        ? Icon(h, "loader").class("size-3.5 animate-spin")
                                        : undefined,
                                      retrying ? words.retrying : words.retry,
                                    ),
                                ]
                              : statusWords(of)),
                          ),
                      ),
                  ];
                }),
              );

      // Scrollbars over the lanes alone: the board's own are hidden, since they would run
      // under the resource column and the axis, which do not scroll along them.
      const scrollbar = (axis: "inline" | "block") =>
        h.div
          .key(axis)
          .attr("data-timeline-scrollbar", axis)
          .class(cn("absolute z-40 rounded-full", axis === "inline" ? "h-2" : "w-2"))
          .children(
            h.div.class(
              cn(
                "rounded-full bg-foreground/25 transition-colors hover:bg-foreground/40 data-dragging:bg-foreground/50",
                axis === "inline" ? "h-full" : "w-full",
              ),
            ),
          );
      const scrollbars = h.div
        .attr("aria-hidden", "true")
        .class(
          "opacity-0 transition-opacity duration-200 group-hover/gantt:opacity-100 data-active:opacity-100",
        )
        .onMount(TimelineScrollbars())
        .children(scrollbar("inline"), scrollbar("block"));

      // The lines between slots and the shading of quiet ones, drawn once behind every row.
      const grid = h.div
        .attr("aria-hidden", "true")
        .class("pointer-events-none absolute inset-y-0 start-(--gantt-sidebar) end-0")
        .children(
          ...slots.map((slot) => {
            const box = slotBoxOf(timeline.timeline, slot);
            return h.div
              .key(slot.start.toString())
              .class(
                cn(
                  "absolute inset-y-0 border-e border-border/50",
                  options.isQuietSlot?.(slot) && "bg-foreground/[0.03]",
                ),
              )
              .style({ insetInlineStart: `${box.inlineStart}%`, width: `${box.inlineSize}%` });
          }),
        );
      const nowMarker =
        nowAt === undefined
          ? undefined
          : h.div
              .attr("data-gantt-now", "")
              .class(
                "pointer-events-none absolute inset-y-0 start-(--gantt-sidebar) end-0 z-10 overflow-x-clip",
              )
              .children(
                h.div
                  .class("absolute inset-y-0 flex w-0 flex-col items-center")
                  .style({ insetInlineStart: `${nowAt}%` })
                  .children(
                    h.div
                      .class(
                        "sticky top-(--gantt-header) rounded-b-md bg-primary px-1.5 py-0.5 text-[0.625rem] leading-none font-medium whitespace-nowrap text-primary-foreground",
                      )
                      .children(words.now),
                    h.div.attr("aria-hidden", "true").class("w-px flex-1 bg-primary"),
                  ),
              );

      return h.div.children(
        timeline.editStatus(h.div.class("sr-only")),
        timeline.root(h.div.class("group/gantt relative [--timeline-event-gap:1px]")).children(
          timeline
            .viewport(
              h.div
                .attrs({
                  "aria-label": options.label,
                  "aria-busy": status === "pending" ? "true" : undefined,
                  "data-sidebar": folded ? "collapsed" : "expanded",
                })
                .class(
                  cn(
                    "relative isolate max-h-[70vh] [scrollbar-width:none] rounded-lg border bg-secondary/50 [--gantt-header:3.5rem] [--gantt-row:2.25rem] [--gantt-sidebar:14rem] focus-visible:outline-2 focus-visible:outline-ring",
                    options.class,
                    // Over whatever width the page gave the column.
                    folded && "[--gantt-sidebar:2.5rem]!",
                  ),
                ),
            )
            .children(
              h.div.class("relative w-max min-w-full").children(
                grid,
                pieceStatuses,
                h.div
                  .class(
                    cn(
                      row,
                      "sticky top-0 z-30 h-(--gantt-header) border-b border-border/50 bg-background/90 text-xs backdrop-blur-sm",
                    ),
                  )
                  .children(
                    h.div
                      .class(
                        cn(
                          sidebarCell,
                          // Opaque: the axis scrolls under it.
                          "flex items-end justify-between gap-2 bg-background p-2.5 font-medium text-muted-foreground backdrop-blur-none",
                          folded && "justify-center px-0 pb-1.5",
                        ),
                      )
                      .children(
                        folded
                          ? undefined
                          : h.span.class("truncate").children(options.resourceHeader),
                        options.toggledSidebar
                          ? Button(h, {
                              size: "icon",
                              variant: "ghost",
                              onPress: options.toggledSidebar(!folded),
                            })
                              .attrs({
                                "aria-label": folded ? words.showSidebar : words.hideSidebar,
                                "aria-expanded": folded ? "false" : "true",
                                title: folded ? words.showSidebar : words.hideSidebar,
                                "data-gantt-sidebar-toggle": "",
                              })
                              .class("-my-1 size-6 shrink-0")
                              .children(Icon(h, "layout-sidebar").class("size-3.5"))
                          : undefined,
                      ),
                    timeline.axis(lanes()).children(
                      ...slots.map((slot, index) => {
                        const label = options.slotLabel(slot, slots[index - 1]);
                        const current =
                          nowAt !== undefined &&
                          instantOffsetOf({ slots: [slot], span: 1 }, options.now!) !== undefined;
                        return timeline
                          .axisSlot(
                            h.div
                              .key(slot.start.toString())
                              .class(
                                "flex flex-col items-center justify-center gap-0.5 overflow-hidden border-e border-border/50 px-2 whitespace-nowrap data-repeated:bg-muted",
                              ),
                            slot,
                          )
                          .children(
                            h.span.class("text-muted-foreground").children(label.top),
                            h.strong
                              .class(cn("font-medium", current && "text-primary"))
                              .children(label.bottom),
                          );
                      }),
                    ),
                  ),
                windowStatus,
                timeline.rows(h.div).children(
                  ...timeline.shownRows.map((item) =>
                    timeline
                      .rowItem(
                        h.div
                          .key(item.row.resource.id)
                          // The board's own border closes the last row.
                          .class(
                            item.index === visibleRows.length - 1 &&
                              "[&>*:nth-last-child(1_of_:not(:empty))]:border-b-0",
                          ),
                        item,
                      )
                      .children(
                        rowOf(item.row),
                        ...(resourceLoading ? (ends.get(item.index) ?? []).map(branchStatus) : []),
                      ),
                  ),
                ),
                // The end of the list asks for the next page when it comes into view.
                timeline.listEnd(h.div.class("-mt-px h-px")),
                listStatus,
                nowMarker,
              ),
            ),
          scrollbars,
        ),
      );
    },
  });
};

/**
 * One choice out of a few, as segments in a track: the scale of a timeline, or its time zone.
 * It is a radio group drawn with the shared segmented control, so one segment is always
 * checked and the arrow keys move between them.
 */
export const SegmentedControl = <Msg, Value extends string>(
  h: Html.H<Msg>,
  options: {
    /** The accessible name of the group, such as "Scale". */
    readonly label: string;
    readonly value: Value;
    readonly items: ReadonlyArray<{ readonly value: Value; readonly label: string }>;
    readonly onPick: (value: Value) => NoInfer<Msg>;
  },
) =>
  SegmentedRadioGroup(h, {
    key: options.label,
    props: { value: options.value, items: options.items.map(({ value }) => ({ value })) },
    // The kit hands back one of `items`, which are the options' values.
    onEmit: { Picked: ({ value }) => options.onPick(value as Value) },
    view: (radio) =>
      radio.control(h, { items: options.items }).attr("aria-label", options.label),
  });

/** "Today" and the arrows to the window before and after; a message left out hides its button. */
export const GanttNavigation = <Msg>(
  h: Html.H<Msg>,
  options: {
    readonly onToday?: NoInfer<Msg> | undefined;
    readonly onPrevious: NoInfer<Msg>;
    readonly onNext: NoInfer<Msg>;
    readonly words?: {
      readonly today?: string;
      readonly previous?: string;
      readonly next?: string;
    };
  },
) =>
  h.div
    .attrs({ role: "group", "aria-label": "Navigate" })
    .class("flex items-center gap-1")
    .children(
      options.onToday === undefined
        ? undefined
        : Button(h, { variant: "outline", onPress: options.onToday })
            .class("text-xs")
            .children(options.words?.today ?? "Today"),
      Button(h, { size: "icon", variant: "ghost", onPress: options.onPrevious })
        .attr("aria-label", options.words?.previous ?? "Previous")
        .children(Icon(h, "chevron-left")),
      Button(h, { size: "icon", variant: "ghost", onPress: options.onNext })
        .attr("aria-label", options.words?.next ?? "Next")
        .children(Icon(h, "chevron-right")),
    );

/**
 * The bar above a board: what it shows on one side, with the range under it, and the controls
 * on the other, wrapping under the title on a narrow page.
 */
export const GanttToolbar = <Msg>(
  h: Html.H<Msg>,
  options: {
    readonly title: string;
    /** The id of the heading, for the region's `aria-labelledby`. */
    readonly titleId?: string | undefined;
    /** A quieter line under the title, such as the range shown. */
    readonly description?: string | undefined;
    readonly controls: View.Children<Msg, never>;
  },
) =>
  h.div
    .class("flex flex-wrap items-center justify-between gap-x-4 gap-y-3")
    .children(
      h.div
        .class("flex min-w-0 flex-col gap-1")
        .children(
          h.h2
            .attr("id", options.titleId)
            .class("truncate text-base leading-tight font-semibold")
            .children(options.title),
          options.description
            ? h.p.class("text-xs text-muted-foreground tabular-nums").children(options.description)
            : undefined,
        ),
      h.div.class("flex flex-wrap items-center gap-2").children(...options.controls),
    );
