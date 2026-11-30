import { Mount } from "@effect/ui";
import { Effect, Stream } from "effect";

// Scrollbars that cover only the part of the timeline that scrolls. A native scrollbar runs the
// whole width and height of the scroll container, under the resource column and the time axis,
// though neither moves along it. These sit over the lanes alone: across from the end of the
// resource column, and down from under the axis.

const leastThumb = 24;
const inset = 2;
const lingers = 900;

/**
 * Lays out and drives the scrollbars of the timeline's viewport. Put it on an element beside the
 * viewport, inside a positioned ancestor they share, holding one element for each bar wanted:
 * `data-timeline-scrollbar="inline"` or `"block"`, each with its thumb as its only child. The
 * mount places the bars over the lanes, sizes and moves the thumbs, and scrolls the viewport when
 * a thumb is dragged or a track is pressed. A bar with nothing to scroll is hidden. While the
 * viewport scrolls or a thumb is dragged, the element carries `data-active`.
 *
 * The viewport keeps its own scrolling, by wheel, touch and keyboard; hide its native scrollbars
 * with `scrollbar-width: none`.
 */
export const TimelineScrollbars = Mount.makeStream("TimelineScrollbars", {}, (node: HTMLElement) =>
  Stream.callback<never>(() =>
    Effect.gen(function* () {
      const view = node.ownerDocument.defaultView;
      const viewport = node.parentElement?.querySelector<HTMLElement>("[data-timeline-viewport]");
      if (!view || !viewport) return;
      const bars = [...node.querySelectorAll<HTMLElement>("[data-timeline-scrollbar]")].flatMap(
        (track) => {
          const thumb = track.firstElementChild;
          return thumb instanceof view.HTMLElement
            ? [{ track, thumb, inline: track.dataset["timelineScrollbar"] !== "block" }]
            : [];
        },
      );
      type Bar = (typeof bars)[number];
      const rtl = () => view.getComputedStyle(viewport).direction === "rtl";

      // How far the viewport can scroll along a bar, how long the bar is, and its thumb.
      const measured = (bar: Bar) => {
        const size = bar.inline ? viewport.clientWidth : viewport.clientHeight;
        const total = bar.inline ? viewport.scrollWidth : viewport.scrollHeight;
        const length = bar.inline ? bar.track.clientWidth : bar.track.clientHeight;
        // The bar stands for the lanes alone: what the viewport shows less what stays put.
        const fixed = Math.max(0, size - length);
        const thumb = Math.min(
          length,
          Math.max(leastThumb, (length * (size - fixed)) / Math.max(1, total - fixed)),
        );
        return { range: Math.max(0, total - size), travel: Math.max(0, length - thumb), thumb };
      };
      const positionOf = (bar: Bar) =>
        bar.inline ? Math.abs(viewport.scrollLeft) : viewport.scrollTop;
      const scrollTo = (bar: Bar, position: number) => {
        if (bar.inline) viewport.scrollLeft = rtl() ? -position : position;
        else viewport.scrollTop = position;
      };

      const draw = () => {
        const frame = viewport.getBoundingClientRect();
        const parent = (node.offsetParent ?? node.parentElement)?.getBoundingClientRect();
        if (!parent) return;
        // The edges of what scrolls: the viewport inside its border, less the resource column
        // and the axis, which the lanes' own axis ends at.
        const left = frame.left + viewport.clientLeft;
        const top = frame.top + viewport.clientTop;
        const axis = viewport.querySelector("[data-timeline-axis]");
        const column = axis?.previousElementSibling?.getBoundingClientRect().width ?? 0;
        const header = axis?.getBoundingClientRect().height ?? 0;
        for (const bar of bars) {
          const { style } = bar.track;
          if (bar.inline) {
            style.left = `${left - parent.left + (rtl() ? 0 : column) + inset}px`;
            style.width = `${Math.max(0, viewport.clientWidth - column - 2 * inset)}px`;
            style.top = `${top - parent.top + viewport.clientHeight - bar.track.offsetHeight - inset}px`;
          } else {
            const x = rtl() ? inset : viewport.clientWidth - bar.track.offsetWidth - inset;
            style.left = `${left - parent.left + x}px`;
            style.top = `${top - parent.top + header + inset}px`;
            style.height = `${Math.max(0, viewport.clientHeight - header - 2 * inset)}px`;
          }
          const { range, travel, thumb } = measured(bar);
          style.visibility = range > 1 ? "visible" : "hidden";
          const at = range > 0 ? (positionOf(bar) / range) * travel : 0;
          if (bar.inline) {
            bar.thumb.style.width = `${thumb}px`;
            bar.thumb.style.transform = `translateX(${rtl() ? -at : at}px)`;
            if (rtl()) bar.thumb.style.marginInlineStart = "0";
          } else {
            bar.thumb.style.height = `${thumb}px`;
            bar.thumb.style.transform = `translateY(${at}px)`;
          }
        }
      };

      let frame: number | undefined;
      const schedule = () => {
        frame ??= view.requestAnimationFrame(() => {
          frame = undefined;
          draw();
        });
      };
      let idle: number | undefined;
      let dragging = false;
      const wake = () => {
        node.dataset["active"] = "";
        if (idle !== undefined) view.clearTimeout(idle);
        idle = view.setTimeout(() => {
          idle = undefined;
          if (!dragging) delete node.dataset["active"];
        }, lingers);
      };
      const scrolled = () => {
        wake();
        schedule();
      };

      const controller = new view.AbortController();
      const { signal } = controller;
      for (const bar of bars) {
        const along = (event: PointerEvent) => (bar.inline ? event.clientX : event.clientY);
        bar.thumb.addEventListener(
          "pointerdown",
          (down) => {
            if (down.button !== 0) return;
            down.preventDefault();
            down.stopPropagation();
            const from = along(down);
            const start = positionOf(bar);
            const sign = bar.inline && rtl() ? -1 : 1;
            dragging = true;
            wake();
            bar.thumb.setPointerCapture(down.pointerId);
            bar.thumb.dataset["dragging"] = "";
            const move = (event: PointerEvent) => {
              const { range, travel } = measured(bar);
              if (travel <= 0) return;
              const by = ((along(event) - from) * sign * range) / travel;
              scrollTo(bar, Math.min(range, Math.max(0, start + by)));
            };
            const stop = () => {
              dragging = false;
              delete bar.thumb.dataset["dragging"];
              bar.thumb.removeEventListener("pointermove", move);
              bar.thumb.removeEventListener("pointerup", stop);
              bar.thumb.removeEventListener("pointercancel", stop);
              wake();
            };
            bar.thumb.addEventListener("pointermove", move);
            bar.thumb.addEventListener("pointerup", stop);
            bar.thumb.addEventListener("pointercancel", stop);
          },
          { signal },
        );
        // A press on the track moves a screenful towards it.
        bar.track.addEventListener(
          "pointerdown",
          (down) => {
            if (down.button !== 0 || down.target !== bar.track) return;
            down.preventDefault();
            const thumb = bar.thumb.getBoundingClientRect();
            const before = bar.inline
              ? rtl()
                ? down.clientX > thumb.right
                : down.clientX < thumb.left
              : down.clientY < thumb.top;
            const page = (bar.inline ? bar.track.clientWidth : bar.track.clientHeight) * 0.9;
            const { range } = measured(bar);
            scrollTo(bar, Math.min(range, Math.max(0, positionOf(bar) + (before ? -page : page))));
          },
          { signal },
        );
      }

      const resized = new view.ResizeObserver(schedule);
      // A render changes how much there is to scroll without resizing the viewport.
      const rendered = new view.MutationObserver(schedule);
      yield* Effect.acquireRelease(
        Effect.sync(() => {
          viewport.addEventListener("scroll", scrolled, { passive: true, signal });
          resized.observe(viewport);
          if (viewport.firstElementChild) resized.observe(viewport.firstElementChild);
          rendered.observe(viewport, { childList: true, subtree: true });
          draw();
        }),
        () =>
          Effect.sync(() => {
            controller.abort();
            resized.disconnect();
            rendered.disconnect();
            if (frame !== undefined) view.cancelAnimationFrame(frame);
            if (idle !== undefined) view.clearTimeout(idle);
          }),
      );
    }),
  ),
);
