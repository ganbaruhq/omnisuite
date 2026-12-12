import type { Message } from "../../message.ts";
import type { FilterKind } from "../kind.ts";
import type { FilterFieldBase } from "../types.ts";

/** A rolling window that ends now: the last `hours` hours. */
export interface DatePreset {
  readonly id: string;
  readonly label: Message;
  readonly hours: number;
}

/**
 * A span of days: a preset, or a custom range picked on a calendar. Without a `default` the field
 * starts empty and can be cleared; without presets it is a calendar only, and its range may lie
 * in the future unless `max` says otherwise.
 */
export interface DateRangeField extends FilterFieldBase<"dateRange"> {
  readonly operator?: "between";
  /** Rolling windows that end now. None leaves only the calendar. */
  readonly presets?: readonly DatePreset[];
  /** The preset id the field starts at and resets to. Without one, the field may be unset. */
  readonly default?: string;
  /** `"today"` keeps later days out of the picker. A range from a link is not limited by it. */
  readonly max?: "today";
}

/**
 * A preset id, or `YYYY-MM-DD` days in the viewer's time zone, both inclusive, `from <= to`.
 * It never holds instants: `resolveDateRange` makes them when a request is built.
 */
export type DateRangeValue<PresetId extends string = string> =
  | { readonly preset: PresetId }
  | { readonly from: string; readonly to: string };

type PresetIdOf<F> = F extends { readonly presets: readonly (infer P)[] }
  ? P extends { readonly id: infer Id extends string }
    ? Id
    : string
  : string;

declare module "../types.ts" {
  interface FilterKindMap {
    dateRange: DateRangeField;
  }
  interface FilterValueMap<F> {
    dateRange: DateRangeValue<PresetIdOf<F>>;
  }
}

const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Whether `day` is a real calendar day written `YYYY-MM-DD` (so not `2026-02-31`). */
export function isIsoDay(day: unknown): day is string {
  if (typeof day !== "string") return false;
  const match = ISO_DAY.exec(day);
  if (match === null) return false;
  const [, year, month, date] = match.map(Number) as [number, number, number, number];
  const utc = new Date(Date.UTC(year, month - 1, date));
  return (
    utc.getUTCFullYear() === year && utc.getUTCMonth() === month - 1 && utc.getUTCDate() === date
  );
}

const isRecord = (raw: unknown): raw is Readonly<Record<string, unknown>> =>
  typeof raw === "object" && raw !== null && !Array.isArray(raw);

/** A known preset id (bare, as the URL holds it, or as `{preset}`), or a valid day range. */
function sanitizeDateRange(field: DateRangeField, raw: unknown): DateRangeValue | undefined {
  const preset = isRecord(raw) ? raw["preset"] : raw;
  if (typeof preset === "string") {
    return (field.presets ?? []).some(({ id }) => id === preset) ? { preset } : undefined;
  }
  if (!isRecord(raw)) return undefined;
  const { from, to } = raw;
  return isIsoDay(from) && isIsoDay(to) && from <= to ? { from, to } : undefined;
}

/** A day as a UTC midnight, so formatting it in UTC shows that very day. */
const utcDay = (day: string) => new Date(`${day}T00:00:00Z`);

export const dateRangeKind: FilterKind<DateRangeField, DateRangeValue> = {
  operators: ["between"],
  sanitize: sanitizeDateRange,
  encode: (_field, value) =>
    "preset" in value ? value.preset : { from: value.from, to: value.to },
  label: (field, value, { locale, message }) => {
    if ("preset" in value) {
      const preset = field.presets?.find(({ id }) => id === value.preset);
      return preset === undefined ? value.preset : message(preset.label);
    }
    return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).formatRange(
      utcDay(value.from),
      utcDay(value.to),
    );
  },
};
