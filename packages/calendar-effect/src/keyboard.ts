import { UiSchema } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import {
  canStepGesture,
  evaluateGesture,
  gestureRowOf,
  occurrenceIdOf,
  resizableEdgesOf,
  type EditEvaluation,
  type EditGesture,
  type EventPlacement,
  type ResizeEdge,
} from "@omnisuite/calendar-core";
import { Schema } from "effect";
import {
  beginGesture,
  cancelGesture,
  quiet,
  resizeEdges,
  retargetGesture,
  settleGesture,
  showEvaluation,
  stepGesture,
  type EditorContext,
  type EditorState,
  type EditorStep,
  type TimelineEditor,
} from "./editor.js";

// Keyboard editing: Enter or Space picks the focused
// event up and drops it, the arrows move it by a snap step or a row, Alt or Shift with an arrow
// resizes its start or end edge, and Escape or leaving the event cancels. The event part turns
// keys into actions; `applyKeyboardAction` turns them into the gesture through the editor.
//
// A key's payload does not say which element it was pressed on, and the host gives a key to the
// innermost element that handles it. So the timeline follows which occurrence has the focus
// itself, by its `focus` and `blur`, which do not bubble: a key from a button or a link inside
// an event finds the event without the focus, and is left alone.

/** What a key on a focused event asks for. */
export const KeyboardAction = UiSchema.TaggedEnum({
  /** Picks the event up to move it. */
  Started: { eventId: Schema.String, resourceId: Schema.String },
  /** Picks one edge of the event up, and moves it at once by `by` snap steps. */
  StartedResize: {
    eventId: Schema.String,
    resourceId: Schema.String,
    edge: Schema.Literals(resizeEdges),
    by: Schema.Number,
  },
  /** Moves the event, or the edge being resized, by whole snap steps. */
  Stepped: { by: Schema.Number },
  /** Moves the event to the resource row `by` rows away, skipping group headings. */
  MovedRow: { by: Schema.Number },
  Confirmed: {},
  Cancelled: { reason: Schema.Literals(["escape", "blur"]) },
});
export type KeyboardAction = typeof KeyboardAction.Type;

/** What the event part reads to decide what a key on one occurrence does. */
export interface KeyboardTarget {
  readonly placement: EventPlacement;
  readonly editor: TimelineEditor;
  /** Whether the occurrence has the focus itself, rather than something inside it. */
  readonly focused: boolean;
}

const sideways: Readonly<Record<string, number>> = { ArrowRight: 1, ArrowLeft: -1 };

/**
 * The action a key pressed on an editable occurrence asks for, or undefined when the key is the
 * page's: the occurrence then does not prevent its default. Keys pressed on something inside the
 * event, such as a button or a field, and keys that compose text, are left alone.
 *
 * A key that gets an action has its default prevented, the cancelling Escape included: the host
 * cannot stop a key's propagation, so that is what keeps the Escape from closing a dialog around
 * the timeline, and what a document listener reads as `defaultPrevented`.
 */
export function keyboardActionOf(
  key: Html.KeyPayload,
  { placement, editor, focused }: KeyboardTarget,
): KeyboardAction | undefined {
  if (!focused || key.editable || key.composing) return undefined;
  const gesture = editor.gesture;
  const editing = gesture?.occurrenceId === placement.occurrenceId && gesture.input === "keyboard";
  const confirm = key.key === "Enter" || key.key === " ";
  const by = sideways[key.key];
  if (!editing) {
    if (gesture) return undefined;
    if (confirm)
      return editor.canMove(placement.event)
        ? KeyboardAction.Started({
            eventId: placement.event.id,
            resourceId: placement.resourceId,
          })
        : undefined;
    if (by === undefined || key.ctrl || key.meta) return undefined;
    // Alt takes the start edge and Shift the end edge, so a narrow event needs no handle.
    const edge: ResizeEdge | undefined = key.alt ? "start" : key.shift ? "end" : undefined;
    if (!edge || !resizableEdgesOf(placement, editor.canResize(placement.event))[edge])
      return undefined;
    return KeyboardAction.StartedResize({
      eventId: placement.event.id,
      resourceId: placement.resourceId,
      edge,
      by,
    });
  }
  if (confirm) return KeyboardAction.Confirmed();
  if (key.key === "Escape") return KeyboardAction.Cancelled({ reason: "escape" });
  if (by !== undefined) return KeyboardAction.Stepped({ by });
  if (key.key === "ArrowDown") return KeyboardAction.MovedRow({ by: 1 });
  if (key.key === "ArrowUp") return KeyboardAction.MovedRow({ by: -1 });
  return undefined;
}

/** The keys an occurrence answers to, for `aria-keyshortcuts`. */
export const keyShortcutsOf = ({
  placement,
  editor,
}: Pick<KeyboardTarget, "placement" | "editor">): string => {
  const edges = resizableEdgesOf(placement, editor.canResize(placement.event));
  return [
    editor.canMove(placement.event) && "Enter Space",
    edges.start && "Alt+ArrowLeft Alt+ArrowRight",
    edges.end && "Shift+ArrowLeft Shift+ArrowRight",
  ]
    .filter(Boolean)
    .join(" ");
};

/** What confirming the keyboard gesture now would do: its steps, over the row it is on. */
const evaluateKeyboard = (
  context: EditorContext,
  gesture: EditGesture,
): EditEvaluation<any> | undefined =>
  evaluateGesture(context.timeline, context.editing, gesture, {
    shift: gesture.steps !== 0 ? { steps: gesture.steps } : undefined,
    targetResourceId: gesture.targetResourceId,
  });

/** Shows the keyboard gesture again, as after the props changed. */
export const reevaluateKeyboard = <S extends EditorState>(
  state: S,
  context: EditorContext,
): EditorStep<S> =>
  state.gesture?.input === "keyboard"
    ? showEvaluation(state, evaluateKeyboard(context, state.gesture))
    : quiet(state);

/**
 * An editor step from the keyboard, and the occurrence that should have the focus once the
 * application has applied what was proposed: the moved event's rendering in its new row.
 */
export interface KeyboardStep<S extends EditorState = EditorState> extends EditorStep<S> {
  readonly focus?: string;
}

/** The next state after a key on an occurrence. */
export function applyKeyboardAction<S extends EditorState>(
  state: S,
  context: EditorContext,
  action: KeyboardAction,
): KeyboardStep<S> {
  const gesture = state.gesture;
  switch (action._tag) {
    case "Started": {
      const started = beginGesture(state, context, {
        input: "keyboard",
        operation: "move",
        ...action,
      });
      return started ? reevaluateKeyboard(started, context) : quiet(state);
    }
    case "StartedResize": {
      const started = beginGesture(state, context, {
        input: "keyboard",
        operation: "resize",
        eventId: action.eventId,
        resourceId: action.resourceId,
        edge: action.edge,
      });
      return started
        ? applyKeyboardAction(started, context, KeyboardAction.Stepped({ by: action.by }))
        : quiet(state);
    }
    case "Stepped": {
      if (
        gesture?.input !== "keyboard" ||
        !canStepGesture(context.timeline, context.editing, gesture)
      )
        return quiet(state);
      return reevaluateKeyboard(stepGesture(state, action.by), context);
    }
    case "MovedRow": {
      if (gesture?.input !== "keyboard") return quiet(state);
      const next = gestureRowOf(
        context.timeline,
        context.editing,
        context.rows,
        gesture,
        action.by,
      );
      return next ? reevaluateKeyboard(retargetGesture(state, next), context) : quiet(state);
    }
    case "Confirmed": {
      if (gesture?.input !== "keyboard") return quiet(state);
      // Worked out again, so that what is proposed is what the events are now.
      const evaluation = evaluateKeyboard(context, gesture);
      const step = settleGesture(state, context, evaluation);
      return step.notices.some(({ _tag }) => _tag === "Proposed") &&
        evaluation?.status === "allowed"
        ? { ...step, focus: occurrenceIdOf(gesture.eventId, evaluation.proposal.targetResourceId) }
        : step;
    }
    case "Cancelled":
      return gesture?.input === "keyboard"
        ? quiet(cancelGesture(state, action.reason))
        : quiet(state);
  }
}
