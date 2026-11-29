import type { Meta, StoryObj } from "@storybook/react-vite";
import { UiSchema } from "@effect/ui";
import { BrowserHost, Html } from "@effect/ui/html";
import { Schema } from "effect";
import { Input } from "@omnisuite/ui/effect/components/input";
import { Label } from "@omnisuite/ui/effect/components/label";
import { Textarea } from "@omnisuite/ui/effect/components/textarea";
import { EffectStory } from "./effect-story";

const Message = UiSchema.TaggedEnum({
  UpdatedName: { value: Schema.String },
  UpdatedNotes: { value: Schema.String },
});

const Fields = Html.component({
  name: "InputStory",
  model: Schema.Struct({ name: Schema.String, notes: Schema.String }),
  message: Message,
}).make({
  init: () => ({ name: "", notes: "" }),
  update: {
    UpdatedName: ($, { value }) => $.evolve({ name: () => value }),
    UpdatedNotes: ($, { value }) => $.evolve({ notes: () => value }),
  },
  view: (h, model) =>
    h.div.class("flex w-80 flex-col gap-4").children(
      h.div
        .class("flex flex-col gap-2")
        .children(
          Label(h).attr("for", "effect-input-name").children("Name"),
          Input(h, {
            props: { value: model.name },
            onUpdate: ({ value }) => Message.UpdatedName({ value }),
          }).attrs({ id: "effect-input-name", placeholder: "Design system" }),
        ),
      h.div
        .class("flex flex-col gap-2")
        .children(
          Label(h).attr("for", "effect-input-notes").children("Notes"),
          Textarea(h, {
            value: model.notes,
            onUpdate: ({ value }) => Message.UpdatedNotes({ value }),
          }).attrs({ id: "effect-input-notes", placeholder: "What goes in it?" }),
        ),
      h.p
        .class("text-sm text-muted-foreground")
        .children(`${model.name.length + model.notes.length} characters typed.`),
    ),
});

const meta = { title: "Effect/Components/Input" } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const mountFields = (container: Element) => BrowserHost.mount(Fields, {}, container);

export const InputAndTextarea: Story = { render: () => <EffectStory mount={mountFields} /> };
