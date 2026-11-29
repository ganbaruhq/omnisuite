import type { View } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import { RadioGroup as KitRadioGroup } from "@effect/ui-kit/RadioGroup";
import type { ControlSize } from "@omnisuite/ui/lib/recipes/control";
import {
  segmentedControlClasses,
  segmentedControlItemClasses,
} from "@omnisuite/ui/lib/recipes/segmented-control";
import { restyle, styledSlot } from "@omnisuite/ui/effect/lib/styled";

export type SegmentedControlSize = ControlSize;

/**
 * The segmented look on any builder, as React's `SegmentedControl` and `SegmentedControlItem`.
 * It has no behaviour of its own: give the styled builder to the part that has the right one.
 *
 * - one value out of a few: a radio group ({@link SegmentedRadioGroup} is that, ready-made)
 * - another URL or route: `segmentedControl.root(h.nav)` around `segmentedControl.item(h.a)`,
 *   the current link `aria-current="page"`
 * - a filter or mode that can be cleared: the kit's `ToggleGroup` parts
 * - content panels: use `Tabs` instead
 *
 * The active item paints its own pill; React's sliding indicator is not drawn here.
 */
export const segmentedControl = {
  root: <B extends View.PartTarget<string>>(
    element: B,
    size: SegmentedControlSize = "default",
  ): ReturnType<B["attr"]> =>
    styledSlot(element, "segmented-control", segmentedControlClasses).attr(
      "data-size",
      size,
    ) as ReturnType<B["attr"]>,
  item: <B>(element: B): B =>
    styledSlot(element, "segmented-control-item", segmentedControlItemClasses),
};

/**
 * A segmented control that picks one value: the kit's `RadioGroup`, arrow keys and form value
 * included, drawn as segments.
 *
 * ```ts
 * SegmentedRadioGroup(h, {
 *   props: { value: model.view, items: views },
 *   onEmit: { Picked: ({ value }) => Message.PickedView({ view: value }) },
 *   view: (radio) => radio.control(h, { items: views }).attr("aria-label", "View"),
 * })
 * ```
 */
export const SegmentedRadioGroup = restyle(KitRadioGroup, (radio) => {
  const root = <B extends View.PartTarget<"div">>(
    element: B,
    size: SegmentedControlSize = "default",
  ): ReturnType<B["attr"]> =>
    radio.root(segmentedControl.root(element, size) as never) as ReturnType<B["attr"]>;
  const item = <
    B extends View.PartTarget<"button"> & {
      readonly key: (key: string) => View.PartTarget<"button">;
    },
  >(options: {
    readonly element: B;
    readonly value: string;
  }) => radio.radio({ element: segmentedControl.item(options.element), value: options.value });
  return {
    ...radio,
    root,
    radio: item,
    /** The surface and one segment for each item. */
    control: <Msg>(
      h: Pick<Html.H<Msg>, "div" | "button">,
      options: {
        readonly items: ReadonlyArray<{ readonly value: string; readonly label: string }>;
        readonly size?: SegmentedControlSize;
      },
    ) =>
      root(h.div, options.size).children(
        options.items.map(({ value, label }) => item({ element: h.button, value }).children(label)),
      ),
  };
});
