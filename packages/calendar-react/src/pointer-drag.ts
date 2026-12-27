// The React package's counterpart of PointerGesture in `@omnisuite/calendar-effect`
// (`src/pointer-gesture.ts`), for moves only: the same start rule, edge scrolling and ways to
// cancel, so a drag feels the same in every calendar.

/** The start rule's numbers, in CSS pixels and milliseconds. */
const dragStart = { mouseDistance: 6, holdDelay: 300, holdTolerance: 8 } as const;
/** How near an edge the pointer starts scrolling, and by how much each frame. */
const autoScroll = { margin: 32, step: 10 } as const;

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Area {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

/** What one board tells the gesture about its own layout. */
export interface DragLocator {
  /** The movable event a press landed on, if any. */
  readonly pick: (target: Element) => HTMLElement | undefined;
  readonly started: (element: HTMLElement, from: Point) => void;
  /** The pointer moved, or what is under it did, as when the board scrolled. */
  readonly moved: (at: Point) => void;
  readonly released: (canceled: boolean) => void;
  /** The part of the board that events show in, past what sticks to its edges. */
  readonly area: () => Area;
}

/** Follows drags of the events in `board`; returns how to stop. */
export function followDrags(board: HTMLElement, locator: DragLocator): () => void {
  const document = board.ownerDocument;
  const view = document.defaultView!;
  let drag:
    | {
        readonly pointerId: number;
        readonly element: HTMLElement;
        readonly from: Point;
        readonly mouse: boolean;
        at: Point;
        started: boolean;
      }
    | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let frame = 0;

  const stop = () => {
    clearTimeout(timer);
    view.cancelAnimationFrame(frame);
    drag = undefined;
  };

  const scrollBy = (scroller: Element | null, x: number, y: number) => {
    if (!scroller || (!x && !y)) return false;
    const { scrollLeft, scrollTop } = scroller;
    scroller.scrollLeft += x;
    scroller.scrollTop += y;
    return scroller.scrollLeft !== scrollLeft || scroller.scrollTop !== scrollTop;
  };
  const towards = (at: number, low: number, high: number) => {
    if (at < low + autoScroll.margin) return -autoScroll.step;
    return at > high - autoScroll.margin ? autoScroll.step : 0;
  };
  // The board scrolls while the pointer nears its edge, and the page once the board cannot.
  const tick = () => {
    if (!drag?.started) return;
    const { x, y } = drag.at;
    const { left, right, top, bottom } = locator.area();
    if (!scrollBy(board, towards(x, left, right), towards(y, top, bottom)))
      scrollBy(
        document.scrollingElement,
        towards(x, 0, view.innerWidth),
        towards(y, 0, view.innerHeight),
      );
    frame = view.requestAnimationFrame(tick);
  };

  const start = () => {
    clearTimeout(timer);
    if (!drag) return;
    drag.started = true;
    drag.element.focus({ preventScroll: true });
    locator.started(drag.element, drag.from);
    frame = view.requestAnimationFrame(tick);
  };

  // The browser clicks what is under the pointer after a drop: that click is the drop's.
  const swallowClick = () => {
    const swallow = (event: MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();
    };
    view.addEventListener("click", swallow, { capture: true, once: true });
    setTimeout(() => view.removeEventListener("click", swallow, { capture: true }), 0);
  };

  const end = (canceled: boolean) => {
    const started = drag?.started;
    stop();
    if (!started) return;
    if (!canceled) swallowClick();
    locator.released(canceled);
  };

  const down = (event: PointerEvent) => {
    if (drag || event.defaultPrevented || !event.isPrimary || event.button !== 0) return;
    const element = event.target instanceof Element ? locator.pick(event.target) : undefined;
    if (!element) return;
    const from = { x: event.clientX, y: event.clientY };
    drag = {
      pointerId: event.pointerId,
      element,
      from,
      at: from,
      mouse: event.pointerType === "mouse",
      started: false,
    };
    timer = setTimeout(start, dragStart.holdDelay);
  };
  const move = (event: PointerEvent) => {
    if (drag?.pointerId !== event.pointerId) return;
    drag.at = { x: event.clientX, y: event.clientY };
    if (!drag.started) {
      const { from, at, mouse } = drag;
      const moved = Math.hypot(at.x - from.x, at.y - from.y);
      if (moved <= (mouse ? dragStart.mouseDistance : dragStart.holdTolerance)) return;
      // A finger that moves first is scrolling.
      if (!mouse) return stop();
      start();
    }
    event.preventDefault();
    locator.moved(drag.at);
  };
  const up = (event: PointerEvent) => {
    if (drag?.pointerId !== event.pointerId) return;
    if (drag.started) locator.moved({ x: event.clientX, y: event.clientY });
    end(false);
  };
  const cancel = (event: PointerEvent) => {
    if (drag?.pointerId === event.pointerId) end(true);
  };
  const key = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || !drag?.started) return;
    event.preventDefault();
    event.stopPropagation();
    end(true);
  };
  // A held finger must not scroll the page under the drag.
  const touchMove = (event: TouchEvent) => {
    if (drag?.started && event.cancelable) event.preventDefault();
  };
  const blur = () => end(true);
  const scroll = () => {
    if (drag?.started) locator.moved(drag.at);
  };

  const listeners = new AbortController();
  const { signal } = listeners;
  const captured = { capture: true, passive: false, signal };
  board.addEventListener("pointerdown", down, { signal });
  document.addEventListener("pointermove", move, captured);
  document.addEventListener("pointerup", up, captured);
  document.addEventListener("pointercancel", cancel, captured);
  document.addEventListener("keydown", key, captured);
  document.addEventListener("touchmove", touchMove, captured);
  document.addEventListener("scroll", scroll, captured);
  view.addEventListener("blur", blur, { signal });
  return () => {
    stop();
    listeners.abort();
  };
}
