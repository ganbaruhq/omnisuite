import { UiSchema } from "@effect/ui";
import { Html } from "@effect/ui/html";
import { HtmlLocator, HtmlScene } from "@effect/ui/html/testing";
import { Effect, Schema } from "effect";
import { it } from "vite-plus/test";
import { Tabs } from "@omnisuite/ui/effect/components/tabs";

const Message = UiSchema.TaggedEnum({ Selected: { value: Schema.String } });
const entries = [
  { value: "overview", label: "Overview" },
  { value: "members", label: "Members" },
  { value: "billing", label: "Billing", disabled: true },
];
const Example = Html.component({
  name: "TabsExample",
  model: Schema.Struct({ value: Schema.String }),
  message: Message,
}).make({
  init: () => ({ value: "overview" }),
  update: { Selected: ($, { value }) => $.evolve({ value: () => value }) },
  view: (h, model) =>
    Tabs(h, {
      props: { value: model.value, tabs: entries, orientation: "vertical" },
      onEmit: { Selected: ({ value }) => Message.Selected({ value }) },
      view: (tabs) =>
        tabs
          .root(h.div)
          .children(
            tabs
              .list(h.div, { variant: "line", size: "sm" })
              .class("gap-4")
              .attr("aria-label", "Workspace")
              .children(
                entries.map(({ value, label }) =>
                  tabs.tab({ element: h.button, value }).children(label),
                ),
              ),
            entries.map(({ value, label }) =>
              tabs.panel({ element: h.div, value })?.children(`${label} panel`),
            ),
          ),
    }),
});

it("Tabs maps Selected to the active tab and its panel, with variant, size and orientation", () =>
  Effect.runPromise(
    Effect.scoped(
      Effect.gen(function* () {
        const scene = yield* HtmlScene.make(Example, {});
        const list = HtmlLocator.role("tablist", { name: "Workspace" });
        const members = HtmlLocator.role("tab", { name: "Members" });
        scene
          .expect(list)
          .toHaveAttribute("data-orientation", "vertical")
          .expect(list)
          .toHaveAttribute("data-variant", "line")
          .expect(list)
          .toHaveAttribute("data-size", "sm")
          .expect(list)
          .toHaveAttribute("class", /gap-4/)
          .expect(members)
          .toHaveAttribute("aria-selected", "false")
          .expect(members)
          .toHaveAttribute("data-slot", "tabs-trigger")
          .expect(members)
          .toHaveAttribute("class", /px-\(--control-px\)/)
          .expect(HtmlLocator.role("tabpanel", { name: "Overview" }))
          .toHaveAttribute("data-slot", "tabs-content")
          .childEmit(Tabs.kit, { _tag: "Selected", value: "members", activationDirection: "down" })
          .expect(members)
          .toHaveAttribute("aria-selected", "true")
          .expect(members)
          .toHaveAttribute("data-active", "")
          .expect(HtmlLocator.role("tabpanel", { name: "Members" }))
          .toHaveAttribute("data-slot", "tabs-content")
          .expect(HtmlLocator.role("tab", { name: "Billing" }))
          .toHaveAttribute("aria-disabled", "true");
      }),
    ),
  ));
