import { Badge, BadgeDot } from "@omnisuite/ui/components/badge";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import {
  capacityLayout,
  type CapacityEvent,
  type CapacityLanes,
  type CapacityLayout,
  type CapacityPlacement,
  type CapacityResource,
} from "./capacity.ts";
import {
  lanesAround,
  movingOf,
  useCapacityDrag,
  type CapacityDrop,
  type CapacityMove,
  type CapacityMoveStatus,
} from "./use-capacity-drag.ts";

export type CapacityEventVariant = "tinted" | "outline";

export interface CapacityEventDetails {
  /** The event's own times in the display zone, even where the range cuts it short. */
  readonly time: string;
  /** Whether the event started while its resource was already at its limit. */
  readonly overLimit: boolean;
}

export interface CapacityMoveMessage {
  /** `moving` while the event is held, with nothing else set when it is over no resource. */
  readonly status: CapacityMoveStatus;
  readonly title?: string;
  readonly resource?: string;
  readonly time?: string;
  readonly overLimit?: boolean;
}

export interface CapacityTimelineProps<
  R extends CapacityResource = CapacityResource,
  T extends CapacityEvent = CapacityEvent,
> {
  /** The accessible name of the board, such as "Zoom accounts today". */
  readonly label: string;
  /** The visible window, `[start, end)`, as ISO instants with offsets. */
  readonly start: string;
  readonly end: string;
  readonly timeZone: string;
  /** The length of one column as an ISO 8601 duration. Defaults to an hour. */
  readonly slotDuration?: string;
  /** The least width of one column in pixels; the board scrolls sideways when they don't fit. */
  readonly slotWidth?: number;
  readonly locale?: string;
  readonly resources: readonly R[];
  /** Events that start together claim slots in this order. */
  readonly events: readonly T[];
  /** The heading of the resource column. */
  readonly resourceHeader?: ReactNode;
  /** The text under a resource's name. `capacity` is undefined for a resource with no limit. */
  readonly capacityLabel?: (peak: number, capacity: number | undefined) => string;
  /** The label of the row that holds a resource's events over the limit. */
  readonly overflowLabel?: (count: number) => string;
  /** `tinted` fills events with their colour; `outline` is white with a border. */
  readonly eventVariant?: CapacityEventVariant;
  /**
   * Lets events be dragged to another time or resource, and moved with the keyboard. The board
   * changes only when the parent passes the event back with its new values.
   */
  readonly onEventMove?: (move: CapacityMove<T>) => void;
  /** The step moves snap to, as an ISO 8601 duration in one unit. Defaults to 15 minutes. */
  readonly snap?: string;
  /** Tells screen reader users how to move an event. */
  readonly moveHint?: string;
  /** What a screen reader hears during and after a move. */
  readonly moveMessage?: (message: CapacityMoveMessage) => string;
  /** Replaces the text of an event's badge; keep it inline, on one line, and not interactive. */
  readonly renderEvent?: (event: T, details: CapacityEventDetails) => ReactNode;
  readonly empty?: ReactNode;
  readonly invalid?: ReactNode;
  /** Classes for the scroll area, such as a maximum height. */
  readonly className?: string;
}

// Events are 28px (`h-7`) with the same 4px between them as above and below the stack. A row of
// one lane is 36px, the `h-9` of the resource column's first line.
const eventHeight = 28;
const rowPadding = 4;
const laneHeight = eventHeight + rowPadding;
const sidebar = "sticky start-0 z-10 w-32 shrink-0 border-e border-border px-3 sm:w-52";
// Opaque, so events scroll out of sight under the resource column.
const overflowSurface =
  "bg-[color-mix(in_oklab,var(--color-destructive)_10%,var(--color-background))]";
// One tile repeated, so every line is the same: a gradient rounds each of its lines on its own.
const hatchTile = `url("data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='20' height='20'><path d='M-2 2l4-4M0 20l20-20M18 22l4-4' stroke='#000'/></svg>",
)}")`;
const overflowHatch = { maskImage: hatchTile, maskSize: "20px 20px" };

const describeMove = ({ status, title, resource, time, overLimit }: CapacityMoveMessage) => {
  if (status === "cancelled") return "Move cancelled.";
  if (title === undefined) return "Not over a resource.";
  const where = `${title}: ${resource}, ${time}${overLimit ? ", over limit" : ""}.`;
  return status === "moved" ? `Moved ${where}` : where;
};

const share = (of: number, span: number) => `${(of / span) * 100}%`;

function Axis({
  slots,
  span,
  slotDuration,
  locale,
}: Pick<CapacityLayout<never, never>, "slots" | "span" | "slotDuration"> & { locale: string }) {
  const days: { date: string; label: string; span: number }[] = [];
  for (const slot of slots) {
    const date = slot.start.toPlainDate().toString();
    const day = days.at(-1);
    if (day?.date === date) day.span += slot.span;
    else
      days.push({
        date,
        label: slot.start.toLocaleString(locale, {
          weekday: "short",
          day: "2-digit",
          month: "2-digit",
        }),
        span: slot.span,
      });
  }
  const showTimes = slotDuration.with({ years: 0, months: 0, weeks: 0, days: 0 }).sign !== 0;
  return (
    <div className="min-w-0 flex-1 text-muted-foreground">
      <div className="flex">
        {days.map((day) => (
          <div
            key={day.date}
            className="min-w-0 shrink-0 overflow-x-clip border-e border-border py-1.5 last:border-e-0"
            style={{ width: share(day.span, span) }}
          >
            <time
              dateTime={day.date}
              className="sticky start-32 inline-block px-2 font-medium whitespace-nowrap text-foreground sm:start-52"
            >
              {day.label}
            </time>
          </div>
        ))}
      </div>
      {showTimes && (
        <div className="flex border-t border-border/50">
          {slots.map((slot) => (
            <div
              key={slot.start.toString()}
              className="min-w-0 shrink-0 overflow-hidden border-e border-border/50 px-2 py-1.5 whitespace-nowrap tabular-nums last:border-e-0"
              style={{ width: share(slot.span, span) }}
            >
              {slot.start.toLocaleString(locale, {
                hour: "2-digit",
                minute: "2-digit",
                hourCycle: "h23",
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const boxOf = ({ offset, span: width }: { offset: number; span: number }, span: number) => ({
  insetInlineStart: `calc(${share(offset, span)} + 2px)`,
  // A gap between events that follow each other.
  width: `calc(${share(width, span)} - 4px)`,
});

interface EventStyle<T> {
  readonly timeOf: Intl.DateTimeFormat;
  readonly eventVariant: CapacityEventVariant;
  readonly renderEvent: ((event: T, details: CapacityEventDetails) => ReactNode) | undefined;
}

type ButtonProps = ComponentProps<"button">;

function EventBadge<T extends CapacityEvent>({
  placement: { event, startsBefore, endsAfter },
  time,
  overLimit,
  eventVariant,
  renderEvent,
  button,
  className = "",
}: Omit<EventStyle<T>, "timeOf"> & {
  placement: CapacityPlacement<T>;
  time: string;
  overLimit: boolean;
  /** Set for an event that can be moved. */
  button?: ButtonProps | undefined;
  className?: string;
}) {
  // White over the hatching of the overflow row, whatever the variant.
  const outline = overLimit || eventVariant === "outline";
  return (
    <Badge
      variant={outline ? "modern" : "color"}
      color={overLimit ? "error" : "brand"}
      size="sm"
      {...(button && { render: <button type="button" data-capacity-event="" {...button} /> })}
      className={[
        "h-7 w-full min-w-0 px-2 text-start",
        outline ? "" : "ring-0",
        // Square where the range cuts the event short.
        startsBefore ? "rounded-s-none" : "",
        endsAfter ? "rounded-e-none" : "",
        button ? "cursor-grab select-none [-webkit-touch-callout:none]" : "",
        className,
      ].join(" ")}
    >
      <BadgeDot />
      <span className="min-w-0 truncate">
        {renderEvent ? (
          renderEvent(event, { time, overLimit })
        ) : (
          <>
            {event.title}{" "}
            <span className={`font-normal tabular-nums ${outline ? "text-muted-foreground" : ""}`}>
              {time}
            </span>
          </>
        )}
      </span>
    </Badge>
  );
}

function Lanes<T extends CapacityEvent>({
  lanes,
  span,
  labelledBy,
  overLimit = false,
  heldId,
  preview,
  resourceId,
  follow = false,
  buttonOf,
  timeOf,
  ...style
}: EventStyle<T> & {
  lanes: CapacityLanes<T>;
  span: number;
  labelledBy: string;
  overLimit?: boolean;
  /** The event being moved from these lanes. */
  heldId: string | undefined;
  /** Where the held event would land in these lanes. */
  preview: CapacityPlacement<T> | undefined;
  resourceId: string;
  /** Whether to keep the preview in view. */
  follow?: boolean;
  buttonOf: ((event: T) => ButtonProps) | undefined;
}) {
  return (
    <div
      className="relative min-w-0 flex-1 bg-[linear-gradient(to_right,transparent_calc(100%-1px),color-mix(in_oklab,var(--color-border)_50%,transparent)_0)]"
      style={{
        minHeight: Math.max(1, lanes.laneCount) * laneHeight + rowPadding,
        backgroundSize: `${share(1, span)} 100%`,
      }}
    >
      {(lanes.placements.length > 0 || preview) && (
        <ul aria-labelledby={labelledBy}>
          {lanes.placements.map((placement) => {
            const { event, start, end, lane, startsBefore, endsAfter } = placement;
            const time = timeOf.formatRange(start.epochMilliseconds, end.epochMilliseconds);
            return (
              <li
                key={event.id}
                data-event-id={event.id}
                data-over-limit={overLimit ? "" : undefined}
                data-starts-before={startsBefore ? "" : undefined}
                data-ends-after={endsAfter ? "" : undefined}
                title={`${event.title}, ${time}`}
                // A held event keeps its place, greyed out, under the preview of its drop.
                className={`absolute ${heldId === event.id ? "pointer-events-none opacity-50 grayscale" : ""}`}
                style={{ top: lane * laneHeight + rowPadding, ...boxOf(placement, span) }}
              >
                <EventBadge
                  {...style}
                  placement={placement}
                  time={time}
                  overLimit={overLimit}
                  button={buttonOf?.(event)}
                />
              </li>
            );
          })}
          {preview && (
            <DropPreview
              {...style}
              placement={preview}
              span={span}
              overLimit={overLimit}
              resourceId={resourceId}
              follow={follow}
              timeOf={timeOf}
            />
          )}
        </ul>
      )}
    </div>
  );
}

/** Where the held event would land: in its lane, at its snapped time. */
function DropPreview<T extends CapacityEvent>({
  placement,
  span,
  overLimit,
  resourceId,
  follow,
  timeOf,
  ...style
}: EventStyle<T> & {
  placement: CapacityPlacement<T>;
  span: number;
  overLimit: boolean;
  resourceId: string;
  follow: boolean;
}) {
  const ref = useRef<HTMLLIElement>(null);
  const { offset, lane, start, end } = placement;
  // The keyboard has no pointer near the edge to scroll the board.
  useEffect(() => {
    if (follow) ref.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [follow, offset, lane, resourceId]);
  return (
    <li
      ref={ref}
      aria-hidden="true"
      data-capacity-preview=""
      data-over-limit={overLimit ? "" : undefined}
      className="pointer-events-none absolute z-[5] scroll-ms-32 scroll-mt-20 scroll-mb-4 sm:scroll-ms-52"
      style={{ top: lane * laneHeight + rowPadding, ...boxOf(placement, span) }}
    >
      <EventBadge
        {...style}
        placement={placement}
        time={timeOf.formatRange(start.epochMilliseconds, end.epochMilliseconds)}
        overLimit={overLimit}
        className="shadow-lg"
      />
    </li>
  );
}

/**
 * A timeline of resources that can each run a limited number of events at once, such as meeting
 * accounts or shared rooms. Events that start while their resource is full show in a hatched red
 * row of their own under it. The parent loads the events that overlap the window. The board is
 * read-only unless `onEventMove` is set.
 */
export function CapacityTimeline<R extends CapacityResource, T extends CapacityEvent>({
  label,
  start,
  end,
  timeZone,
  slotDuration = "PT1H",
  slotWidth = 64,
  locale = "en-GB",
  resources,
  events,
  resourceHeader = "Resource",
  capacityLabel = (peak, capacity) =>
    capacity === undefined ? `Peak ${peak}, no limit` : `Peak ${peak} of ${capacity}`,
  overflowLabel = (count) => `${count} over limit`,
  eventVariant = "tinted",
  onEventMove,
  snap = "PT15M",
  moveHint = "Press Enter to pick up, arrow keys to move, Enter to drop, Escape to cancel.",
  moveMessage = describeMove,
  renderEvent,
  empty = "No resources to show.",
  invalid = "Could not display these events.",
  className = "",
}: CapacityTimelineProps<R, T>) {
  const id = useId();
  const [board, setBoard] = useState<HTMLDivElement | null>(null);
  const input = useMemo(
    () => ({ start, end, slotDuration, timeZone, resources, events }),
    [start, end, slotDuration, timeZone, resources, events],
  );
  const layout = useMemo(() => capacityLayout(input), [input]);
  const movable = onEventMove !== undefined;
  const editing = useMemo(() => (movable ? movingOf(snap) : undefined), [movable, snap]);
  const { gesture, drop, outcome, keyDown, blur } = useCapacityDrag({
    board,
    input,
    layout,
    editing,
    onMove: onEventMove,
  });
  if (!layout || (movable && !editing)) return <div role="alert">{invalid}</div>;
  if (!layout.rows.length) return <>{empty}</>;

  const { slots, span, rows } = layout;
  const timeOf = new Intl.DateTimeFormat(locale, {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const style = { timeOf, eventVariant, renderEvent };
  const hintId = `${id}-hint`;
  const buttonsOf = editing
    ? (resourceId: string) =>
        (event: T): ButtonProps => ({
          "aria-describedby": hintId,
          "aria-keyshortcuts": "Enter Space",
          onKeyDown: (key) => keyDown(key, event.id, resourceId),
          onBlur: blur,
        })
    : undefined;
  const messageOf = (status: CapacityMoveStatus, of: CapacityDrop<T> | undefined) =>
    moveMessage({
      status,
      ...(of && {
        title: of.move.event.title,
        resource: resources.find((resource) => resource.id === of.move.targetResourceId)!.title,
        time: timeOf.formatRange(
          of.placement.start.epochMilliseconds,
          of.placement.end.epochMilliseconds,
        ),
        overLimit: of.move.overLimit,
      }),
    });
  // A pointer drag is announced once it ends: on every move it would never stop talking.
  const message = gesture
    ? gesture.input === "keyboard" && messageOf("moving", drop)
    : outcome && messageOf(outcome.status, outcome.drop);
  return (
    <div
      ref={setBoard}
      role="region"
      aria-label={label}
      // A scroll area must be reachable by keyboard.
      tabIndex={0}
      data-capacity-timeline=""
      className={`relative isolate w-full min-w-0 overflow-auto rounded-lg border border-border bg-background text-xs text-foreground focus-visible:outline-2 focus-visible:outline-ring ${gesture?.input === "pointer" ? "cursor-grabbing select-none [&_button]:cursor-grabbing" : ""} ${className}`}
    >
      {editing && (
        <>
          <span id={hintId} hidden>
            {moveHint}
          </span>
          <span role="status" className="sr-only">
            {message}
          </span>
        </>
      )}
      <div className="w-max min-w-full">
        <div
          data-capacity-header=""
          className="sticky top-0 z-20 flex border-b border-border bg-elevated"
        >
          <div
            data-capacity-column=""
            className={`${sidebar} flex items-end bg-elevated py-1.5 font-medium text-muted-foreground`}
          >
            {resourceHeader}
          </div>
          <div data-capacity-axis="" className="flex flex-1" style={{ minWidth: span * slotWidth }}>
            <Axis slots={slots} span={span} slotDuration={layout.slotDuration} locale={locale} />
          </div>
        </div>
        {rows.map((row, index) => {
          const { resource } = row;
          // The row the event is held over is laid out as after the drop.
          const after = drop?.move.targetResourceId === resource.id ? drop.row : row;
          const lanesOf = (part: "within" | "overflow") =>
            gesture && after !== row
              ? lanesAround(
                  after[part],
                  row[part],
                  gesture.eventId,
                  gesture.sourceResourceId === resource.id,
                  events,
                )
              : { ...row[part], preview: undefined };
          const within = lanesOf("within");
          const overflow = lanesOf("overflow");
          const nameId = `${id}-${index}`;
          const overflowId = `${nameId}-overflow`;
          // The red row stays while the event picked up from it is still drawn there.
          const over = after.overflow.placements.length || overflow.placements.length;
          const heldId = gesture?.sourceResourceId === resource.id ? gesture.eventId : undefined;
          const buttonOf = buttonsOf?.(resource.id);
          return (
            <div
              key={resource.id}
              role="group"
              aria-labelledby={nameId}
              data-resource-id={resource.id}
              className="relative border-b border-border last:border-b-0"
            >
              <div className="flex">
                <div className={`${sidebar} bg-background`}>
                  <div className="flex h-9 flex-col justify-center">
                    <div id={nameId} className="truncate font-medium" title={resource.title}>
                      {resource.title}
                    </div>
                    <div className="text-muted-foreground tabular-nums">
                      {capacityLabel(after.peak, resource.capacity)}
                    </div>
                  </div>
                </div>
                <Lanes
                  lanes={within}
                  span={span}
                  labelledBy={nameId}
                  heldId={heldId}
                  preview={within.preview}
                  resourceId={resource.id}
                  follow={gesture?.input === "keyboard"}
                  buttonOf={buttonOf}
                  {...style}
                />
              </div>
              {over > 0 && (
                <div data-capacity-overflow="" className={`relative flex ${overflowSurface}`}>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-destructive/12"
                    style={overflowHatch}
                  />
                  <div className={`${sidebar} ${overflowSurface}`}>
                    <div className="flex h-9 items-center">
                      <span id={overflowId} className="font-medium text-red-700 dark:text-red-400">
                        {overflowLabel(over)}
                      </span>
                    </div>
                  </div>
                  <Lanes
                    lanes={overflow}
                    span={span}
                    labelledBy={`${nameId} ${overflowId}`}
                    overLimit
                    heldId={heldId}
                    preview={overflow.preview}
                    resourceId={resource.id}
                    follow={gesture?.input === "keyboard"}
                    buttonOf={buttonOf}
                    {...style}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
