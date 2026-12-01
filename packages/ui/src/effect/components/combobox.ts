import type { View } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import { Combobox as KitCombobox } from "@effect/ui-kit/Combobox";
import * as classes from "@omnisuite/ui/lib/recipes/combobox";
import { inputClasses } from "@omnisuite/ui/lib/recipes/input";
import {
  inputGroupButtonVariants,
  inputGroupClasses,
  inputGroupInputClasses,
} from "@omnisuite/ui/lib/recipes/input-group";
import { buttonVariants } from "@omnisuite/ui/lib/recipes/button";
import type { ControlSize } from "@omnisuite/ui/lib/recipes/control";
import { labelClasses } from "@omnisuite/ui/lib/recipes/label";
import { fieldLabelClasses } from "@omnisuite/ui/lib/recipes/field";
import { Icon } from "@omnisuite/ui/effect/lib/icons";
import { InputGroupAddon } from "@omnisuite/ui/effect/components/input-group";
import {
  exitHeld,
  popoverReset,
  restyle,
  styled,
  stylePart,
  styleElementPart,
} from "@omnisuite/ui/effect/lib/styled";

type Drawing = "div" | "span" | "svg" | "path";

// React's `InputGroupButton` at `icon-xs`: a default-size ghost button that the group's classes
// resize, so the icon inside falls back to the button's `size-4`.
const groupButtonClasses = [
  buttonVariants({ variant: "ghost" }),
  inputGroupButtonVariants({ size: "icon-xs" }),
];

export const Combobox = restyle(
  KitCombobox,
  (combo) => {
    // The classes of React's `InputGroup`, `InputGroupInput` and `InputGroupButton`, from the
    // same recipes, so the ring shows only while the input itself is focus-visible.
    const inputGroup = stylePart(combo.inputGroup, "input-group", ...inputGroupClasses, "w-auto");
    const input = stylePart(
      combo.input,
      "input-group-control",
      inputClasses,
      ...inputGroupInputClasses,
    );
    // In the control the toggle button takes the group button's slot, as React's does.
    const controlTrigger = stylePart(
      combo.trigger,
      "input-group-button",
      ...groupButtonClasses,
      classes.comboboxTriggerButtonClasses,
    );
    const trigger = stylePart(
      combo.trigger,
      "combobox-trigger",
      classes.comboboxTriggerClasses,
      classes.comboboxTriggerButtonClasses,
    );
    const positioner = stylePart(
      combo.positioner,
      "combobox-positioner",
      popoverReset,
      classes.comboboxPositionerClasses,
    );
    const popup = stylePart(
      combo.popup,
      "combobox-content",
      classes.comboboxContentClasses,
      "max-h-(--available-height,24rem)",
      exitHeld,
    );
    const list = stylePart(combo.list, "combobox-list", classes.comboboxListClasses);
    const item = styleElementPart(combo.item, "combobox-item", classes.comboboxItemClasses);
    const itemIndicator = styleElementPart(
      combo.itemIndicator,
      "combobox-item-indicator",
      classes.comboboxItemIndicatorClasses,
    );
    const clear = styleElementPart(combo.clear, "combobox-clear", ...groupButtonClasses);
    // Set once the view draws `chips`, as the kit's own `chipsDrawn`. React marks the popup with
    // `data-chips` when it is anchored to the chips, which narrows its minimum width. `content`
    // reads it when called, so a view draws its chips first, as the document orders them.
    let chipsDrawn = false;
    const styledChips = stylePart(combo.chips, "combobox-chips", classes.comboboxChipsClasses);
    const chips = Object.assign((...args: Parameters<typeof styledChips>) => {
      chipsDrawn = true;
      return styledChips(...args);
    }, styledChips) as typeof styledChips;
    const chip = styleElementPart(combo.chip, "combobox-chip", classes.comboboxChipClasses);
    const chipRemove = styleElementPart(
      combo.chipRemove,
      "combobox-chip-remove",
      buttonVariants({ variant: "ghost", size: "icon-xs" }),
      classes.comboboxChipRemoveClasses,
    );
    // The kit keeps this live region mounted and sets `data-empty` on the popup, so the recipe's
    // `hidden` and `group-data-empty/combobox-content:flex` show it only for an empty list.
    const empty = stylePart(combo.empty, "combobox-empty", classes.comboboxEmptyClasses);
    return {
      ...combo,
      label: stylePart(combo.label, "combobox-field-label", labelClasses, ...fieldLabelClasses),
      value: stylePart(combo.value, "combobox-value"),
      inputGroup,
      input,
      trigger,
      icon: stylePart(combo.icon, "combobox-icon", classes.comboboxTriggerIconClasses),
      clear,
      positioner,
      popup,
      list,
      item,
      itemIndicator,
      empty,
      group: styleElementPart(combo.group, "combobox-group"),
      groupLabel: styleElementPart(
        combo.groupLabel,
        "combobox-label",
        classes.comboboxLabelClasses,
      ),
      separator: stylePart(combo.separator, "combobox-separator", classes.comboboxSeparatorClasses),
      chips,
      chip,
      chipRemove,
      chipsInput: stylePart(combo.input, "combobox-chip-input", classes.comboboxChipInputClasses),
      /** Input, toggle button and optional clear button, as React's ComboboxInput. */
      control: <Msg>(
        h: Pick<Html.H<Msg>, Drawing | "input" | "button">,
        options: {
          readonly label: string;
          readonly element?: ReturnType<Html.H<Msg>["input"]["attr"]>;
          readonly size?: ControlSize;
          readonly showTrigger?: boolean;
          readonly showClear?: boolean;
        },
      ) =>
        inputGroup(h.div)
          .attr("data-size", options.size ?? "default")
          .children(
            // The size is the group's, so the input keeps React's `data-size="default"`.
            input(options.element ?? h.input).attrs({
              "aria-label": options.label,
              "data-size": "default",
            }),
            InputGroupAddon(h, { align: "inline-end" }).children(
              options.showTrigger === false
                ? undefined
                : controlTrigger(h.button)
                    .attrs({
                      "data-size": "icon-xs",
                      "aria-label": `Show ${options.label} options`,
                    })
                    // The kit's `icon` part is a `<span>`; React styles the `<svg>` itself.
                    .children(styled(Icon(h, "chevron-down"), classes.comboboxTriggerIconClasses)),
              options.showClear
                ? clear({ element: h.button })
                    ?.attrs({ "data-size": "icon-xs", "aria-label": `Clear ${options.label}` })
                    .children(styled(Icon(h, "x"), "pointer-events-none"))
                : undefined,
            ),
          ),
      content: <Msg, C extends View.Children<Msg>>(h: Pick<Html.H<Msg>, Drawing>, children: C) =>
        positioner(h.div).children(
          popup(h.div.attr("data-chips", String(chipsDrawn))).children(
            list(h.div).children(children),
            empty(h.div)?.children("No results found."),
          ),
        ),
      option: <Msg>(
        h: Pick<Html.H<Msg>, Drawing>,
        option: { readonly value: string; readonly label: string },
      ) =>
        item({ element: h.div, value: option.value }).children(
          option.label,
          itemIndicator({ element: h.span, value: option.value })?.children(Icon(h, "check")),
        ),
      chipWithRemove: <Msg>(
        h: Pick<Html.H<Msg>, Drawing | "button">,
        option: { readonly value: string; readonly label: string },
      ) =>
        chip({ element: h.div, value: option.value }).children(
          option.label,
          chipRemove({ element: h.button, value: option.value })
            .attrs({ "data-size": "icon-xs", "aria-label": `Remove ${option.label}` })
            .children(styled(Icon(h, "x"), "pointer-events-none")),
        ),
    };
  },
  { sideOffset: 6, align: "start" },
);
