import { Mount, UiSchema } from "@effect/ui";
import { dayGridDateAt, dayGridDaysBetween } from "@omnisuite/calendar-core";
import { Effect, Queue, Schema, Stream } from "effect";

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
        const document = node.ownerDocument;
        let enabled = args.enabled;
        let active = args.active;
        let wanted = args.focusAfter;
        let lastFocusAfter = args.focusAfter;
        let following:
          | {
              pointerId: number;
              eventId: string;
              date: string;
              x: number;
              y: number;
              started: boolean;
              taken: boolean;
              // A mouse cannot scroll by dragging, so its move begins the drag without the hold.
              mouse: boolean;
              edge?: "start" | "end";
            }
          | undefined;
        let timer: ReturnType<typeof setTimeout> | undefined;
        const offer = (fact: typeof DayGridPointerFact.Type) => Queue.offerUnsafe(queue, fact);
        const dateAt = (x: number, y: number) =>
          dayGridDateAt(
            { x, y },
            [...node.querySelectorAll<HTMLElement>("[data-date][role=gridcell]")].map((cell) => {
              const box = cell.getBoundingClientRect();
              return {
                date: cell.dataset.date!,
                left: box.left,
                right: box.right,
                top: box.top,
                bottom: box.bottom,
              };
            }),
          );
        const daysAt = (x: number, y: number) => {
          const date = dateAt(x, y);
          return following && date ? dayGridDaysBetween(following.date, date) : null;
        };
        // What the last move said, so that a move within the same day says nothing again.
        let lastDays: number | null = 0;
        const stop = () => {
          clearTimeout(timer);
          timer = undefined;
          following = undefined;
        };
        const start = () => {
          if (!following || !enabled || active) return stop();
          following.started = true;
          lastDays = 0;
          offer(
            DayGridPointerFact.Started({
              eventId: following.eventId,
              date: following.date,
              ...(following.edge && { edge: following.edge }),
            }),
          );
        };
        const end = (canceled: boolean, x?: number, y?: number) => {
          if (following?.started)
            offer(
              DayGridPointerFact.Ended({
                canceled,
                days: x === undefined || y === undefined ? null : daysAt(x, y),
              }),
            );
          stop();
        };
        const down = (event: PointerEvent) => {
          if (
            !enabled ||
            active ||
            following ||
            !event.isPrimary ||
            event.button !== 0 ||
            event.defaultPrevented
          )
            return;
          const target = event.target instanceof Element ? event.target : null;
          const element = target?.closest<HTMLElement>("[data-day-grid-event][data-editable]");
          if (!element || !node.contains(element)) return;
          const handle = target?.closest<HTMLElement>("[data-day-grid-resize-handle]");
          const edge = handle?.dataset.edge;
          const resize = edge === "start" || edge === "end" ? edge : undefined;
          if (!resize && element.dataset.movable !== "true") return;
          const date = dateAt(event.clientX, event.clientY);
          if (!date) return;
          wanted = null;
          following = {
            pointerId: event.pointerId,
            eventId: element.dataset.dayGridEvent!,
            date,
            x: event.clientX,
            y: event.clientY,
            started: false,
            taken: false,
            mouse: event.pointerType === "mouse",
            ...(resize && { edge: resize }),
          };
          if (resize) {
            event.preventDefault();
            start();
          } else timer = setTimeout(start, 300);
        };
        const move = (event: PointerEvent) => {
          if (!following || following.pointerId !== event.pointerId) return;
          if (!following.started) {
            if (Math.hypot(event.clientX - following.x, event.clientY - following.y) <= 8) return;
            if (!following.mouse) return stop();
            clearTimeout(timer);
            timer = undefined;
            start();
            if (!following?.started) return;
          }
          event.preventDefault();
          const days = daysAt(event.clientX, event.clientY);
          if (days === lastDays) return;
          lastDays = days;
          offer(DayGridPointerFact.Moved({ days }));
        };
        const up = (event: PointerEvent) => {
          if (following?.pointerId === event.pointerId) end(false, event.clientX, event.clientY);
        };
        const cancel = (event: PointerEvent) => {
          if (following?.pointerId === event.pointerId) end(true);
        };
        const key = (event: KeyboardEvent) => {
          if (event.key === "Escape" && following) {
            event.preventDefault();
            end(true);
          }
        };
        const blur = () => end(true);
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
            node.addEventListener("pointerdown", down);
            node.addEventListener("focusout", focusout);
            document.addEventListener("pointermove", move, { passive: false });
            document.addEventListener("pointerup", up);
            document.addEventListener("pointercancel", cancel);
            document.addEventListener("lostpointercapture", cancel);
            document.addEventListener("keydown", key, true);
            document.defaultView?.addEventListener("blur", blur);
            observer.observe(node, { childList: true, subtree: true });
          }),
          () =>
            Effect.sync(() => {
              stop();
              observer.disconnect();
              node.removeEventListener("pointerdown", down);
              node.removeEventListener("focusout", focusout);
              document.removeEventListener("pointermove", move);
              document.removeEventListener("pointerup", up);
              document.removeEventListener("pointercancel", cancel);
              document.removeEventListener("lostpointercapture", cancel);
              document.removeEventListener("keydown", key, true);
              document.defaultView?.removeEventListener("blur", blur);
            }),
        );
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            enabled = next.enabled;
            active = next.active;
            if (next.focusAfter !== lastFocusAfter) {
              lastFocusAfter = next.focusAfter;
              wanted = next.focusAfter;
              restoreFocus();
            }
            if (following) {
              if (active) following.taken = true;
              else if (!enabled || following.taken) stop();
            }
          }),
        ).pipe(Effect.forkScoped);
      }),
    ),
);
