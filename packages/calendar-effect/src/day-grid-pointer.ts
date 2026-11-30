import { Mount, UiSchema } from "@effect/ui";
import { dayGridDateAt, dayGridDaysBetween } from "@omnisuite/calendar-core";
import { Effect, Queue, Schema, Stream } from "effect";
import { followPointerGestures } from "./pointer-gesture.js";

export const DayGridPointerFact = UiSchema.TaggedEnum({
  Started: {
    eventId: Schema.String,
    date: Schema.String,
    edge: Schema.optional(Schema.Literals(["start", "end"])),
  },
  Moved: { days: Schema.NullOr(Schema.Number) },
  Ended: { days: Schema.NullOr(Schema.Number), canceled: Schema.Boolean },
});

export const DayGridPointer = Mount.makeStream(
  "DayGridPointer",
  {
    args: {
      enabled: Schema.Boolean,
      active: Schema.Boolean,
      focusAfter: Schema.NullOr(Schema.String),
    },
  },
  (node: HTMLElement, args, changes) =>
    Stream.callback<typeof DayGridPointerFact.Type>((queue) =>
      Effect.gen(function* () {
        let wanted = args.focusAfter;
        let lastFocusAfter = args.focusAfter;
        const offer = (fact: typeof DayGridPointerFact.Type) => Queue.offerUnsafe(queue, fact);
        // Above or below the days the pointer counts as on the first or last week; beside them it
        // is on no day.
        const dateAt = (x: number, y: number) => {
          const cells = [...node.querySelectorAll<HTMLElement>("[data-date][role=gridcell]")].map(
            (cell) => {
              const box = cell.getBoundingClientRect();
              return {
                date: cell.dataset.date!,
                left: box.left,
                right: box.right,
                top: box.top,
                bottom: box.bottom,
              };
            },
          );
          if (cells.length === 0) return undefined;
          const top = Math.min(...cells.map((cell) => cell.top));
          const bottom = Math.max(...cells.map((cell) => cell.bottom));
          return dayGridDateAt({ x, y: Math.max(top, Math.min(bottom - 1, y)) }, cells);
        };
        const daysFrom = (from: string, x: number, y: number) => {
          const date = dateAt(x, y);
          return date ? dayGridDaysBetween(from, date) : null;
        };
        // What the last move said, so that a move within the same day says nothing again.
        let lastDays: number | null = 0;
        // The page scrolls while dragging: the day grid has no scroller of its own.
        const control = yield* followPointerGestures<{
          eventId: string;
          date: string;
          edge?: "start" | "end";
        }>(node, {
          pick: (target, point) => {
            const element = target.closest<HTMLElement>("[data-day-grid-event][data-editable]");
            if (!element) return undefined;
            const handle = target.closest<HTMLElement>("[data-day-grid-resize-handle]");
            const edge = handle?.dataset.edge;
            const resize = edge === "start" || edge === "end" ? edge : undefined;
            if (!resize && element.dataset.movable !== "true") return undefined;
            const date = dateAt(point.x, point.y);
            if (!date) return undefined;
            // The pointer takes over from where the model last put the focus.
            wanted = null;
            return {
              element,
              resize: resize !== undefined,
              press: {
                eventId: element.dataset.dayGridEvent!,
                date,
                ...(resize && { edge: resize }),
              },
            };
          },
          started: (press) => {
            lastDays = 0;
            offer(DayGridPointerFact.Started(press));
          },
          moved: (press, at) => {
            const days = daysFrom(press.date, at.x, at.y);
            if (days === lastDays) return;
            lastDays = days;
            offer(DayGridPointerFact.Moved({ days }));
          },
          released: (press, canceled, at) =>
            offer(
              DayGridPointerFact.Ended({
                canceled,
                days: canceled ? null : daysFrom(press.date, at.x, at.y),
              }),
            ),
        });
        const restoreFocus = () => {
          if (!wanted) return;
          const element = [
            ...node.querySelectorAll<HTMLElement>("[data-day-grid-event][data-editable]"),
          ].find((element) => element.dataset.dayGridEvent === wanted);
          element?.focus({ preventScroll: true });
        };
        const focusout = (event: FocusEvent) => {
          if (event.relatedTarget instanceof Element && !node.contains(event.relatedTarget))
            wanted = null;
        };
        const observer = new MutationObserver(restoreFocus);
        yield* Effect.acquireRelease(
          Effect.sync(() => {
            node.addEventListener("focusout", focusout);
            observer.observe(node, { childList: true, subtree: true });
          }),
          () =>
            Effect.sync(() => {
              observer.disconnect();
              node.removeEventListener("focusout", focusout);
            }),
        );
        control.sync({ enabled: args.enabled, busy: args.active });
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            if (next.focusAfter !== lastFocusAfter) {
              lastFocusAfter = next.focusAfter;
              wanted = next.focusAfter;
              restoreFocus();
            }
            control.sync({ enabled: next.enabled, busy: next.active });
          }),
        ).pipe(Effect.forkScoped);
      }),
    ),
);
