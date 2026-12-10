import { useSyncExternalStore } from "react";
import { SCREEN_MIN_WIDTH, type Screen } from "../../core/breakpoints.ts";

const MD = `(min-width: ${SCREEN_MIN_WIDTH.md}px)`;
const LG = `(min-width: ${SCREEN_MIN_WIDTH.lg}px)`;

function subscribe(onChange: () => void) {
  const queries = [window.matchMedia(MD), window.matchMedia(LG)];
  for (const query of queries) query.addEventListener("change", onChange);
  return () => {
    for (const query of queries) query.removeEventListener("change", onChange);
  };
}

function screen(): Screen {
  if (window.matchMedia(LG).matches) return "lg";
  return window.matchMedia(MD).matches ? "md" : "sm";
}

/** The viewer's screen width class, kept current as the viewport resizes. `lg` on the server. */
export function useScreen(): Screen {
  return useSyncExternalStore(subscribe, screen, () => "lg");
}
