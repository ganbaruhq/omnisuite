import { createRoot } from "react-dom/client";
import { useEffect, useRef } from "react";
import { UiSchema } from "@effect/ui";
import { BrowserHost, Html } from "@effect/ui/html";
import { Cause, Effect, Fiber, Layer, Schema } from "effect";
import { Button } from "@omnisuite/ui/effect/components/button";
import { Checkbox } from "@omnisuite/ui/effect/components/checkbox";
import { Input } from "@omnisuite/ui/effect/components/input";

const Message = UiSchema.TaggedEnum({
  UpdateAll: {},
  Rename: { id: Schema.Number, name: Schema.String },
  Check: { id: Schema.Number, checked: Schema.Boolean },
});

function form(count: number) {
  return Html.component({
    name: "UiStackBenchmark",
    model: Schema.Struct({
      revision: Schema.Number,
      rows: Schema.Array(
        Schema.Struct({ id: Schema.Number, name: Schema.String, checked: Schema.Boolean }),
      ),
    }),
    message: Message,
  }).make({
    init: () => ({
      revision: 0,
      rows: Array.from({ length: count }, (_, id) => ({
        id,
        name: `Collection ${id} / 0`,
        checked: false,
      })),
    }),
    update: {
      UpdateAll: ($) => {
        const revision = $.model.revision + 1;
        return $.evolve({
          revision,
          rows: (rows) =>
            rows.map((row) => ({
              ...row,
              name: `Collection ${row.id} / ${revision}`,
              checked: revision % 2 === 1,
            })),
        });
      },
      Rename: ($, { id, name }) =>
        $.evolve({ rows: (rows) => rows.map((row) => (row.id === id ? { ...row, name } : row)) }),
      Check: ($, { id, checked }) =>
        $.evolve({
          rows: (rows) => rows.map((row) => (row.id === id ? { ...row, checked } : row)),
        }),
    },
    view: (h, model) =>
      h.main.class("mx-auto flex max-w-2xl flex-col gap-3 p-6").children(
        h.h1.class("text-xl font-semibold").children("Collections"),
        Button(h, { onPress: Message.UpdateAll() }).attr("id", "update-all").children("Update all"),
        h.output.attr("id", "revision").children(String(model.revision)),
        h.div.class("flex flex-col gap-2").children(
          model.rows.map((row) =>
            h.div
              .attr("data-row", String(row.id))
              .class("flex items-center gap-3")
              .children(
                Checkbox(h, {
                  key: `checkbox-${row.id}`,
                  props: { checked: row.checked },
                  onEmit: { Toggled: ({ checked }) => Message.Check({ id: row.id, checked }) },
                  view: (parts) => parts.box(h).attr("aria-label", `Select ${row.id}`),
                }),
                Input(h, {
                  props: { value: row.name },
                  onUpdate: ({ value }) => Message.Rename({ id: row.id, name: value }),
                }).attr("aria-label", `Name ${row.id}`),
              ),
          ),
        ),
      ),
  });
}

export function mount(container: HTMLElement, count: number) {
  const component = form(count);
  function Host() {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
      if (!ref.current) return;
      const fiber = Effect.runFork(Layer.launch(BrowserHost.mount(component, {}, ref.current)));
      fiber.addObserver((exit) => {
        if (exit._tag === "Failure" && !Cause.hasInterruptsOnly(exit.cause)) {
          console.error(Cause.pretty(exit.cause));
        }
      });
      return () => {
        Effect.runFork(Fiber.interrupt(fiber));
      };
    }, []);
    return <div ref={ref} className="w-full" />;
  }
  const root = createRoot(container);
  root.render(<Host />);
  return () => root.unmount();
}
