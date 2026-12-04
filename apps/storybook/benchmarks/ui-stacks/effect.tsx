import { createRoot } from "react-dom/client";
import { useEffect, useRef } from "react";
import { UiSchema } from "@effect/ui";
import { BrowserHost, Html } from "@effect/ui/html";
import { Cause, Effect, Fiber, Layer, Schema } from "effect";
import { Button } from "@omnisuite/ui/effect/components/button";
import { Checkbox } from "@omnisuite/ui/effect/components/checkbox";
import { Input } from "@omnisuite/ui/effect/components/input";
import { Dialog } from "@omnisuite/ui/effect/components/dialog";
import { Popover } from "@omnisuite/ui/effect/components/popover";
import { Select } from "@omnisuite/ui/effect/components/select";
import { choices, seedRows, type MountOptions } from "./shared";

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
    init: () => ({ revision: 0, rows: seedRows(count) }),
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
        h.output
          .attr("id", "first-name")
          .class("sr-only")
          .children(model.rows[0]?.name ?? ""),
        h.output
          .attr("id", "first-checked")
          .class("sr-only")
          .children(String(model.rows[0]?.checked ?? false)),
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

const OverlayMessage = UiSchema.TaggedEnum({
  SetDialog: { open: Schema.Boolean },
  SetPopover: { open: Schema.Boolean },
  SetSelect: { open: Schema.Boolean },
  Pick: { value: Schema.String },
});
const overlays = Html.component({
  name: "OverlayBenchmark",
  model: Schema.Struct({
    dialogOpen: Schema.Boolean,
    popoverOpen: Schema.Boolean,
    selectOpen: Schema.Boolean,
    selected: Schema.String,
  }),
  message: OverlayMessage,
}).make({
  init: () => ({ dialogOpen: false, popoverOpen: false, selectOpen: false, selected: "owner" }),
  update: {
    SetDialog: ($, { open }) => $.evolve({ dialogOpen: open }),
    SetPopover: ($, { open }) => $.evolve({ popoverOpen: open }),
    SetSelect: ($, { open }) => $.evolve({ selectOpen: open }),
    Pick: ($, { value }) => $.evolve({ selected: value }),
  },
  view: (h, model) =>
    h.main.class("mx-auto flex max-w-2xl flex-col gap-6 p-6").children(
      h.h1.class("text-xl font-semibold").children("Workspace controls"),
      h.output.attr("id", "dialog-state").children(model.dialogOpen ? "open" : "closed"),
      h.output.attr("id", "popover-state").children(model.popoverOpen ? "open" : "closed"),
      h.output.attr("id", "select-state").children(model.selectOpen ? "open" : "closed"),
      h.output.attr("id", "selected-value").children(model.selected),
      Dialog(h, {
        key: "dialog",
        props: { open: model.dialogOpen },
        onEmit: {
          RequestedOpen: () => OverlayMessage.SetDialog({ open: true }),
          RequestedClose: () => OverlayMessage.SetDialog({ open: false }),
          Settled: () => undefined,
        },
        view: (parts) =>
          h.div.children(
            parts
              .trigger(Button(h, { variant: "outline" }).attr("id", "dialog-trigger"))
              .children("Edit workspace"),
            parts.content(h, [
              h.div
                .attr("id", "dialog-panel")
                .class("flex flex-col gap-4")
                .children(
                  parts.title(h.h2).children("Edit workspace"),
                  parts.description(h.p).children("Update the workspace name."),
                  Input(h, { props: { value: "OmniSuite" } }).attrs({
                    id: "dialog-input",
                    "aria-label": "Workspace name",
                  }),
                  parts
                    .close(Button(h, { variant: "outline" }).attr("id", "dialog-close"))
                    .children("Done"),
                ),
            ]),
          ),
      }),
      Popover(h, {
        key: "popover",
        props: { open: model.popoverOpen },
        onEmit: {
          RequestedOpen: () => OverlayMessage.SetPopover({ open: true }),
          RequestedClose: () => OverlayMessage.SetPopover({ open: false }),
          Settled: () => undefined,
        },
        view: (parts) =>
          h.div.children(
            parts
              .trigger({ element: Button(h, { variant: "outline" }).attr("id", "popover-trigger") })
              .children("Workspace help"),
            parts.content(h, [
              h.div
                .attr("id", "popover-panel")
                .class("flex flex-col gap-2")
                .children(
                  parts.title(h.h2).children("Workspace help"),
                  parts.description(h.p).children("Changes apply to this workspace."),
                ),
            ]),
          ),
      }),
      Select(h, {
        key: "select",
        props: {
          open: model.selectOpen,
          value: model.selected,
          items: choices,
          alignItemWithTrigger: false,
        },
        onEmit: {
          RequestedOpen: () => OverlayMessage.SetSelect({ open: true }),
          RequestedClose: () => OverlayMessage.SetSelect({ open: false }),
          Picked: ({ value }) =>
            typeof value === "string" ? OverlayMessage.Pick({ value }) : undefined,
          Settled: () => undefined,
        },
        view: (parts) =>
          h.div.children(
            parts.control(h, {
              element: h.button.attrs({ id: "select-trigger", "aria-label": "Workspace role" }),
            }),
            parts.content(
              h,
              choices.map((choice) =>
                parts.option(h, choice).attr("id", `select-option-${choice.value}`),
              ),
            ),
          ),
      }),
    ),
});

export function mount(container: HTMLElement, options: MountOptions) {
  let disposeRuntime = async () => {};
  function Host() {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
      if (!ref.current) return;
      const layer =
        options.surface === "form"
          ? BrowserHost.mount(form(options.count), {}, ref.current)
          : BrowserHost.mount(overlays, {}, ref.current);
      const fiber = Effect.runFork(Layer.launch(layer));
      disposeRuntime = async () => {
        await Effect.runPromise(Fiber.interrupt(fiber));
      };
      fiber.addObserver((exit) => {
        if (exit._tag === "Failure" && !Cause.hasInterruptsOnly(exit.cause))
          console.error(Cause.pretty(exit.cause));
      });
      return () => {
        void disposeRuntime();
      };
    }, []);
    return <div ref={ref} className="w-full" />;
  }
  const root = createRoot(container);
  root.render(<Host />);
  return async () => {
    root.unmount();
    await disposeRuntime();
  };
}
