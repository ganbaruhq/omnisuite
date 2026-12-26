import * as React from "react";
import { browserStorage, readPreference, writePreference, type Preference } from "./storage.ts";

const subscribeNothing = () => () => {};

/**
 * The id a table's preferences are saved under: `tableId`, or the route's pathname. `null` when
 * storage is off, on the server and while hydrating.
 */
export function usePreferenceId(
  tableId: string | undefined,
  columnsStorage: false | undefined,
): string | null {
  return React.useSyncExternalStore(
    subscribeNothing,
    () => (columnsStorage === false ? null : (tableId ?? window.location.pathname)),
    () => null,
  );
}

/** One saved preference. Saving `undefined` removes it, which brings back the fallback. */
export function usePreference<T extends Preference>(
  key: string | null,
  fallback: T,
  valid: (value: unknown) => value is T,
) {
  const saved = React.useMemo(
    () => (key ? readPreference(browserStorage(), key, valid) : undefined),
    [key, valid],
  );
  const [choice, setChoice] = React.useState<{ key: string | null; value: T | undefined }>();
  // Ahead of `choice` while a render is pending, so that a save can build on the one before it.
  const last = React.useRef<{ key: string | null; value: T | undefined }>(undefined);
  function save(value?: T) {
    last.current = { key, value };
    setChoice({ key, value });
    if (key) writePreference(browserStorage(), key, value);
  }
  /** The newest value, for event handlers. */
  const latest = () => (last.current?.key === key ? last.current.value : saved) ?? fallback;
  return [(choice?.key === key ? choice.value : saved) ?? fallback, save, latest] as const;
}
