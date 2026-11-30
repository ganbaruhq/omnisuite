import {
  isWindowRetry,
  observeWindow,
  timelineWindowOf,
  type decodeTimelineResult,
  type TimelineWindow,
  type WindowCoverageByKey,
  type WindowObserver,
  type WindowState,
  windowStateOf,
} from "@omnisuite/calendar-core";
import { Effect, Stream } from "effect";

/** What the application supplies to load events a window at a time. */
export interface WindowLoadingOptions<TError = unknown> {
  /**
   * What the application knows about each window, by `window.key`. A window it leaves out is
   * unknown. Keep the loaded events in the timeline's `events`: they stay shown while another
   * window is pending or has failed.
   */
  readonly coverage?: WindowCoverageByKey<TError> | undefined;
  /**
   * Called once for each window the timeline shows, and again after `retry` when it failed. The
   * calendar neither fetches nor caches: start or reuse a query here and return a function that
   * stops observing it. That function runs when the window changes or the timeline goes away.
   *
   * An observer rather than an event: the observation is scoped to what the timeline shows,
   * and its end, which the timeline decides, is not a message the application could answer.
   */
  readonly onLoadWindow?: WindowObserver | undefined;
  /**
   * The pieces to load the range in, each as its own window, for a range that grows as the
   * viewer scrolls: a piece already loaded is not asked for again when another is added. Each
   * is `[start, end)` as instants or date-times with a zone. Without it the range is one window.
   */
  readonly windows?: ReadonlyArray<{ readonly start: string; readonly end: string }> | undefined;
}

/** The window a valid timeline with loading turned on needs now. */
export const windowOf = (
  result: ReturnType<typeof decodeTimelineResult>,
  loading: WindowLoadingOptions | undefined,
): TimelineWindow | undefined =>
  loading && result._tag === "Success" ? timelineWindowOf(result.success) : undefined;

/** Every window a valid timeline with loading turned on needs now: its pieces, or its range. */
export const windowsOf = (
  result: ReturnType<typeof decodeTimelineResult>,
  loading: WindowLoadingOptions | undefined,
): readonly TimelineWindow[] => {
  if (!loading || result._tag !== "Success") return [];
  const pieces = loading.windows ?? [];
  return pieces.length > 0
    ? pieces.map((range) => timelineWindowOf(result.success, range))
    : [timelineWindowOf(result.success)];
};

const rank = { failed: 0, pending: 1, unknown: 2, loaded: 3, "loaded-empty": 4 } as const;

/**
 * What is known about several windows as one: failed if any failed, else pending if any is,
 * else unknown if any is, and empty only when all of them are.
 */
export const windowsStateOf = (
  coverage: WindowCoverageByKey,
  windows: readonly TimelineWindow[],
): WindowState =>
  windows
    .map((window) => windowStateOf(coverage, window))
    .reduce<WindowState>(
      (worst, state) => (rank[state.status] < rank[worst.status] ? state : worst),
      {
        status: "loaded-empty",
      },
    );

/**
 * Reports that `attempt` of `window` is signalled, then observes the window until the stream is
 * interrupted. The observation is a retry only if this attempt has not been signalled before.
 * An error the observer throws is a defect, so it fails the component as it was thrown.
 */
export const loadWindow = <Msg>(options: {
  readonly window: TimelineWindow;
  readonly attempt: number;
  readonly signalled: Readonly<Record<string, number>>;
  readonly onLoadWindow: WindowObserver;
  readonly signal: (key: string, attempt: number) => Msg;
}): Stream.Stream<Msg> => {
  const { window, attempt, onLoadWindow } = options;
  const retry = isWindowRetry(options.signalled, window.key, attempt);
  return Stream.concat(
    Stream.make(options.signal(window.key, attempt)),
    Stream.unwrap(
      observeWindow(onLoadWindow, window, { retry }).pipe(
        Effect.catchTag("WindowObserverError", (error) => Effect.die(error.cause)),
        Effect.as(Stream.never),
      ),
    ),
  );
};
