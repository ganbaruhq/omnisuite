import type { Meta, StoryObj } from "@storybook/react-vite";
import { UiSchema } from "@effect/ui";
import { BrowserHost, Html } from "@effect/ui/html";
import { Schema } from "effect";
import { Button } from "@omnisuite/ui/effect/components/button";
import { ToastProvider } from "@omnisuite/ui/effect/components/toast";
import { EffectStory } from "./effect-story";

const types = ["success", "info", "warning", "error", "loading"] as const;

const Message = UiSchema.TaggedEnum({ Requested: { type: Schema.Literals(types) } });

const Triggers = Html.component({
  name: "ToastTriggersStory",
  model: Schema.Struct({ sent: Schema.Number }),
  message: Message,
}).make({
  init: () => ({ sent: 0 }),
  update: {
    Requested: ($, { type }) => {
      const sent = $.model.sent + 1;
      return $.evolve({ sent: () => sent }).send(ToastProvider.kit, {
        _tag: "RequestedAdd",
        toast: {
          id: `story-toast-${sent}`,
          type,
          title: `${type} toast`,
          description: "Sync finished.",
        },
      });
    },
  },
  view: (h) =>
    h.div
      .class("flex flex-wrap gap-3")
      .children(
        types.map((type) =>
          Button(h, { variant: "outline", onPress: Message.Requested({ type }) })
            .key(type)
            .children(type),
        ),
      ),
});

const Toasts = Html.component({
  name: "ToastStory",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    ToastProvider(h, {
      view: (toastProvider) => h.div(Triggers(h, {}), toastProvider.toaster(h)),
    }),
});

const meta = { title: "Effect/Components/Toast" } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const mountToasts = (container: Element) => BrowserHost.mount(Toasts, {}, container);

export const Types: Story = { render: () => <EffectStory mount={mountToasts} /> };
