import { Effect, Fiber } from "effect";
import { afterEach, describe, expect, it } from "vite-plus/test";
import {
  dragStart,
  followPointerGestures,
  keepFocus,
  type FocusKeeper,
  type PointerGestureControl,
} from "./pointer-gesture.js";

// A calendar of one scrolling area with two events: "a" moves and has a resize handle, "b" holds a
// button. The adapter records what the module reports.

type Report = readonly [string, ...unknown[]];

let cleanup: (() => void) | undefined;
afterEach(() => {
  cleanup?.();
  cleanup = undefined;
});

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const frames = (count: number) =>
  new Promise<void>((resolve) => {
    const next = (left: number) =>
      left === 0 ? resolve() : requestAnimationFrame(() => next(left - 1));
    next(count);
  });

function setUp(options: { focus?: boolean } = {}) {
  const root = document.body.appendChild(document.createElement("div"));
  root.innerHTML = `
    <div data-area style="height: 200px; width: 300px; overflow: auto">
      <div style="height: 1000px; position: relative">
        <div data-event="a" tabindex="0" style="position: absolute; top: 40px; left: 20px; width: 120px; height: 40px">
          <div data-handle style="position: absolute; bottom: 0; left: 0; right: 0; height: 8px"></div>
        </div>
        <div data-event="b" tabindex="0" style="position: absolute; top: 100px; left: 20px; width: 120px; height: 40px">
          <button type="button" style="width: 40px; height: 20px">open</button>
        </div>
      </div>
    </div>`;
  const area = root.querySelector<HTMLElement>("[data-area]")!;
  const reports: Report[] = [];
  let control!: PointerGestureControl;
  let keeper!: FocusKeeper;
  const find = (id: string) => root.querySelector<HTMLElement>(`[data-event="${id}"]`) ?? undefined;
  const fiber = Effect.runFork(
    Effect.scoped(
      Effect.gen(function* () {
        keeper = yield* keepFocus(root, (element) => (element as HTMLElement).dataset?.event, find);
        control = yield* followPointerGestures<string>(root, {
          pick: (target) => {
            const element = target.closest<HTMLElement>("[data-event]");
            if (!element) return undefined;
            const resize = target.closest("[data-handle]") !== null;
            return { element, resize, press: resize ? "resize" : "move" };
          },
          started: (press, from) => reports.push(["started", press, from.x, from.y]),
          moved: (press, at) => reports.push(["moved", press, at.x, at.y]),
          released: (press, canceled) => reports.push(["released", press, canceled]),
          scrollArea: () => {
            const box = area.getBoundingClientRect();
            return {
              element: area,
              top: box.top,
              right: box.right,
              bottom: box.bottom,
              left: box.left,
            };
          },
          ...(options.focus && { focus: { keeper, idOf: (press: string) => press && "a" } }),
        });
        yield* Effect.never;
      }),
    ),
  );
  cleanup = () => {
    Effect.runFork(Fiber.interrupt(fiber));
    root.remove();
  };
  const centre = (id: string, dy = 0) => {
    const box = find(id)!.getBoundingClientRect();
    return { x: box.left + box.width / 2, y: box.top + box.height / 2 + dy };
  };
  const fire = (
    type: string,
    target: EventTarget,
    point: { x: number; y: number },
    pointerType = "mouse",
  ) =>
    target.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        composed: true,
        pointerId: 1,
        pointerType,
        isPrimary: true,
        button: 0,
        buttons: type === "pointerup" ? 0 : 1,
        clientX: point.x,
        clientY: point.y,
      }),
    );
  const tags = () => reports.map(([tag]) => tag);
  return {
    root,
    area,
    reports,
    tags,
    control: () => control,
    keeper: () => keeper,
    find,
    centre,
    fire,
  };
}

describe("pointer gestures", () => {
  it("starts a mouse drag once it has moved far enough, and swallows the click after the drop", async () => {
    const { tags, reports, find, centre, fire } = setUp();
    const from = centre("a");
    fire("pointerdown", find("a")!, from);
    fire("pointermove", document, { x: from.x + dragStart.mouseDistance - 1, y: from.y });
    expect(tags()).toEqual([]);

    fire("pointermove", document, { x: from.x + 20, y: from.y });
    expect(reports).toEqual([
      ["started", "move", from.x, from.y],
      ["moved", "move", from.x + 20, from.y],
    ]);

    fire("pointerup", document, { x: from.x + 20, y: from.y });
    expect(tags().at(-1)).toBe("released");
    expect(reports.at(-1)).toEqual(["released", "move", false]);
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    find("a")!.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    await sleep(10);
    const later = new MouseEvent("click", { bubbles: true, cancelable: true });
    find("a")!.dispatchEvent(later);
    expect(later.defaultPrevented).toBe(false);
  });

  it("starts a touch drag only after a hold, and leaves a touch that moves first to the browser", async () => {
    const { tags, find, centre, fire } = setUp();
    const from = centre("a");
    fire("pointerdown", find("a")!, from, "touch");
    fire("pointermove", document, { x: from.x, y: from.y + dragStart.holdTolerance + 1 }, "touch");
    await sleep(dragStart.holdDelay + 50);
    expect(tags()).toEqual([]);
    fire("pointerup", document, from, "touch");

    fire("pointerdown", find("a")!, from, "touch");
    await sleep(dragStart.holdDelay + 50);
    expect(tags()).toEqual(["started"]);
    fire("pointermove", document, { x: from.x, y: from.y + 30 }, "touch");
    expect(tags()).toEqual(["started", "moved"]);
  });

  it("resizes from a handle at once, and cancels on Escape without a click to swallow", () => {
    const { reports, find, fire } = setUp();
    const handle = find("a")!.querySelector("[data-handle]")!;
    const box = handle.getBoundingClientRect();
    fire("pointerdown", handle, { x: box.left + 10, y: box.top + 2 });
    expect(reports[0]?.slice(0, 2)).toEqual(["started", "resize"]);

    const escape = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    document.body.dispatchEvent(escape);
    expect(escape.defaultPrevented).toBe(true);
    expect(reports.at(-1)).toEqual(["released", "resize", true]);
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    find("a")!.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(false);
  });

  it("leaves presses on controls inside an event, and presses while the editor is busy", () => {
    const { tags, find, centre, fire, control } = setUp();
    const button = find("b")!.querySelector("button")!;
    const box = button.getBoundingClientRect();
    fire("pointerdown", button, { x: box.left + 5, y: box.top + 5 });
    fire("pointermove", document, { x: box.left + 40, y: box.top + 5 });
    fire("pointerup", document, { x: box.left + 40, y: box.top + 5 });
    expect(tags()).toEqual([]);

    control().sync({ enabled: true, busy: true });
    const from = centre("a");
    fire("pointerdown", find("a")!, from);
    fire("pointermove", document, { x: from.x + 20, y: from.y });
    expect(tags()).toEqual([]);
  });

  it("lets a gesture go without a release when the editor ends it or refuses it", () => {
    const { tags, find, centre, fire, control } = setUp();
    const from = centre("a");
    fire("pointerdown", find("a")!, from);
    fire("pointermove", document, { x: from.x + 20, y: from.y });
    control().sync({ enabled: true, busy: true });
    control().sync({ enabled: true, busy: false });
    fire("pointermove", document, { x: from.x + 40, y: from.y });
    fire("pointerup", document, { x: from.x + 40, y: from.y });
    expect(tags()).toEqual(["started", "moved"]);

    fire("pointerdown", find("a")!, from);
    fire("pointermove", document, { x: from.x + 20, y: from.y });
    control().refuse();
    fire("pointerup", document, { x: from.x + 20, y: from.y });
    expect(tags()).toEqual(["started", "moved", "started", "moved"]);
  });

  it("scrolls the area while the pointer is near its edge, and measures again as it does", async () => {
    const { area, tags, find, centre, fire } = setUp();
    const from = centre("a");
    fire("pointerdown", find("a")!, from);
    const edge = area.getBoundingClientRect().bottom - 5;
    fire("pointermove", document, { x: from.x, y: edge });
    const moves = tags().length;
    await frames(10);
    expect(area.scrollTop).toBeGreaterThan(0);
    await expect.poll(() => tags().length).toBeGreaterThan(moves);

    fire("pointermove", document, { x: from.x, y: from.y });
    const still = area.scrollTop;
    await frames(5);
    expect(area.scrollTop).toBe(still);
    fire("pointerup", document, { x: from.x, y: from.y });
  });

  it("puts the focus back on the event's new rendering after the drop", async () => {
    const { root, find, centre, fire } = setUp({ focus: true });
    const from = centre("a");
    fire("pointerdown", find("a")!, from);
    fire("pointermove", document, { x: from.x + 20, y: from.y });
    expect(document.activeElement).toBe(find("a"));
    fire("pointerup", document, { x: from.x + 20, y: from.y });

    // The calendar draws the event again, as after the edit applies.
    const old = find("a")!;
    const fresh = old.cloneNode(true) as HTMLElement;
    old.replaceWith(fresh);
    await expect.poll(() => document.activeElement).toBe(fresh);
    expect(root.contains(fresh)).toBe(true);
  });
});
