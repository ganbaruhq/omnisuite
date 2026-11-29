import type { Meta, StoryObj } from "@storybook/react-vite";
import { UiSchema } from "@effect/ui";
import { BrowserHost, Html } from "@effect/ui/html";
import { Schema } from "effect";
import { Button } from "@omnisuite/ui/effect/components/button";
import { Dialog } from "@omnisuite/ui/effect/components/dialog";
import { Tooltip } from "@omnisuite/ui/effect/components/tooltip";
import { EffectStory } from "./effect-story";

const Message = UiSchema.TaggedEnum({ SetOpen: { open: Schema.Boolean } });

const Confirm = Html.component({
  name: "DialogStory",
  model: Schema.Struct({ open: Schema.Boolean }),
  message: Message,
}).make({
  init: () => ({ open: false }),
  update: { SetOpen: ($, { open }) => $.evolve({ open: () => open }) },
  view: (h, model) =>
    Dialog(h, {
      props: { open: model.open },
      onEmit: {
        RequestedOpen: () => Message.SetOpen({ open: true }),
        RequestedClose: () => Message.SetOpen({ open: false }),
        Settled: () => undefined,
      },
      view: (dialog) =>
        h.div(
          dialog.trigger(Button(h, { variant: "outline" })).children("Archive collection"),
          dialog.content(h, [
            dialog
              .header(h.div)
              .children(
                dialog.title(h.h2).children("Archive this collection?"),
                dialog.description(h.p).children("Its pages stay readable but cannot be edited."),
              ),
            dialog
              .footer(h.div)
              .children(
                dialog.close(Button(h, { variant: "outline" })).children("Cancel"),
                dialog.close(Button(h)).children("Archive"),
              ),
          ]),
        ),
    }),
});

const Hint = Html.component({
  name: "TooltipStory",
  model: Schema.Struct({ open: Schema.Boolean }),
  message: Message,
}).make({
  init: () => ({ open: false }),
  update: { SetOpen: ($, { open }) => $.evolve({ open: () => open }) },
  view: (h, model) =>
    Tooltip(h, {
      props: { open: model.open },
      onEmit: {
        RequestedOpen: () => Message.SetOpen({ open: true }),
        RequestedClose: () => Message.SetOpen({ open: false }),
      },
      view: (tooltip) =>
        h.div(
          tooltip.trigger(Button(h, { variant: "outline" })).children("Hover or focus me"),
          tooltip.content(h, ["Group pages under one name"]),
        ),
    }),
});

const meta = { title: "Effect/Components/Overlays" } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const mountConfirm = (container: Element) => BrowserHost.mount(Confirm, {}, container);
const mountHint = (container: Element) => BrowserHost.mount(Hint, {}, container);

export const DialogExample: Story = {
  name: "Dialog",
  render: () => <EffectStory mount={mountConfirm} />,
};
export const TooltipExample: Story = {
  name: "Tooltip",
  render: () => <EffectStory mount={mountHint} />,
};
