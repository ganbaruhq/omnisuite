import { Mount, UiSchema } from "@effect/ui";
import { timeGridPointerShift } from "@omnisuite/calendar-core";
import { Effect, Queue, Schema, Stream } from "effect";
import { followPointerGestures, keepFocus, type Point } from "./pointer-gesture.js";

export const TimeGridFact = UiSchema.TaggedEnum({
  Started: {
    eventId: Schema.String,
    edge: Schema.Literals(["move", "start", "end"]),
    startsBefore: Schema.Boolean,
    endsAfter: Schema.Boolean,
  },
  Shifted: { days: Schema.Number, minutes: Schema.Number },
  /** The pointer left the day columns sideways: released there, the event stays where it was. */
  Outside: {},
  Ended: { canceled: Schema.Boolean },
  Key: {
    eventId: Schema.String,
    key: Schema.String,
    alt: Schema.Boolean,
    shift: Schema.Boolean,
    startsBefore: Schema.Boolean,
    endsAfter: Schema.Boolean,
  },
});
export type TimeGridFact = typeof TimeGridFact.Type;

/** The height of a minute in the time grid, in CSS pixels. */
export const minuteHeight = 0.9;

const eventSelector = "[data-time-grid-event], [data-time-grid-all-day]";
const idOf = (element: Element) =>
  element instanceof HTMLElement
    ? (element.dataset.timeGridEvent ?? element.dataset.timeGridAllDay)
    : undefined;

interface TimeGridPress {
  readonly eventId: string;
  readonly edge: "move" | "start" | "end";
  readonly allDay: boolean;
  readonly startDay: number;
  readonly startMinute: number;
  readonly startsBefore: boolean;
  readonly endsAfter: boolean;
}

/**
 * Edits the time grid's events by pointer and by keyboard. `active` is the event the editor has a
 * gesture on, or null.
 */
export const TimeGridPointer = Mount.makeStream(
  "TimeGridPointer",
  { args: { enabled: Schema.Boolean, active: Schema.NullOr(Schema.String) } },
  (node: HTMLElement, args, changes) =>
    Stream.callback<TimeGridFact>((queue) =>
      Effect.gen(function* () {
        let enabled = args.enabled;
        const offer = (fact: TimeGridFact) => Queue.offerUnsafe(queue, fact);
        const days = () => Array.from(node.querySelectorAll<HTMLElement>("[data-time-grid-day]"));
        const position = ({ x, y }: Point, allDay: boolean) => {
          const columns = days();
          const first = columns[0]?.getBoundingClientRect();
          if (!first) return undefined;
          const fraction = (x - first.left) / first.width;
          const day = allDay
            ? Math.max(0, Math.min(columns.length, fraction))
            : Math.max(0, Math.min(columns.length - 1, Math.floor(fraction)));
          return { day, minute: (y - first.top) / minuteHeight };
        };
        const focus = yield* keepFocus(node, idOf, (id) =>
          Array.from(node.querySelectorAll<HTMLElement>(eventSelector)).find(
            (item) => idOf(item) === id && item.style.visibility !== "hidden",
          ),
        );
        // Where the day columns show inside the viewport, clear of the sticky hour axis; for
        // timed events also below the sticky headings. An all-day event moves across days only,
        // so it may be anywhere on the board vertically.
        const dropArea = (allDay: boolean) => {
          const viewport = node.querySelector<HTMLElement>("[data-time-grid-viewport]");
          const columns = days();
          const first = columns[0]?.getBoundingClientRect();
          const last = columns.at(-1)?.getBoundingClientRect();
          if (!viewport || !first || !last) return undefined;
          const box = viewport.getBoundingClientRect();
          let left = Math.max(box.left, Math.min(first.left, last.left));
          let right = Math.min(box.right, Math.max(first.right, last.right));
          const hours = node.querySelector("[data-time-grid-hours]")?.getBoundingClientRect();
          if (hours) {
            if (hours.left + hours.right < box.left + box.right) left = Math.max(left, hours.right);
            else right = Math.min(right, hours.left);
          }
          if (allDay) return { left, right, top: box.top, bottom: box.bottom };
          const sticky = node.querySelector("[data-time-grid-sticky]")?.getBoundingClientRect();
          return {
            left,
            right,
            top: Math.max(box.top, sticky?.bottom ?? box.top, first.top),
            bottom: Math.min(box.bottom, first.bottom),
          };
        };
        // Above or below the day columns the pointer counts as at their visible edge, so that
        // the preview holds there while the hours scroll; beside them it has no position.
        const clamped = ({ x, y }: Point, allDay: boolean): Point | undefined => {
          const area = dropArea(allDay);
          if (!area || x < area.left || x >= area.right) return undefined;
          return { x, y: Math.max(area.top, Math.min(area.bottom - 1, y)) };
        };
        // Whether the gesture's last report was `Outside`, so that it is said once.
        let outside = false;
        const shift = (press: TimeGridPress, at: Point) => {
          const point = clamped(at, press.allDay);
          const to = point && position(point, press.allDay);
          if (!to) {
            if (!outside) offer(TimeGridFact.Outside());
            outside = true;
            return;
          }
          outside = false;
          offer(
            TimeGridFact.Shifted(
              timeGridPointerShift({
                startDay: press.startDay,
                startMinute: press.startMinute,
                ...to,
                allDay: press.allDay,
              }),
            ),
          );
        };
        const pointer = yield* followPointerGestures<TimeGridPress>(node, {
          pick: (target, point) => {
            const element = target.closest<HTMLElement>(eventSelector);
            if (!element || !node.contains(element)) return undefined;
            const handle = target.closest<HTMLElement>("[data-time-grid-resize-handle]");
            const edge = handle?.dataset.edge === "start" ? "start" : handle ? "end" : "move";
            if (edge === "move" && !element.hasAttribute("data-movable")) return undefined;
            const allDay = element.hasAttribute("data-time-grid-all-day");
            const at = position(point, allDay);
            if (!at) return undefined;
            return {
              element,
              resize: edge !== "move",
              press: {
                eventId: idOf(element)!,
                edge,
                allDay,
                startDay: at.day,
                startMinute: at.minute,
                startsBefore: element.hasAttribute("data-starts-before"),
                endsAfter: element.hasAttribute("data-ends-after"),
              },
            };
          },
          started: (press) => {
            outside = false;
            offer(
              TimeGridFact.Started({
                eventId: press.eventId,
                edge: press.edge,
                startsBefore: press.startsBefore,
                endsAfter: press.endsAfter,
              }),
            );
          },
          moved: shift,
          released: (press, canceled, at) => {
            if (!canceled) shift(press, at);
            offer(TimeGridFact.Ended({ canceled }));
          },
          // The hours scroll under the sticky day headings and all-day row; an all-day event
          // moves across days only.
          scrollArea: (press) => {
            if (press.allDay) return undefined;
            const element = node.querySelector<HTMLElement>("[data-time-grid-viewport]");
            if (!element) return undefined;
            const box = element.getBoundingClientRect();
            const sticky = node.querySelector("[data-time-grid-sticky]")?.getBoundingClientRect();
            return {
              element,
              top: sticky?.bottom ?? box.top,
              right: box.right,
              bottom: box.bottom,
              left: box.left,
            };
          },
          focus: { keeper: focus, idOf: (press) => press.eventId },
        });
        const sync = (active: string | null) => pointer.sync({ enabled, busy: active !== null });
        sync(args.active);

        // The keyboard: Enter or Space picks an event up and puts it down, arrows move it while
        // it is picked up, and Alt or Shift with an arrow moves or resizes it at once.
        let keyboardId: string | undefined;
        let keyboardPicked = false;
        const key = (event: KeyboardEvent) => {
          if (!enabled || event.isComposing || event.ctrlKey || event.metaKey) return;
          const item = event.target instanceof HTMLElement ? event.target : undefined;
          if (
            !item?.matches(
              "[data-editable][data-time-grid-event], [data-editable][data-time-grid-all-day]",
            )
          )
            return;
          if (
            !["Enter", " ", "Escape", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(
              event.key,
            )
          )
            return;
          if (!keyboardPicked && !event.altKey && !event.shiftKey && event.key.startsWith("Arrow"))
            return;
          if (event.key === "Enter" || event.key === " ") keyboardPicked = !keyboardPicked;
          if (event.altKey || event.shiftKey) keyboardPicked = true;
          if (event.key === "Escape") keyboardPicked = false;
          event.preventDefault();
          keyboardId = idOf(item)!;
          offer(
            TimeGridFact.Key({
              eventId: keyboardId,
              key: event.key,
              alt: event.altKey,
              shift: event.shiftKey,
              startsBefore: item.hasAttribute("data-starts-before"),
              endsAfter: item.hasAttribute("data-ends-after"),
            }),
          );
          if (event.key === "Enter" || event.key === " ") focus.hold(keyboardId);
        };
        const cancelKeyboard = () => {
          if (!keyboardPicked || !keyboardId) return;
          keyboardPicked = false;
          focus.release();
          offer(
            TimeGridFact.Key({
              eventId: keyboardId,
              key: "Escape",
              alt: false,
              shift: false,
              startsBefore: false,
              endsAfter: false,
            }),
          );
        };
        const focusOut = (event: FocusEvent) => {
          if (!event.relatedTarget || !(event.target instanceof HTMLElement)) return;
          if (event.target.matches(eventSelector)) cancelKeyboard();
        };
        const view = node.ownerDocument.defaultView!;
        yield* Effect.acquireRelease(
          Effect.sync(() => {
            node.addEventListener("focusout", focusOut);
            node.ownerDocument.addEventListener("keydown", key);
            view.addEventListener("blur", cancelKeyboard);
          }),
          () =>
            Effect.sync(() => {
              node.removeEventListener("focusout", focusOut);
              node.ownerDocument.removeEventListener("keydown", key);
              view.removeEventListener("blur", cancelKeyboard);
            }),
        );
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            enabled = next.enabled;
            sync(next.active);
          }),
        ).pipe(Effect.forkScoped);
      }),
    ),
);
