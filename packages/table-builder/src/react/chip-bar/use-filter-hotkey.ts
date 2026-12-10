import * as React from "react";

const isTyping = (target: EventTarget | null) =>
  target instanceof Element &&
  target.closest("input, textarea, select, [contenteditable]:not([contenteditable=false])") !==
    null;

/** Calls `onPress` for F, unless the viewer is typing or holds a modifier. */
export function useFilterHotkey(onPress: () => void, enabled: boolean): void {
  const handler = React.useRef(onPress);
  React.useEffect(() => {
    handler.current = onPress;
  });
  React.useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "f" && event.key !== "F") return;
      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
      if (event.defaultPrevented || isTyping(event.target)) return;
      event.preventDefault();
      handler.current();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled]);
}
