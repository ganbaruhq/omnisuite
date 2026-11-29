import type { Meta, StoryObj } from "@storybook/react-vite";
import { UiSchema } from "@effect/ui";
import { BrowserHost, Html } from "@effect/ui/html";
import { Schema } from "effect";
import { Checkbox } from "@omnisuite/ui/effect/components/checkbox";
import { Field, FieldContent, FieldGroup } from "@omnisuite/ui/effect/components/field";
import { Switch } from "@omnisuite/ui/effect/components/switch";
import { EffectStory } from "./effect-story";

const Message = UiSchema.TaggedEnum({
  ToggledComments: { checked: Schema.Boolean },
  ToggledNotify: { checked: Schema.Boolean },
});

const Toggles = Html.component({
  name: "TogglesStory",
  model: Schema.Struct({ comments: Schema.Boolean, notify: Schema.Boolean }),
  message: Message,
}).make({
  init: () => ({ comments: true, notify: false }),
  update: {
    ToggledComments: ($, { checked }) => $.evolve({ comments: () => checked }),
    ToggledNotify: ($, { checked }) => $.evolve({ notify: () => checked }),
  },
  view: (h, model) =>
    h.div.class("w-80").children(
      FieldGroup(h).children(
        Field(h, {
          key: "comments",
          props: { described: true },
          view: (field) =>
            field.root(h.div, "horizontal").children(
              FieldContent(h).children(
                field.label(h.label).children("Allow comments"),
                field.description(h.p).children("Members can comment on its pages."),
              ),
              Switch(h, {
                props: { checked: model.comments },
                onToggle: ({ checked }) => Message.ToggledComments({ checked }),
                view: (parts) => parts.box(h, field.control(h.button)),
              }),
            ),
        }),
        Field(h, {
          key: "notify",
          view: (field) =>
            field.root(h.div, "horizontal").children(
              Checkbox(h, {
                props: { checked: model.notify },
                onEmit: { Toggled: ({ checked }) => Message.ToggledNotify({ checked }) },
                view: (checkbox) => checkbox.box(h, field.control(h.button)),
              }),
              field.label(h.label).children("Notify members"),
            ),
        }),
      ),
    ),
});

const meta = { title: "Effect/Components/Checkbox and Switch" } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const mountToggles = (container: Element) => BrowserHost.mount(Toggles, {}, container);

export const InFields: Story = { render: () => <EffectStory mount={mountToggles} /> };
