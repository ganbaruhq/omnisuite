import { Effect, type Scope } from "effect";

// Pointer gestures on a calendar's events: one lifecycle for the Gantt, the time grid and the
// day grid. A press on a resize handle resizes at once. A press on a movable event moves it once
// the start rule says so: a mouse cannot scroll by dragging, so moving it far enough starts the
// drag, as does holding it; a finger or pen must be held still, and moving first leaves the
// press to the browser, to scroll. From the start until the release the pointer is followed on
// the document, the area under it scrolls when it nears an edge, and Escape, a cancel by the
// browser or the window losing focus ends the gesture without applying it.
//
// The module measures nothing in calendar terms. Each calendar gives a `PointerGestureAdapter`:
// what a press picks up, and what to report as the gesture starts, moves and ends.

/** The start rule's numbers, in CSS pixels and milliseconds. */
export const dragStart = {
  /** How far a mouse moves before its drag starts. */
  mouseDistance: 6,
  /** How long a press is held still before its drag starts. */
  holdDelay: 300,
  /** How far a held finger or pen may wander before the press is left to the browser. */
  holdTolerance: 8,
} as const;

/** How near an edge the pointer starts scrolling, and by how much each frame. */
const autoScroll = { margin: 32, step: 10 } as const;

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** The part of a scroller its content shows through, past what sticks to its edges. */
export interface ScrollArea {
  readonly element: HTMLElement;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

/** What a press picked up: the event's element and what the calendar needs of it. */
export interface PickedPress<Press> {
  readonly element: HTMLElement;
  /** A resize starts at once; a move by the start rule. */
  readonly resize: boolean;
  readonly press: Press;
}

export interface PointerGestureAdapter<Press> {
  /**
   * What a primary-button press on `target` at `point` picks up, or undefined to leave the press
   * alone. Presses on links, buttons and fields inside an event are left alone before this.
   */
  readonly pick: (target: Element, point: Point) => PickedPress<Press> | undefined;
  /** The gesture started; `from` is where the pointer went down. */
  readonly started: (press: Press, from: Point) => void;
  /** The pointer moved, or what is under it did, as when the area scrolled. */
  readonly moved: (press: Press, at: Point) => void;
  /** The gesture ended where the pointer last was; `canceled` when it must not apply. */
  readonly released: (press: Press, canceled: boolean, at: Point) => void;
  /** The area that scrolls while the pointer nears its edge; the page scrolls past it. */
  readonly scrollArea?: ((press: Press) => ScrollArea | undefined) | undefined;
  /** Keeps the keyboard focus on the event from the start, and on its new rendering after. */
  readonly focus?: { readonly keeper: FocusKeeper; readonly idOf: (press: Press) => string };
}

/** What the calendar's editor says back, as its state changes. */
export interface PointerGestureControl {
  /**
   * `enabled`: whether presses are picked up at all. `busy`: whether the editor has a gesture.
   * A press while it is busy is left alone. Once the editor has taken a started gesture, its
   * going back to idle means the editor ended it: the gesture is let go without a release.
   */
  readonly sync: (state: { readonly enabled: boolean; readonly busy: boolean }) => void;
  /** The editor did not take the gesture: let it go without a release. */
  readonly refuse: () => void;
}

const interactive = "a[href], button, input, select, textarea, [contenteditable]";

/** Follows pointer gestures on `node` until the scope closes. */
export const followPointerGestures = <Press>(
  node: HTMLElement,
  adapter: PointerGestureAdapter<Press>,
): Effect.Effect<PointerGestureControl, never, Scope.Scope> =>
  Effect.acquireRelease(
    Effect.sync(() => install(node, adapter)),
    (installed) => Effect.sync(installed.dispose),
  ).pipe(Effect.map((installed) => installed.control));

function install<Press>(node: HTMLElement, adapter: PointerGestureAdapter<Press>) {
  const document = node.ownerDocument;
  const view = document.defaultView!;
  let enabled = true;
  let busy = false;
  let following:
    | {
        readonly pointerId: number;
        readonly picked: PickedPress<Press>;
        readonly from: Point;
        readonly mouse: boolean;
        at: Point;
        started: boolean;
        /** Whether the editor has taken the gesture, so its going idle ends it. */
        taken: boolean;
      }
    | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let frame = 0;

  const stop = () => {
    clearTimeout(timer);
    timer = undefined;
    view.cancelAnimationFrame(frame);
    frame = 0;
    following = undefined;
  };

  // Scrolls the area under a pointer near its edge, or the page past it, each frame.
  const scrollBy = (element: HTMLElement | undefined, x: number, y: number) => {
    const scroller = element ?? document.scrollingElement;
    if (!scroller) return false;
    const before = { left: scroller.scrollLeft, top: scroller.scrollTop };
    scroller.scrollLeft += x;
    scroller.scrollTop += y;
    return scroller.scrollLeft !== before.left || scroller.scrollTop !== before.top;
  };
  const towards = (at: number, low: number, high: number) =>
    at < low + autoScroll.margin
      ? -autoScroll.step
      : at > high - autoScroll.margin
        ? autoScroll.step
        : 0;
  const tick = () => {
    frame = 0;
    if (!following?.started) return;
    const { at, picked } = following;
    const area = adapter.scrollArea?.(picked.press);
    let scrolled = false;
    if (area) {
      const x = towards(at.x, area.left, area.right);
      const y = towards(at.y, area.top, area.bottom);
      if (x || y) scrolled = scrollBy(area.element, x, y);
    }
    if (!scrolled) {
      const x = towards(at.x, 0, view.innerWidth);
      const y = towards(at.y, 0, view.innerHeight);
      if (x || y) scrollBy(undefined, x, y);
    }
    frame = view.requestAnimationFrame(tick);
  };

  const start = () => {
    clearTimeout(timer);
    timer = undefined;
    if (!following || !enabled || busy) return stop();
    following.started = true;
    const { picked, from } = following;
    if (adapter.focus) {
      picked.element.focus({ preventScroll: true });
      adapter.focus.keeper.hold(adapter.focus.idOf(picked.press));
    }
    adapter.started(picked.press, from);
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
    if (!following) return;
    const { started, picked, at } = following;
    stop();
    if (!started) return;
    if (adapter.focus) adapter.focus.keeper.hold(adapter.focus.idOf(picked.press));
    if (!canceled) swallowClick();
    adapter.released(picked.press, canceled, at);
  };

  const down = (event: PointerEvent) => {
    if (!enabled || busy || following) return;
    if (event.defaultPrevented || !event.isPrimary || event.button !== 0) return;
    const target = event.target instanceof Element ? event.target : undefined;
    if (!target || !node.contains(target)) return;
    const point = { x: event.clientX, y: event.clientY };
    const picked = adapter.pick(target, point);
    if (!picked) return;
    const control = target.closest(interactive);
    if (control && control !== picked.element && picked.element.contains(control)) return;
    following = {
      pointerId: event.pointerId,
      picked,
      from: point,
      at: point,
      mouse: event.pointerType === "mouse",
      started: false,
      taken: false,
    };
    if (picked.resize) {
      // No text selection, and no native drag, while the edge is followed.
      event.preventDefault();
      start();
    } else timer = setTimeout(start, dragStart.holdDelay);
  };

  const move = (event: PointerEvent) => {
    if (following?.pointerId !== event.pointerId) return;
    following.at = { x: event.clientX, y: event.clientY };
    if (!following.started) {
      const { from, at, mouse } = following;
      const moved = Math.hypot(at.x - from.x, at.y - from.y);
      if (moved <= (mouse ? dragStart.mouseDistance : dragStart.holdTolerance)) return;
      if (!mouse) return stop();
      start();
      if (!following?.started) return;
    }
    event.preventDefault();
    adapter.moved(following.picked.press, following.at);
  };

  const up = (event: PointerEvent) => {
    if (following?.pointerId !== event.pointerId) return;
    following.at = { x: event.clientX, y: event.clientY };
    end(false);
  };
  const cancel = (event: PointerEvent) => {
    if (following?.pointerId === event.pointerId) end(true);
  };
  const key = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || !following?.started) return;
    event.preventDefault();
    event.stopPropagation();
    end(true);
  };
  // A held finger must not scroll the page under the gesture.
  const touchMove = (event: TouchEvent) => {
    if (following?.started && event.cancelable) event.preventDefault();
  };
  const blur = () => end(true);
  // Scrolling moves what is under a still pointer.
  const scroll = () => {
    if (following?.started) adapter.moved(following.picked.press, following.at);
  };

  node.addEventListener("pointerdown", down);
  document.addEventListener("pointermove", move, { capture: true, passive: false });
  document.addEventListener("pointerup", up, true);
  document.addEventListener("pointercancel", cancel, true);
  document.addEventListener("keydown", key, true);
  document.addEventListener("touchmove", touchMove, { capture: true, passive: false });
  document.addEventListener("scroll", scroll, true);
  view.addEventListener("blur", blur);

  const control: PointerGestureControl = {
    sync: (state) => {
      enabled = state.enabled;
      busy = state.busy;
      if (!following) return;
      if (!enabled) return stop();
      if (busy) following.taken = true;
      else if (following.taken) stop();
    },
    refuse: () => {
      if (following?.started) stop();
    },
  };
  return {
    control,
    dispose: () => {
      stop();
      node.removeEventListener("pointerdown", down);
      document.removeEventListener("pointermove", move, true);
      document.removeEventListener("pointerup", up, true);
      document.removeEventListener("pointercancel", cancel, true);
      document.removeEventListener("keydown", key, true);
      document.removeEventListener("touchmove", touchMove, true);
      document.removeEventListener("scroll", scroll, true);
      view.removeEventListener("blur", blur);
    },
  };
}

/**
 * Keeps the keyboard focus on one event while the calendar draws it again, as after an edit:
 * for a short while after `hold`, a new rendering of the event takes the focus back, unless the
 * focus has gone to something else.
 */
export interface FocusKeeper {
  readonly hold: (id: string) => void;
  readonly release: () => void;
}

/**
 * A focus keeper on `node`. `idOf` reads an element's event id, or undefined for any other
 * element; `find` is the event's current rendering, or undefined while there is none.
 */
export const keepFocus = (
  node: HTMLElement,
  idOf: (element: Element) => string | undefined,
  find: (id: string) => HTMLElement | undefined,
): Effect.Effect<FocusKeeper, never, Scope.Scope> =>
  Effect.acquireRelease(
    Effect.sync(() => {
      const document = node.ownerDocument;
      const view = document.defaultView!;
      let held: string | undefined;
      let until = 0;
      const restore = () => {
        if (!held || view.performance.now() > until) return;
        const focused = document.activeElement;
        if (focused && focused !== document.body && idOf(focused) !== held) return;
        find(held)?.focus({ preventScroll: true });
      };
      const observer = new MutationObserver(restore);
      observer.observe(node, { childList: true, subtree: true });
      const keeper: FocusKeeper = {
        hold: (id) => {
          held = id;
          until = view.performance.now() + 500;
          view.requestAnimationFrame(restore);
        },
        release: () => {
          held = undefined;
          until = 0;
        },
      };
      return { keeper, dispose: () => observer.disconnect() };
    }),
    ({ dispose }) => Effect.sync(dispose),
  ).pipe(Effect.map(({ keeper }) => keeper));
