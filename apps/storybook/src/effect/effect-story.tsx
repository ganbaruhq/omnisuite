import { Cause, Effect, Fiber, Layer } from "effect";
import { useEffect, useRef } from "react";

/**
 * Runs an Effect UI component inside a React story. `mount` gets a fresh element and returns
 * the layer that mounts the component in it; the layer is released when the story unmounts.
 * A mount that fails is logged to the console.
 *
 * ```tsx
 * <EffectStory mount={(container) => BrowserHost.mount(Counter, {}, container)} />
 * ```
 */
export function EffectStory({ mount }: { mount: (container: Element) => Layer.Layer<never> }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const container = document.createElement("div");
    host.current!.append(container);
    const fiber = Effect.runFork(Layer.launch(mount(container)));
    // A component that fails to mount would otherwise leave an empty story and a silent fiber.
    fiber.addObserver((exit) => {
      if (exit._tag === "Failure" && !Cause.hasInterruptsOnly(exit.cause)) {
        console.error(Cause.pretty(exit.cause));
      }
    });
    return () => {
      Effect.runFork(Fiber.interrupt(fiber));
      container.remove();
    };
  }, [mount]);
  return <div ref={host} data-effect-story="" />;
}
