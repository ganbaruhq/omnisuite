import { BrowserHost } from "@effect/ui/html";
import { Cause, Effect, Fiber, Layer } from "effect";
import { FrontDesk, type SampleProposal } from "./front-desk";
import type { BoardProps } from "./props";

/**
 * Mounts one board in `element`, with its own runtime, and returns what unmounts it: the board's
 * observations are interrupted and its DOM removed.
 */
export function mountBoard(
  element: HTMLElement,
  props: BoardProps,
  onProposal?: (proposal: SampleProposal) => void,
): () => void {
  const board: Layer.Layer<never> = BrowserHost.mount(FrontDesk, props, element, {
    onEmit: (event) => onProposal?.(event.proposal),
  });
  const fiber = Effect.runFork(Layer.launch(board));
  // A board that fails to mount would otherwise leave an empty page and a silent fiber.
  fiber.addObserver((exit) => {
    if (exit._tag === "Failure" && !Cause.hasInterruptsOnly(exit.cause))
      console.error(Cause.pretty(exit.cause));
  });
  return () => {
    Effect.runFork(Fiber.interrupt(fiber));
  };
}
