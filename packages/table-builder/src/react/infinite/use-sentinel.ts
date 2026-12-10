import * as React from "react";

/**
 * Calls `onVisible` when the returned ref's element comes near the viewport, while `active`.
 * Turning `active` back on checks again, so a short list keeps loading until it fills the screen.
 */
export function useSentinel(
  active: boolean,
  onVisible: () => void,
): React.RefCallback<HTMLElement> {
  const [element, setElement] = React.useState<HTMLElement | null>(null);
  const callback = React.useRef(onVisible);
  callback.current = onVisible;

  React.useEffect(() => {
    if (!active || element === null || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) callback.current();
      },
      { rootMargin: "0px 0px 240px 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [active, element]);

  return setElement;
}
