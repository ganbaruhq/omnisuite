import {
  dateRangeKind,
  type DateRangeField,
  type DateRangeValue,
} from "./filters/kinds/date-range.ts";

/** A date range as instants. A preset has no upper bound, so it keeps rolling. */
export interface ResolvedDateRange {
  readonly from: Date;
  readonly to?: Date;
}

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

const wallClocks = new Map<string, Intl.DateTimeFormat>();

/** Reads an instant's wall clock in a time zone; `undefined` is the runtime's own zone. */
function wallClockIn(timeZone: string | undefined): Intl.DateTimeFormat {
  const key = timeZone ?? "";
  let format = wallClocks.get(key);
  if (format === undefined) {
    format = new Intl.DateTimeFormat("en-US", {
      ...(timeZone === undefined ? {} : { timeZone }),
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    wallClocks.set(key, format);
  }
  return format;
}

/** The wall clock at `ms`, written as if it were UTC (so `wall - ms` is the zone's offset). */
function wallAt(ms: number, timeZone: string | undefined): number {
  const parts: Record<string, number> = {};
  for (const { type, value } of wallClockIn(timeZone).formatToParts(ms))
    parts[type] = Number(value);
  const { year = 0, month = 1, day = 1, hour = 0, minute = 0, second = 0 } = parts;
  return Date.UTC(year, month - 1, day, hour, minute, second) + (ms % 1000);
}

/** The `YYYY-MM-DD` day an instant falls on in a time zone; the runtime's own by default. */
export const dayIn = (instant: Date, timeZone?: string): string =>
  new Date(wallAt(instant.getTime(), timeZone)).toISOString().slice(0, 10);

/** The day `count` days after `day`. */
export const addDays = (day: string, count: number): string =>
  new Date(Date.parse(`${day}T00:00:00Z`) + count * DAY_MS).toISOString().slice(0, 10);

/**
 * The first instant of `day` in a time zone. Where a DST change skips midnight, the day starts
 * when the clocks jump; where midnight happens twice, at the first one.
 */
function startOfDay(day: string, timeZone: string): number {
  const midnight = Date.parse(`${day}T00:00:00Z`);
  const first = midnight - (wallAt(midnight, timeZone) - midnight);
  const second = midnight - (wallAt(first, timeZone) - first);
  const candidates = [first, second].filter((ms) => dayIn(new Date(ms), timeZone) === day);
  return candidates.length === 0 ? Math.max(first, second) : Math.min(...candidates);
}

/**
 * A dateRange value as the instants an API takes. Call it when the request is built, with the
 * request's `now`, so a preset keeps rolling: it gives only `from = now − hours`. A custom range
 * runs from the start of `from` to the last millisecond of `to`, as days in `timeZone`. A value
 * the field can't use counts as its default; a field without a default must be set (check for
 * `undefined` before resolving it).
 */
export function resolveDateRange(
  value: DateRangeValue,
  field: DateRangeField,
  now: Date,
  timeZone: string,
): ResolvedDateRange {
  const range =
    dateRangeKind.sanitize(field, value) ??
    (field.default === undefined ? undefined : dateRangeKind.sanitize(field, field.default));
  if (range === undefined) {
    throw new Error(
      field.default === undefined
        ? `dateRange "${field.name}": the value is not a range and the field has no default`
        : `dateRange "${field.name}": default "${field.default}" is not a preset`,
    );
  }
  if ("preset" in range) {
    const { hours } = field.presets?.find(({ id }) => id === range.preset) ?? { hours: 0 };
    return { from: new Date(now.getTime() - hours * HOUR_MS) };
  }
  return {
    from: new Date(startOfDay(range.from, timeZone)),
    to: new Date(startOfDay(addDays(range.to, 1), timeZone) - 1),
  };
}
