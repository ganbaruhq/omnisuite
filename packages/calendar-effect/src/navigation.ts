import { Subscription } from "@effect/ui";
import {
  timelinePresets,
  timelineViewResult,
  type Timeline,
  type TimelinePreset,
  type TimelineView,
  type TimelineViewOptions,
} from "@omnisuite/calendar-core";
import { Effect, Queue, Result, Schema, Stream } from "effect";
import { Temporal } from "temporal-polyfill";

// What a page keeps and works out to move a timeline through time: the state of its toolbar, the
// range that state shows, and where "previous", "next" and "today" lead. A page puts
// `TimelineNavigation` in its model and calls these from its update and its view.

/** The scales a toolbar can offer, in the order they widen. */
export const timelineScales = ["hour", "day", "week", "month"] as const;

/** How much each scale shows: the length of the range and of one slot. */
export type TimelineScaleViews = Readonly<
  Record<TimelinePreset, Pick<TimelineViewOptions, "visible" | "slotDuration">>
>;

/** Where a timeline is in time: the moment it is anchored on, its scale and its time zone. */
export const TimelineNavigation = Schema.Struct({
  anchor: Schema.String,
  preset: Schema.Literals(timelineScales),
  timeZone: Schema.String,
});
export type TimelineNavigation = typeof TimelineNavigation.Type;

/**
 * How far a timeline that scrolls without end has grown: the windows shown before the one the
 * navigation is anchored on, and after it. A page keeps it beside its `TimelineNavigation`.
 */
export const TimelineExtent = Schema.Struct({ before: Schema.Number, after: Schema.Number });
export type TimelineExtent = typeof TimelineExtent.Type;

/** A timeline that shows only the window it is anchored on. */
export const noExtent: TimelineExtent = { before: 0, after: 0 };

/** The range and slots a navigation shows, or the issues of an anchor or zone that cannot be. */
export const navigationViewOf = (
  navigation: TimelineNavigation,
  views: TimelineScaleViews = timelinePresets,
) =>
  timelineViewResult({
    preset: navigation.preset,
    anchor: navigation.anchor,
    timeZone: navigation.timeZone,
    ...views[navigation.preset],
  });

/**
 * The view of a navigation grown by `extent`: one range over every window, and `windows`, the
 * range of each, to give the timeline as `loading.windows` so that each loads once. A window
 * is as long as the scale shows, in the time zone shown, so a month is as long as that month.
 */
export const extendedViewOf = (
  navigation: TimelineNavigation,
  extent: TimelineExtent,
  views: TimelineScaleViews = timelinePresets,
) => {
  const view = navigationViewOf(navigation, views);
  if (view._tag !== "Success") return view;
  const visible = views[navigation.preset].visible ?? timelinePresets[navigation.preset].visible;
  const anchored = Temporal.ZonedDateTime.from(view.success.range.start);
  const edges = [anchored];
  for (let count = 0; count < extent.before; count++) edges.unshift(edges[0]!.subtract(visible));
  for (let count = 0; count <= extent.after; count++) edges.push(edges.at(-1)!.add(visible));
  const windows = edges
    .slice(1)
    .map((end, index) => ({ start: edges[index]!.toString(), end: end.toString() }));
  return Result.succeed({
    ...view.success,
    range: { start: windows[0]!.start, end: windows.at(-1)!.end },
    windows,
  });
};

/**
 * Where a navigation that scrolls without end goes when the viewer reaches an edge of its
 * range: one more window on that side. Past `maxWindows` the window furthest on the other side
 * is let go, so the range moves instead of growing. Spread the result into the page's model.
 */
export function extendedNavigation(
  navigation: TimelineNavigation & TimelineExtent,
  edge: "start" | "end",
  {
    maxWindows = 9,
    views = timelinePresets,
  }: { maxWindows?: number; views?: TimelineScaleViews } = {},
): Pick<TimelineNavigation, "anchor"> & TimelineExtent {
  const { anchor, before, after } = navigation;
  const [near, far] = edge === "start" ? [before, after] : [after, before];
  const grown = (near: number, far: number) =>
    edge === "start" ? { before: near, after: far } : { before: far, after: near };
  if (before + after + 1 < maxWindows) return { anchor, ...grown(near + 1, far) };
  if (far > 0) return { anchor, ...grown(near + 1, far - 1) };
  // Every window is on this side of the anchor already: the anchor follows.
  return {
    anchor: steppedAnchor(navigation, edge === "start" ? -1 : 1, views),
    ...grown(near, far),
  };
}

/**
 * The anchor of the window before or after the one shown: a moment inside it, in the time zone
 * shown. An invalid navigation stays where it is.
 */
export function steppedAnchor(
  navigation: TimelineNavigation,
  direction: -1 | 1,
  views: TimelineScaleViews = timelinePresets,
): string {
  const view = navigationViewOf(navigation, views);
  if (view._tag !== "Success") return navigation.anchor;
  const { range } = view.success;
  if (direction > 0) return range.end;
  const visible = views[navigation.preset].visible ?? timelinePresets[navigation.preset].visible;
  return Temporal.ZonedDateTime.from(range.start).subtract(visible).toString();
}

/** The range as text in its own time zone, such as "26 Oct 2026 – 1 Nov 2026". */
export function rangeTextOf(
  { range, timeZone }: Pick<TimelineView, "range" | "timeZone">,
  locale = "en-GB",
): string {
  const text = (moment: Temporal.ZonedDateTime) =>
    moment.toLocaleString(locale, { day: "numeric", month: "short", year: "numeric" });
  const start = Temporal.ZonedDateTime.from(range.start).withTimeZone(timeZone);
  // The range ends where the next begins, so its last day is the one before.
  const last = Temporal.ZonedDateTime.from(range.end)
    .withTimeZone(timeZone)
    .subtract({ nanoseconds: 1 });
  return start.toPlainDate().equals(last.toPlainDate())
    ? text(start)
    : `${text(start)} – ${text(last)}`;
}

/**
 * Where a moment is across a timeline, in percent of its width from the inline start; undefined
 * outside the range. A slot is as wide as its neighbours however long it lasts, so the moment is
 * placed inside its own slot.
 */
export function instantOffsetOf(
  timeline: Pick<Timeline, "slots" | "span">,
  moment: string | Temporal.Instant,
): number | undefined {
  const instant = typeof moment === "string" ? instantOf(moment) : moment;
  if (!instant) return undefined;
  const at = instant.epochMilliseconds;
  for (const slot of timeline.slots) {
    const start = slot.start.epochMilliseconds;
    const end = slot.end.epochMilliseconds;
    if (at < start || at >= end) continue;
    return ((slot.offset + (slot.span * (at - start)) / (end - start)) / timeline.span) * 100;
  }
  return undefined;
}

const instantOf = (text: string) => {
  try {
    return Temporal.Instant.from(text);
  } catch {
    try {
      return Temporal.ZonedDateTime.from(text).toInstant();
    } catch {
      return undefined;
    }
  }
};

/** A store an application owns, such as a query client: it tells its listeners when it changes. */
export interface ExternalStore {
  subscribe(listener: () => void): () => void;
}

/**
 * Sends `changed()` whenever the store publishes, for a page whose view reads the store's
 * snapshot. It also sends once on listening, as `useSyncExternalStore` reads again, since the
 * store can publish before the page has subscribed.
 */
export const watchStore = <Msg>(name: string, store: ExternalStore, changed: () => Msg) =>
  Subscription.make(name, [], () =>
    Stream.callback<Msg>((queue) =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const publish = () => Queue.offerUnsafe(queue, changed());
          const unsubscribe = store.subscribe(publish);
          publish();
          return unsubscribe;
        }),
        (unsubscribe) => Effect.sync(unsubscribe),
      ),
    ),
  );
