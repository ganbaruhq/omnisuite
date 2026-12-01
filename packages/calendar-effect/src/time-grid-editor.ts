import {
  editCapabilityOf,
  evaluateTimeGridEdit,
  isAllDay,
  resizableEdgesOf,
  timeGridKeyShift,
} from "@omnisuite/calendar-core";
import { Schema } from "effect";
import {
  beginGesture,
  cancelGesture,
  editorFields,
  idleEditor,
  quiet,
  reconcileGesture,
  settleGesture,
  showEvaluation,
  type EditorContext,
  type EditorStep,
} from "./editor.js";
import type { TimeGridFact } from "./time-grid-pointer.js";

export const timeGridEditorFields = {
  ...editorFields,
  shiftDays: Schema.Number,
  shiftMinutes: Schema.Number,
  clippedStart: Schema.Boolean,
  clippedEnd: Schema.Boolean,
  /** The pointer is off the day columns: the gesture has no destination. */
  outside: Schema.Boolean,
};
export const TimeGridEditorState = Schema.Struct(timeGridEditorFields);
type State = typeof TimeGridEditorState.Type;
export const idleTimeGridEditor: State = {
  ...idleEditor,
  shiftDays: 0,
  shiftMinutes: 0,
  clippedStart: false,
  clippedEnd: false,
  outside: false,
};

const evaluationOf = (state: State, context: EditorContext) => {
  const gesture = state.gesture;
  const event = context.timeline.events.find((event) => event.id === gesture?.eventId);
  if (!gesture || !event || state.outside) return undefined;
  const shift = { days: state.shiftDays, minutes: state.shiftMinutes };
  return evaluateTimeGridEdit(
    context.timeline,
    context.editing,
    event,
    gesture.operation === "resize"
      ? { operation: "resize", edge: gesture.edge ?? "end", ...shift }
      : { operation: "move", ...shift },
    { startsBefore: state.clippedStart, endsAfter: state.clippedEnd },
  );
};

export function applyTimeGridFact<S extends State>(
  state: S,
  context: EditorContext | undefined,
  fact: TimeGridFact,
): EditorStep<S> {
  const reviewed = reconcileGesture(state, context);
  state = reviewed.state;
  if (!context?.editing) return quiet(state);
  const start = (
    eventId: string,
    edge: "move" | "start" | "end",
    input: "pointer" | "keyboard",
    startsBefore: boolean,
    endsAfter: boolean,
  ) => {
    const event = context.timeline.events.find((event) => event.id === eventId);
    const resourceId = event?.resourceIds[0];
    if (!event || resourceId === undefined) return undefined;
    const capability = editCapabilityOf(event, context.editing);
    if (
      edge === "move"
        ? !capability.time
        : !resizableEdgesOf({ startsBefore, endsAfter }, capability.duration)[edge]
    )
      return undefined;
    return beginGesture(
      {
        ...state,
        shiftDays: 0,
        shiftMinutes: 0,
        clippedStart: startsBefore,
        clippedEnd: endsAfter,
        outside: false,
      },
      context,
      edge === "move"
        ? { input, eventId, resourceId, operation: "move" }
        : { input, eventId, resourceId, operation: "resize", edge },
    );
  };
  switch (fact._tag) {
    case "Started": {
      const next = start(fact.eventId, fact.edge, "pointer", fact.startsBefore, fact.endsAfter);
      return next ? showEvaluation(next, evaluationOf(next, context)) : quiet(state);
    }
    case "Shifted": {
      if (state.gesture?.input !== "pointer") return quiet(state);
      const next = { ...state, shiftDays: fact.days, shiftMinutes: fact.minutes, outside: false };
      return showEvaluation(next, evaluationOf(next, context));
    }
    case "Outside": {
      if (state.gesture?.input !== "pointer") return quiet(state);
      // No preview, so the event shows where it is; a release here cancels.
      const next = { ...state, outside: true };
      return showEvaluation(next, evaluationOf(next, context));
    }
    case "Ended":
      if (state.gesture?.input !== "pointer") return quiet(state);
      return fact.canceled
        ? quiet(cancelGesture(state, "escape"))
        : settleGesture(state, context, evaluationOf(state, context));
    case "Key": {
      if (state.gesture?.input === "pointer") return quiet(state);
      if (fact.key === "Escape") return quiet(cancelGesture(state, "escape"));
      if (fact.key === "Enter" || fact.key === " ") {
        if (state.gesture) return settleGesture(state, context, evaluationOf(state, context));
        const next = start(fact.eventId, "move", "keyboard", fact.startsBefore, fact.endsAfter);
        return next ? showEvaluation(next, evaluationOf(next, context)) : quiet(state);
      }
      const event = context.timeline.events.find((event) => event.id === fact.eventId);
      if (!event) return quiet(state);
      const endpoint = fact.shift || state.gesture?.edge === "end" ? event.end : event.start;
      // Added apart: one duration cannot hold a day back and minutes forward.
      const at = endpoint
        .toZonedDateTimeISO(context.timeline.timeZone)
        .add({ days: state.shiftDays })
        .add({ minutes: state.shiftMinutes });
      const shift = timeGridKeyShift(
        fact.key,
        isAllDay(event, context.timeline.timeZone),
        context.editing,
        at,
      );
      if (!shift) return quiet(state);
      const edge = fact.alt ? "start" : fact.shift ? "end" : undefined;
      if (edge && (state.gesture?.operation !== "resize" || state.gesture.edge !== edge)) {
        state = { ...state, gesture: undefined };
        const next = start(fact.eventId, edge, "keyboard", fact.startsBefore, fact.endsAfter);
        if (!next) return quiet(state);
        state = next;
      }
      if (!state.gesture) return quiet(state);
      const next = {
        ...state,
        shiftDays: state.shiftDays + shift.days,
        shiftMinutes: state.shiftMinutes + shift.minutes,
      };
      return showEvaluation(next, evaluationOf(next, context));
    }
  }
}
