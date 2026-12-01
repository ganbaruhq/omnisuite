import { UiSchema } from "@effect/ui";
import { Html } from "@effect/ui/html";
import { Schema } from "effect";
import {
  SegmentedRadioGroup,
  segmentedControl,
} from "@omnisuite/ui/effect/components/segmented-control";
const sizes = ["xs", "sm", "default", "md", "lg"] as const;
const views = [
  { value: "month", label: "Month" },
  { value: "week", label: "Week" },
  { value: "list", label: "List" },
];
const sections = ["Overview", "Activity", "Members"];
const Message = UiSchema.TaggedEnum({
  Picked: { size: Schema.String, value: Schema.String },
});
export const segmented_controlDemo = (example: "Default" | "Disabled" | "Sizes" | "Navigation") =>
  Html.component({
    name: "SegmentedControlDemo",
    model: Schema.Struct({ value: Schema.Record(Schema.String, Schema.String) }),
    message: Message,
  }).make({
    init: () => ({ value: {} }),
    update: {
      Picked: ($, { size, value }) => $.evolve({ value: (all) => ({ ...all, [size]: value }) }),
    },
    view: (h, model) => {
      const draw = (size: (typeof sizes)[number]) =>
        SegmentedRadioGroup(h, {
          key: size,
          props: {
            value: model.value[size] ?? "month",
            items: views.map(({ value }) => ({
              value,
              disabled: example === "Disabled" && value === "list",
            })),
          },
          onEmit: { Picked: ({ value }) => Message.Picked({ size, value }) },
          view: (radio) =>
            radio.control(h, { items: views, size }).attr("aria-label", "Calendar view"),
        });
      if (example === "Sizes") return h.div.class("grid gap-3").children(sizes.map(draw));
      if (example === "Navigation") {
        return segmentedControl
          .root(h.nav)
          .attr("aria-label", "Workspace sections")
          .children(
            sections.map((label, index) =>
              segmentedControl
                .item(h.a)
                .attrs({
                  href: `#${label.toLowerCase()}`,
                  "aria-current": index === 0 ? "page" : undefined,
                })
                .children(label),
            ),
          );
      }
      return draw("default");
    },
  });
