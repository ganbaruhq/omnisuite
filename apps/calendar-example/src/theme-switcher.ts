import { Command, Component, UiSchema } from "@effect/ui";
import { BrowserHost, Html } from "@effect/ui/html";
import { SegmentedControl } from "@omnisuite/calendar-effect/gantt";
import { Cause, Effect, Fiber, Layer, Schema } from "effect";

// Switches the page between the default theme and the flat one: square corners and no shadows.
// A theme is only a set of shadcn tokens (`--radius`, `--shadow-*`) under `data-theme` on <html>.

const themes = ["default", "flat"] as const;
type Theme = (typeof themes)[number];

const Message = UiSchema.TaggedEnum({ Picked: { theme: Schema.Literals(themes) } });

const ApplyTheme = Command.make(
  "ApplyTheme",
  { args: { theme: Schema.Literals(themes) } },
  ({ theme }) =>
    Effect.sync(() => {
      if (theme === "default") delete document.documentElement.dataset.theme;
      else document.documentElement.dataset.theme = theme;
    }).pipe(Effect.as(Component.noop)),
);

const ThemeSwitcher = Html.component({
  name: "ThemeSwitcher",
  props: Schema.Struct({}),
  model: Schema.Struct({ theme: Schema.Literals(themes) }),
  message: Message,
}).make({
  init: () => ({
    theme: (document.documentElement.dataset.theme === "flat" ? "flat" : "default") as Theme,
  }),
  update: {
    Picked: ($, { theme }) => $.set({ theme }).run(ApplyTheme.make({ theme })),
  },
  view: (h, model) =>
    h.div.class("flex items-center justify-end gap-2 text-xs text-muted-foreground").children(
      h.span.children("Theme"),
      SegmentedControl(h, {
        label: "Theme",
        value: model.theme,
        items: [
          { value: "default", label: "Default" },
          { value: "flat", label: "Flat" },
        ],
        onPick: (theme) => Message.Picked({ theme }),
      }),
    ),
});

export function mountThemeSwitcher(element: HTMLElement): () => void {
  const fiber = Effect.runFork(Layer.launch(BrowserHost.mount(ThemeSwitcher, {}, element)));
  fiber.addObserver((exit) => {
    if (exit._tag === "Failure" && !Cause.hasInterruptsOnly(exit.cause))
      console.error(Cause.pretty(exit.cause));
  });
  return () => {
    Effect.runFork(Fiber.interrupt(fiber));
  };
}
