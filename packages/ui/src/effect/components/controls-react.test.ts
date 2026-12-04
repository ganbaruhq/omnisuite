import { createElement as e, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vite-plus/test";
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxInput,
} from "@omnisuite/ui/components/combobox";
import {
  Drawer,
  DrawerBody,
  DrawerFooter,
  DrawerHeader,
  DrawerSwipeHandle,
  DrawerTrigger,
} from "@omnisuite/ui/components/drawer";
import {
  DropdownMenu,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@omnisuite/ui/components/dropdown-menu";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
} from "@omnisuite/ui/components/input-group";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@omnisuite/ui/components/input-otp";
import { Popover, PopoverHeader, PopoverTrigger } from "@omnisuite/ui/components/popover";
import { RadioGroup, RadioGroupItem } from "@omnisuite/ui/components/radio-group";
import { Sheet, SheetFooter, SheetHeader, SheetTrigger } from "@omnisuite/ui/components/sheet";
import { Slider } from "@omnisuite/ui/components/slider";
import { Toggle } from "@omnisuite/ui/components/toggle";
import { ToggleGroup, ToggleGroupItem } from "@omnisuite/ui/components/toggle-group";

// Every element's slot and classes, in document order.
const classes = (html: string) =>
  [...html.matchAll(/<([a-z]+)\s[^>]*>/g)].flatMap(([element, tag]) => {
    const className = /class="([^"]*)"/.exec(element)?.[1];
    const slot =
      /data-omnisuite-slot="([^"]*)"/.exec(element)?.[1] ??
      /data-slot="([^"]*)"/.exec(element)?.[1] ??
      "";
    return className === undefined ? [] : [`${tag}[${slot}]: ${className}`];
  });

it("preserves React class output for the control recipes", () => {
  expect(
    classes(
      renderToStaticMarkup(
        e(
          "div",
          null,
          e(
            Combobox,
            { items: ["Design"], defaultValue: "Design" },
            e(ComboboxInput, { showClear: true }),
          ),
          e(
            Combobox,
            { items: ["Design"], multiple: true, defaultValue: ["Design"] },
            e(
              ComboboxChips,
              null,
              e(ComboboxChip, { value: "Design" }, "Design"),
              e(ComboboxChipsInput),
            ),
          ),
        ),
      ),
    ),
  ).toMatchSnapshot("Combobox");
  expect(
    classes(
      renderToStaticMarkup(
        e(
          InputGroup,
          { size: "sm" },
          e(InputGroupAddon, null, e(InputGroupText, null, "https://")),
          e(InputGroupInput),
          e(InputGroupAddon, { align: "inline-end" }, e(InputGroupButton, null, "Go")),
        ),
      ),
    ),
  ).toMatchSnapshot("InputGroup");
  expect(
    classes(
      renderToStaticMarkup(
        e(InputOTP, {
          maxLength: 2,
          children: e(
            Fragment,
            null,
            e(InputOTPGroup, null, e(InputOTPSlot, { index: 0 })),
            e(InputOTPSeparator),
            e(InputOTPGroup, null, e(InputOTPSlot, { index: 1 })),
          ),
        }),
      ),
    ),
  ).toMatchSnapshot("InputOTP");
  expect(
    classes(
      renderToStaticMarkup(
        e(
          RadioGroup,
          { defaultValue: "a" },
          e(RadioGroupItem, { value: "a" }),
          e(RadioGroupItem, { value: "b" }),
        ),
      ),
    ),
  ).toMatchSnapshot("RadioGroup");
  expect(classes(renderToStaticMarkup(e(Slider, { defaultValue: [25, 75] })))).toMatchSnapshot(
    "Slider",
  );
  expect(
    classes(
      renderToStaticMarkup(
        e(
          "div",
          null,
          ...(["default", "outline"] as const).flatMap((variant) =>
            (["default", "sm", "lg"] as const).map((size) =>
              e(Toggle, { key: `${variant}-${size}`, variant, size }, "Bold"),
            ),
          ),
        ),
      ),
    ),
  ).toMatchSnapshot("Toggle");
  expect(
    classes(
      renderToStaticMarkup(
        e(
          ToggleGroup,
          { variant: "outline", size: "sm", spacing: 0 },
          e(ToggleGroupItem, { value: "a" }, "A"),
          e(ToggleGroupItem, { value: "b" }, "B"),
        ),
      ),
    ),
  ).toMatchSnapshot("ToggleGroup");
  // The popups of these four are drawn in a portal, which a static render leaves out, so only
  // the parts outside it are pinned here.
  expect(
    classes(
      renderToStaticMarkup(
        e(
          "div",
          null,
          e(DropdownMenu, null, e(DropdownMenuTrigger, null, "Open")),
          e(DropdownMenuShortcut, null, "⌘K"),
          e(Popover, null, e(PopoverTrigger, null, "Open")),
          e(PopoverHeader),
          e(Sheet, null, e(SheetTrigger, null, "Open")),
          e(SheetHeader),
          e(SheetFooter),
          e(Drawer, null, e(DrawerTrigger, null, "Open"), e(DrawerSwipeHandle)),
          e(DrawerHeader),
          e(DrawerBody),
          e(DrawerFooter),
        ),
      ),
    ),
  ).toMatchSnapshot("Popup parts outside the portal");
});
