import type { Meta, StoryObj } from "@storybook/react-vite";
import { UiSchema } from "@effect/ui";
import { BrowserHost, Html } from "@effect/ui/html";
import { Schema } from "effect";
import { Button } from "@omnisuite/ui/effect/components/button";
import { EffectStory } from "./effect-story";

const variants = ["default", "outline", "secondary", "ghost", "destructive", "link"] as const;
const sizes = ["xs", "sm", "default", "md", "lg"] as const;

const Variants = Html.component({
  name: "ButtonVariantsStory",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    h.div
      .class("flex flex-wrap gap-3")
      .children(variants.map((variant) => Button(h, { variant }).key(variant).children(variant))),
});

const Sizes = Html.component({
  name: "ButtonSizesStory",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    h.div
      .class("flex flex-wrap items-center gap-3")
      .children(sizes.map((size) => Button(h, { size }).key(size).children(size))),
});

const Message = UiSchema.TaggedEnum({ Pressed: {} });

const Counter = Html.component({
  name: "ButtonCounterStory",
  model: Schema.Struct({ count: Schema.Number }),
  message: Message,
}).make({
  init: () => ({ count: 0 }),
  update: { Pressed: ($) => $.evolve({ count: (count) => count + 1 }) },
  view: (h, model) =>
    h.div
      .class("flex items-center gap-3")
      .children(
        Button(h, { onPress: Message.Pressed() }).children(`Pressed ${model.count} times`),
        Button(h, { variant: "outline" }).disabled(true).children("Disabled"),
      ),
});

const meta = { title: "Effect/Components/Button" } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const mountVariants = (container: Element) => BrowserHost.mount(Variants, {}, container);
const mountSizes = (container: Element) => BrowserHost.mount(Sizes, {}, container);
const mountCounter = (container: Element) => BrowserHost.mount(Counter, {}, container);

export const AllVariants: Story = { render: () => <EffectStory mount={mountVariants} /> };
export const AllSizes: Story = { render: () => <EffectStory mount={mountSizes} /> };
export const Pressing: Story = { render: () => <EffectStory mount={mountCounter} /> };
