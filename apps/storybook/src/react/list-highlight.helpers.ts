// Browser-test helpers for the shared ListHighlight part: what the user sees of it (where it
// sits, whether it shows, whether it glides), not how it is wired. Every list surface that
// mounts a ListHighlight (menu, select, combobox, command, segmented control, calendar) can
// assert through these.
import { expect } from "vite-plus/test";
import { cdp } from "vite-plus/test/browser";

// Every ListHighlight carries this, whatever public slot its list gives it (a segmented
// control's indicator, a calendar's highlight).
const highlightSelector = "[data-list-highlight]";

/** The highlight that belongs to a list root (the root's own, not a nested submenu's). */
export function highlightOf(listRoot: Element) {
  const highlight = listRoot.querySelector<HTMLElement>(`:scope > ${highlightSelector}`);
  if (!highlight) throw new Error("This list has no ListHighlight");
  return highlight;
}

/** Shown, as opposed to faded out (it fades with opacity, so it is always in the layout). */
export const isShown = (highlight: Element) => highlight.hasAttribute("data-visible");

const box = (element: Element) => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return [left, top, width, height].map((value) => Math.round(value * 2) / 2);
};

/** The highlight shows and covers the item now, without waiting for a glide to finish. */
export function expectOn(highlight: Element, item: Element) {
  expect(isShown(highlight), "highlight is shown").toBe(true);
  expect(box(highlight)).toEqual(box(item));
}

/** The highlight shows and, once any glide settles, covers the item. */
export async function expectSettledOn(highlight: Element, item: Element) {
  await expect.poll(() => isShown(highlight), { timeout: 2000 }).toBe(true);
  await expect.poll(() => box(highlight), { timeout: 2000 }).toEqual(box(item));
}

/** The highlight has faded out (or is fading). */
export async function expectHidden(highlight: Element) {
  await expect.poll(() => isShown(highlight), { timeout: 2000 }).toBe(false);
}

/**
 * Records which properties start a transition on an element from now on, e.g. `translate`
 * when the highlight glides and only `opacity` when it snaps. Call `stop()` when done.
 */
export function recordTransitions(element: Element) {
  const properties: string[] = [];
  const record = (event: Event) => {
    if (event.target === element) properties.push((event as TransitionEvent).propertyName);
  };
  element.addEventListener("transitionrun", record);
  return { properties, stop: () => element.removeEventListener("transitionrun", record) };
}

/**
 * Records the properties that start a transition on any ListHighlight from now on, including
 * highlights that mount later (a popup opening). Call `stop()` when done.
 */
export function recordHighlightTransitions() {
  const properties: string[] = [];
  const record = (event: Event) => {
    if (event.target instanceof Element && event.target.matches(highlightSelector)) {
      properties.push((event as TransitionEvent).propertyName);
    }
  };
  document.addEventListener("transitionrun", record, true);
  return { properties, stop: () => document.removeEventListener("transitionrun", record, true) };
}

/** The vertical space from each element's bottom to the next one's top, to the half pixel. */
export const gapsBetween = (...elements: readonly Element[]) =>
  elements
    .slice(1)
    .map(
      (element, index) =>
        Math.round(
          (element.getBoundingClientRect().top - elements[index]!.getBoundingClientRect().bottom) *
            2,
        ) / 2,
    );

/** Moving properties, as opposed to the opacity fade. */
export const movingProperties = (properties: readonly string[]) =>
  properties.filter((property) => property !== "opacity");

/** Waits two frames, so that anything started in the next frame has started. */
export const nextFrames = () =>
  new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
  );

/** Emulates `prefers-reduced-motion: reduce` for the page; pass `false` to reset it. */
export async function emulateReducedMotion(reduce = true) {
  await cdp().send("Emulation.setEmulatedMedia", {
    features: reduce ? [{ name: "prefers-reduced-motion", value: "reduce" }] : [],
  });
  expect(matchMedia("(prefers-reduced-motion: reduce)").matches).toBe(reduce);
}

/** Waits until a popup's enter animation has finished and its items take the pointer. */
export async function settled(popup: Element) {
  await expect.poll(() => getComputedStyle(popup).pointerEvents).toBe("auto");
  await Promise.allSettled(popup.getAnimations().map((animation) => animation.finished));
}
