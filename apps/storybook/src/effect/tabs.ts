import { UiSchema } from "@effect/ui";
import { Html } from "@effect/ui/html";
import { Schema } from "effect";
import { Tabs } from "@omnisuite/ui/effect/components/tabs";
const entries = [
  { value: "overview", label: "Overview", panel: "12 collections, 3 shared with guests." },
  { value: "members", label: "Members", panel: "8 members and 2 pending invitations." },
  { value: "billing", label: "Billing", panel: "Team plan, renews on 1 January." },
];
const sizes = ["xs", "sm", "default", "md", "lg"] as const;
const Message = UiSchema.TaggedEnum({
  Selected: { size: Schema.String, value: Schema.String },
});
export const tabsDemo = (example: "Default" | "Line" | "Vertical" | "Disabled" | "Sizes") =>
  Html.component({
    name: "TabsDemo",
    model: Schema.Struct({ value: Schema.Record(Schema.String, Schema.String) }),
    message: Message,
  }).make({
    init: () => ({ value: {} }),
    update: {
      Selected: ($, { size, value }) => $.evolve({ value: (all) => ({ ...all, [size]: value }) }),
    },
    view: (h, model) => {
      const draw = (size: (typeof sizes)[number]) =>
        Tabs(h, {
          key: size,
          props: {
            value: model.value[size] ?? "overview",
            tabs: entries.map(({ value }) => ({
              value,
              disabled: example === "Disabled" && value === "billing",
            })),
            orientation: example === "Vertical" ? "vertical" : "horizontal",
          },
          onEmit: { Selected: ({ value }) => Message.Selected({ size, value }) },
          view: (tabs) =>
            tabs
              .root(h.div)
              .class("w-96")
              .children(
                tabs
                  .list(h.div, { variant: example === "Line" ? "line" : "default", size })
                  .attr("aria-label", "Workspace")
                  .children(
                    entries.map(({ value, label }) =>
                      tabs.tab({ element: h.button, value }).children(label),
                    ),
                  ),
                entries.map(({ value, panel }) =>
                  tabs.panel({ element: h.div, value })?.children(panel),
                ),
              ),
        });
      return example === "Sizes"
        ? h.div.class("grid gap-6").children(sizes.map(draw))
        : draw("default");
    },
  });
