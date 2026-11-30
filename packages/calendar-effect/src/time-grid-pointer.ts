import { Mount, UiSchema } from "@effect/ui";
import { timeGridPointerShift } from "@omnisuite/calendar-core";
import { Effect, Queue, Schema, Stream } from "effect";

export const TimeGridFact = UiSchema.TaggedEnum({
  Started: {
    eventId: Schema.String,
    edge: Schema.Literals(["move", "start", "end"]),
    startsBefore: Schema.Boolean,
    endsAfter: Schema.Boolean,
  },
  Shifted: { days: Schema.Number, minutes: Schema.Number },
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

export const TimeGridPointer = Mount.makeStream(
  "TimeGridPointer",
  { args: { enabled: Schema.Boolean, active: Schema.NullOr(Schema.String) } },
  (node: HTMLElement, args, changes) =>
    Stream.callback<TimeGridFact>((queue) =>
      Effect.gen(function* () {
        let enabled = args.enabled;
        let active = args.active;
        const document = node.ownerDocument;
        const view = document.defaultView!;
        const offer = (fact: TimeGridFact) => Queue.offerUnsafe(queue, fact);
        let pending: ReturnType<typeof setTimeout> | undefined;
        let frame = 0;
        let focusId: string | undefined;
        let keyboardPicked = false;
        let focusUntil = 0;
        let following:
          | {
              id: number;
              eventId: string;
              x: number;
              y: number;
              originX: number;
              originY: number;
              startDay: number;
              startMinute: number;
              allDay: boolean;
              started: boolean;
              taken: boolean;
              // A mouse cannot scroll by dragging, so its move begins the drag without the hold.
              begin?: () => void;
            }
          | undefined;
        const days = () => Array.from(node.querySelectorAll<HTMLElement>("[data-time-grid-day]"));
        const position = (x: number, y: number, allDay: boolean) => {
          const columns = days();
          const first = columns[0]?.getBoundingClientRect();
          const last = columns.at(-1)?.getBoundingClientRect();
          if (!first || !last) return undefined;
          const fraction = (x - first.left) / first.width;
          const day = allDay
            ? Math.max(0, Math.min(columns.length, fraction))
            : Math.max(0, Math.min(columns.length - 1, Math.floor(fraction)));
          return { day, minute: (y - first.top) / 0.9 };
        };
        const clear = () => {
          if (pending !== undefined) clearTimeout(pending);
          pending = undefined;
          view.cancelAnimationFrame(frame);
          following = undefined;
        };
        const restoreFocus = () => {
          if (!focusId || view.performance.now() > focusUntil) return;
          const focused = document.activeElement;
          if (
            focused !== document.body &&
            focused instanceof HTMLElement &&
            (focused.dataset.timeGridEvent ?? focused.dataset.timeGridAllDay) !== focusId
          )
            return;
          const candidates = node.querySelectorAll<HTMLElement>(
            "[data-time-grid-event], [data-time-grid-all-day]",
          );
          const event = Array.from(candidates).find(
            (item) =>
              (item.dataset.timeGridEvent ?? item.dataset.timeGridAllDay) === focusId &&
              item.style.visibility !== "hidden",
          );
          event?.focus({ preventScroll: true });
        };
        const observer = new MutationObserver(restoreFocus);
        const shift = () => {
          if (!following?.started) return;
          const at = position(following.x, following.y, following.allDay);
          if (!at) return;
          offer(
            TimeGridFact.Shifted(
              timeGridPointerShift({
                startDay: following.startDay,
                startMinute: following.startMinute,
                ...at,
                allDay: following.allDay,
              }),
            ),
          );
        };
        const tick = () => {
          if (!following?.started) return;
          if (!following.allDay) {
            const viewport = node.querySelector<HTMLElement>("[data-time-grid-viewport]");
            const sticky = node.querySelector<HTMLElement>("[data-time-grid-sticky]");
            if (viewport) {
              const rect = viewport.getBoundingClientRect();
              const top = sticky?.getBoundingClientRect().bottom ?? rect.top;
              const by = following.y < top + 32 ? -10 : following.y > rect.bottom - 32 ? 10 : 0;
              if (by) {
                viewport.scrollTop += by;
                shift();
              }
            }
          }
          frame = view.requestAnimationFrame(tick);
        };
        const down = (event: PointerEvent) => {
          if (!enabled || active || following || event.button !== 0 || !event.isPrimary) return;
          const target = event.target instanceof Element ? event.target : undefined;
          if (target?.closest("button, a, input, textarea, select")) return;
          const item = target?.closest<HTMLElement>(
            "[data-time-grid-event], [data-time-grid-all-day]",
          );
          if (!item || !node.contains(item)) return;
          const handle = target?.closest<HTMLElement>("[data-time-grid-resize-handle]");
          const edge = handle?.dataset.edge === "start" ? "start" : handle ? "end" : "move";
          if (edge === "move" && !item.hasAttribute("data-movable")) return;
          const at = position(
            event.clientX,
            event.clientY,
            item.hasAttribute("data-time-grid-all-day"),
          );
          if (!at) return;
          const eventId = item.dataset.timeGridEvent ?? item.dataset.timeGridAllDay!;
          following = {
            id: event.pointerId,
            eventId,
            x: event.clientX,
            y: event.clientY,
            originX: event.clientX,
            originY: event.clientY,
            startDay: at.day,
            startMinute: at.minute,
            allDay: item.hasAttribute("data-time-grid-all-day"),
            started: false,
            taken: false,
          };
          const start = () => {
            if (!following) return;
            following.started = true;
            focusId = eventId;
            item.focus({ preventScroll: true });
            offer(
              TimeGridFact.Started({
                eventId,
                edge,
                startsBefore: item.hasAttribute("data-starts-before"),
                endsAfter: item.hasAttribute("data-ends-after"),
              }),
            );
            tick();
          };
          if (edge === "move") {
            pending = setTimeout(start, 300);
            if (event.pointerType === "mouse") following.begin = start;
          } else {
            event.preventDefault();
            start();
          }
        };
        const move = (event: PointerEvent) => {
          if (!following || following.id !== event.pointerId) return;
          following.x = event.clientX;
          following.y = event.clientY;
          if (!following.started) {
            if (Math.hypot(following.x - following.originX, following.y - following.originY) <= 6)
              return;
            if (!following.begin) return clear();
            clearTimeout(pending);
            pending = undefined;
            following.begin();
          }
          event.preventDefault();
          shift();
        };
        const end = (canceled: boolean) => {
          const started = following?.started;
          clear();
          if (started) {
            focusUntil = view.performance.now() + 500;
            offer(TimeGridFact.Ended({ canceled }));
            view.requestAnimationFrame(restoreFocus);
          }
        };
        const up = (event: PointerEvent) => {
          if (following?.id !== event.pointerId) return;
          following.x = event.clientX;
          following.y = event.clientY;
          shift();
          end(false);
        };
        const cancel = (event: PointerEvent) => {
          if (following?.id === event.pointerId) end(true);
        };
        const key = (event: KeyboardEvent) => {
          if (following && event.key === "Escape") {
            event.preventDefault();
            end(true);
            return;
          }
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
          focusId = item.dataset.timeGridEvent ?? item.dataset.timeGridAllDay;
          offer(
            TimeGridFact.Key({
              eventId: focusId!,
              key: event.key,
              alt: event.altKey,
              shift: event.shiftKey,
              startsBefore: item.hasAttribute("data-starts-before"),
              endsAfter: item.hasAttribute("data-ends-after"),
            }),
          );
          if (event.key === "Enter" || event.key === " ") {
            focusUntil = view.performance.now() + 500;
            view.requestAnimationFrame(restoreFocus);
          }
        };
        const cancelKeyboard = () => {
          if (!keyboardPicked || !focusId) return;
          keyboardPicked = false;
          focusUntil = 0;
          offer(
            TimeGridFact.Key({
              eventId: focusId,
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
          if (event.target.matches("[data-time-grid-event], [data-time-grid-all-day]"))
            cancelKeyboard();
        };
        const blur = () => {
          end(true);
          cancelKeyboard();
        };
        yield* Effect.acquireRelease(
          Effect.sync(() => {
            observer.observe(node, { childList: true, subtree: true });
            node.addEventListener("pointerdown", down);
            node.addEventListener("focusout", focusOut);
            document.addEventListener("pointermove", move, { passive: false });
            document.addEventListener("pointerup", up);
            document.addEventListener("pointercancel", cancel);
            document.addEventListener("lostpointercapture", cancel);
            document.addEventListener("keydown", key);
            view.addEventListener("blur", blur);
          }),
          () =>
            Effect.sync(() => {
              clear();
              observer.disconnect();
              node.removeEventListener("pointerdown", down);
              node.removeEventListener("focusout", focusOut);
              document.removeEventListener("pointermove", move);
              document.removeEventListener("pointerup", up);
              document.removeEventListener("pointercancel", cancel);
              document.removeEventListener("lostpointercapture", cancel);
              document.removeEventListener("keydown", key);
              view.removeEventListener("blur", blur);
            }),
        );
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            enabled = next.enabled;
            active = next.active;
            if (following && active !== null) following.taken = true;
            if (!enabled || (following?.taken && active === null)) clear();
          }),
        ).pipe(Effect.forkScoped);
      }),
    ),
);
