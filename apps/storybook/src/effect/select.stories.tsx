import type { Meta, StoryObj } from "@storybook/react-vite";
import { UiSchema } from "@effect/ui";
import { BrowserHost, Html } from "@effect/ui/html";
import { Schema } from "effect";
import { Select } from "@omnisuite/ui/effect/components/select";
import { EffectStory } from "./effect-story";

const visibilities = [
  { value: "private", label: "Only me" },
  { value: "team", label: "My team" },
  { value: "public", label: "Everyone" },
] as const;

const Message = UiSchema.TaggedEnum({
  SetOpen: { open: Schema.Boolean },
  Picked: { value: Schema.String },
});

const Visibility = Html.component({
  name: "SelectStory",
  model: Schema.Struct({ open: Schema.Boolean, value: Schema.String }),
  message: Message,
}).make({
  init: () => ({ open: false, value: "team" }),
  update: {
    SetOpen: ($, { open }) => $.evolve({ open: () => open }),
    Picked: ($, { value }) => $.evolve({ value: () => value }),
  },
  view: (h, model) =>
    Select(h, {
      props: { open: model.open, value: model.value, items: visibilities },
      onEmit: {
        RequestedOpen: () => Message.SetOpen({ open: true }),
        RequestedClose: () => Message.SetOpen({ open: false }),
        Picked: ({ value }) => (typeof value === "string" ? Message.Picked({ value }) : undefined),
        Settled: () => undefined,
      },
      view: (select) =>
        h.div.class("flex w-64 flex-col gap-2").children(
          select.label(h.div).children("Visibility"),
          select.control(h).class("w-full"),
          select.content(
            h,
            visibilities.map((visibility) => select.option(h, visibility)),
          ),
        ),
    }),
});

const meta = { title: "Effect/Components/Select" } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const mountVisibility = (container: Element) => BrowserHost.mount(Visibility, {}, container);

export const Default: Story = { render: () => <EffectStory mount={mountVisibility} /> };
