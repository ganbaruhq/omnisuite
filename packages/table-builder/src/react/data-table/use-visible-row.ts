import * as React from "react";

/** Observe actual scrolling, so prefetching below the viewport never moves the URL. */
export function useVisibleRow(report: ((index: number) => void) | undefined) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const element = root.current;
    if (!element || !report) return;
    const body = element.querySelector("tbody");
    if (!body) return;
    // The table may sit inside both a horizontally scrolling wrapper and a page scroller.
    const clips: Element[] = [];
    for (let parent = body.parentElement; parent; parent = parent.parentElement) {
      const { overflowY } = getComputedStyle(parent);
      if (overflowY && overflowY !== "visible") {
        clips.push(parent);
      }
    }
    let previous = -1;
    const onScroll = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element || target instanceof Document) || !target.contains(body))
        return;
      let top = 0;
      for (const clip of clips) {
        top = Math.max(top, clip.getBoundingClientRect().top + clip.clientTop);
      }
      const rows = body.rows;
      // Variable-height rows, with no scan of the full loaded list on scroll.
      let low = 0;
      let high = rows.length;
      while (low < high) {
        const middle = Math.floor((low + high) / 2);
        if (rows[middle]!.getBoundingClientRect().bottom <= top) low = middle + 1;
        else high = middle;
      }
      if (low < rows.length && low !== previous) {
        previous = low;
        report(low);
      }
    };
    document.addEventListener("scroll", onScroll, true);
    return () => document.removeEventListener("scroll", onScroll, true);
  }, [report]);
  return root;
}
