import { UiSchema } from "@effect/ui";
import { Html } from "@effect/ui/html";
import { HtmlLocator, HtmlScene } from "@effect/ui/html/testing";
import { Effect, Schema } from "effect";
import { it } from "vite-plus/test";
import {
  SegmentedRadioGroup,
  segmentedControl,
} from "@omnisuite/ui/effect/components/segmented-control";

const Message = UiSchema.TaggedEnum({ Picked: { value: Schema.String } });
const items = [
  { value: "month", label: "Month" },
  { value: "week", label: "Week" },
  { value: "list", label: "List", disabled: true },
];
const Example = Html.component({
  name: "SegmentedExample",
  model: Schema.Struct({ value: Schema.String }),
  message: Message,
}).make({
  init: () => ({ value: "month" }),
  update: { Picked: ($, { value }) => $.evolve({ value: () => value }) },
  view: (h, model) =>
    h.div.children(
      SegmentedRadioGroup(h, {
        props: { value: model.value, items },
        onEmit: { Picked: ({ value }) => Message.Picked({ value }) },
        view: (radio) =>
          radio.control(h, { items, size: "sm" }).class("gap-4").attr("aria-label", "View"),
      }),
      segmentedControl
        .root(h.nav)
        .attr("aria-label", "Sections")
        .children(
          segmentedControl.item(h.a).attrs({ href: "/overview", "aria-current": "page" }),
        ),
    ),
});

it("SegmentedRadioGroup maps Picked to the checked radio, and the look goes on any builder", () =>
  Effect.runPromise(
    Effect.scoped(
      Effect.gen(function* () {
        const scene = yield* HtmlScene.make(Example, {});
        const group = HtmlLocator.role("radiogroup", { name: "View" });
        const week = HtmlLocator.role("radio", { name: "Week" });
        scene
          .expect(group)
          .toHaveAttribute("data-slot", "segmented-control")
          .expect(group)
          .toHaveAttribute("data-size", "sm")
          .expect(group)
          .toHaveAttribute("class", /gap-4/)
          .expect(week)
          .toHaveAttribute("aria-checked", "false")
          .expect(week)
          .toHaveAttribute("data-slot", "segmented-control-item")
          .expect(week)
          .toHaveAttribute("class", /px-\(--control-px\)/)
          .childEmit(SegmentedRadioGroup.kit, { _tag: "Picked", value: "week" })
          .expect(week)
          .toHaveAttribute("aria-checked", "true")
          .expect(week)
          .toHaveAttribute("data-checked", "")
          .expect(HtmlLocator.role("radio", { name: "List" }))
          .toHaveAttribute("data-disabled", "")
          .expect(HtmlLocator.role("navigation", { name: "Sections" }))
          .toHaveAttribute("data-slot", "segmented-control")
          .expect(HtmlLocator.role("navigation", { name: "Sections" }))
          .toHaveAttribute("data-size", "default");
      }),
    ),
  ));
