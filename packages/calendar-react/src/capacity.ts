import {
  decodeTimelineResult,
  type CalendarEvent,
  type EventPlacement,
  type Timeline,
} from "@omnisuite/calendar-core";
import { Temporal } from "temporal-polyfill";

export interface CapacityResource {
  readonly id: string;
  readonly title: string;
  /** The most events that may run at once, a whole number from 0. Omit it for no limit. */
  readonly capacity?: number;
}

export interface CapacityEvent {
  readonly id: string;
  readonly title: string;
  /** The event uses one slot of each of these resources. */
  readonly resourceIds: readonly string[];
  /** ISO instants with offsets. The end is exclusive. */
  readonly start: string;
  readonly end: string;
}

export interface CapacityPlacement<T> extends Pick<
  EventPlacement,
  "offset" | "span" | "startsBefore" | "endsAfter"
> {
  readonly event: T;
  readonly start: Temporal.Instant;
  readonly end: Temporal.Instant;
  readonly lane: number;
}

export interface CapacityLanes<T> {
  readonly placements: readonly CapacityPlacement<T>[];
  readonly laneCount: number;
}

export interface CapacityRow<R, T> {
  readonly resource: R;
  /** The most events running at once within the range, those over the limit included. */
  readonly peak: number;
  /** The events within the limit, in at most `capacity` lanes. */
  readonly within: CapacityLanes<T>;
  /** The events that started while the resource was already full. */
  readonly overflow: CapacityLanes<T>;
}

export interface CapacityLayoutInput<R, T> {
  readonly start: string;
  readonly end: string;
  readonly slotDuration: string;
  readonly timeZone: string;
  readonly resources: readonly R[];
  readonly events: readonly T[];
}

export interface CapacityLayout<R, T> extends Pick<Timeline, "slots" | "span" | "slotDuration"> {
  readonly rows: readonly CapacityRow<R, T>[];
  /** The decoded input, for working out moves. */
  readonly timeline: Timeline;
}

/** Lanes that events take in start order: the first free one, or none when all are in use. */
function lanesOf(limit: number) {
  const ends: Temporal.Instant[] = [];
  return (event: CalendarEvent): number | undefined => {
    const free = ends.findIndex((end) => Temporal.Instant.compare(end, event.start) <= 0);
    const lane = free === -1 ? ends.length : free;
    if (lane >= limit) return undefined;
    ends[lane] = event.end;
    return lane;
  };
}

function peakOf(placements: readonly CapacityPlacement<unknown>[]) {
  const changes = placements.flatMap(({ offset, span }) => [
    { at: offset, by: 1 },
    { at: offset + span, by: -1 },
  ]);
  // An event that ends as another starts frees its slot first.
  changes.sort((a, b) => a.at - b.at || a.by - b.by);
  let running = 0;
  let peak = 0;
  for (const { by } of changes) {
    running += by;
    peak = Math.max(peak, running);
  }
  return peak;
}

const stackOf = <T>(placements: readonly CapacityPlacement<T>[]): CapacityLanes<T> => ({
  placements,
  laneCount: placements.reduce((count, { lane }) => Math.max(count, lane + 1), 0),
});

/**
 * Splits each resource's events into those within its limit and those over it. Events claim
 * slots in start order, and in input order when they start together. An event that finds the
 * resource full is over the limit for its whole length and holds no slot, so it cannot push a
 * later event over. Events outside the range still count towards the split when supplied.
 *
 * Undefined when the input is invalid.
 */
export function capacityLayout<R extends CapacityResource, T extends CapacityEvent>(
  input: CapacityLayoutInput<R, T>,
): CapacityLayout<R, T> | undefined {
  const { resources, events } = input;
  if (
    resources.some(
      ({ capacity }) => capacity !== undefined && !(Number.isInteger(capacity) && capacity >= 0),
    )
  )
    return undefined;
  const decoded = decodeTimelineResult({
    range: { start: input.start, end: input.end },
    slotDuration: input.slotDuration,
    timeZone: input.timeZone,
    resources: resources.map(({ id, title }) => ({ id, title })),
    events: events.map(({ id, title, resourceIds, start, end }) => ({
      id,
      title,
      resourceIds,
      start,
      end,
    })),
  });
  if (decoded._tag === "Failure") return undefined;
  const { slots, span, slotDuration, rows, events: resolved } = decoded.success;

  const originals = new Map(events.map((event) => [event.id, event]));
  const byResource = new Map<string, CalendarEvent[]>();
  // The sort is stable, so events that start together keep their input order.
  for (const event of [...resolved].sort((a, b) => Temporal.Instant.compare(a.start, b.start)))
    for (const id of event.resourceIds) {
      const own = byResource.get(id);
      if (own) own.push(event);
      else byResource.set(id, [event]);
    }

  return {
    slots,
    span,
    slotDuration,
    timeline: decoded.success,
    // Without parents, the timeline keeps the resources in input order.
    rows: resources.map((resource, index) => {
      const shown = new Map(rows[index]!.placements.map((item) => [item.event.id, item]));
      const within: CapacityPlacement<T>[] = [];
      const overflow: CapacityPlacement<T>[] = [];
      const takeSlot = lanesOf(resource.capacity ?? Infinity);
      const takeOverflow = lanesOf(Infinity);
      for (const event of byResource.get(resource.id) ?? []) {
        const slot = takeSlot(event);
        const lane = slot ?? takeOverflow(event)!;
        const placement = shown.get(event.id);
        if (!placement) continue;
        (slot === undefined ? overflow : within).push({
          event: originals.get(event.id)!,
          start: event.start,
          end: event.end,
          lane,
          offset: placement.offset,
          span: placement.span,
          startsBefore: placement.startsBefore,
          endsAfter: placement.endsAfter,
        });
      }
      return {
        resource,
        peak: peakOf([...within, ...overflow]),
        within: stackOf(within),
        overflow: stackOf(overflow),
      };
    }),
  };
}
