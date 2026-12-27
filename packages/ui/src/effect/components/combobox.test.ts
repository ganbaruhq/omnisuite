import { UiSchema } from "@effect/ui";
import { Html, HtmlServer } from "@effect/ui/html";
import { HtmlLocator, HtmlScene } from "@effect/ui/html/testing";
import { Effect, Schema } from "effect";
import { createElement as e } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vite-plus/test";
import { Combobox } from "@omnisuite/ui/effect/components/combobox";
import {
  Combobox as ReactCombobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxInput,
} from "@omnisuite/ui/components/combobox";
import { comboboxEmptyClasses } from "@omnisuite/ui/lib/recipes/combobox";
import { controlTouchTextClasses } from "@omnisuite/ui/lib/recipes/control";

const Message = UiSchema.TaggedEnum({
  Opened: { open: Schema.Boolean },
  Typed: { inputValue: Schema.String },
  Picked: { value: Schema.Union([Schema.String, Schema.Array(Schema.String), Schema.Null]) },
  Highlighted: { value: Schema.NullOr(Schema.String) },
  Settled: { open: Schema.Boolean },
});
const items = [
  { value: "design", label: "Design" },
  { value: "engineering", label: "Engineering" },
  { value: "archived", label: "Archived", disabled: true },
];
const Example = Html.component({
  name: "ComboboxExample",
  model: Schema.Struct({
    open: Schema.Boolean,
    inputValue: Schema.String,
    value: Schema.Union([Schema.String, Schema.Array(Schema.String), Schema.Null]),
    highlighted: Schema.NullOr(Schema.String),
    settled: Schema.Boolean,
  }),
  message: Message,
}).make({
  init: () => ({ open: false, inputValue: "", value: null, highlighted: null, settled: false }),
  update: {
    Opened: ($, { open }) => $.evolve({ open: () => open }),
    Typed: ($, { inputValue }) => $.evolve({ inputValue: () => inputValue }),
    Picked: ($, { value }) => $.evolve({ value: () => value }),
    Highlighted: ($, { value }) => $.evolve({ highlighted: () => value }),
    Settled: ($, { open }) => $.evolve({ settled: () => open }),
  },
  view: (h, model) =>
    h.div(
      Combobox(h, {
        props: {
          open: model.open,
          inputValue: model.inputValue,
          value: model.value,
          items,
          filter: "none",
        },
        onEmit: {
          RequestedOpen: () => Message.Opened({ open: true }),
          RequestedClose: () => Message.Opened({ open: false }),
          RequestedInputValue: Message.Typed,
          Picked: Message.Picked,
          Highlighted: Message.Highlighted,
          Settled: Message.Settled,
        },
        view: (combo) =>
          h.div(
            combo.control(h, { label: "Team" }),
            combo.content(
              h,
              combo.items.map((item) => combo.option(h, item)),
            ),
          ),
      }),
      h.output.attr("aria-label", "Events").children(`${model.highlighted} / ${model.settled}`),
    ),
});

const Disabled = Html.component({
  name: "DisabledCombobox",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    Combobox(h, {
      props: { open: false, inputValue: "Design", value: "design", items, disabled: true },
      onEmit: {
        RequestedOpen: () => undefined,
        RequestedClose: () => undefined,
        RequestedInputValue: () => undefined,
        Picked: () => undefined,
        Highlighted: () => undefined,
        Settled: () => undefined,
      },
      view: (combo) => combo.control(h, { label: "Disabled team" }),
    }),
});

it("Combobox disables both input and trigger while keeping their visual state", () =>
  Effect.runPromise(
    Effect.scoped(
      Effect.gen(function* () {
        const scene = yield* HtmlScene.make(Disabled, {});
        const input = HtmlLocator.role("combobox", { name: "Disabled team" });
        scene
          .expect(input)
          .toHaveAttribute("disabled", "")
          .expect(input)
          .toHaveAttribute("data-disabled", "")
          .expect(input)
          .toHaveAttribute("class", /disabled:text-muted-foreground/)
          .expect(HtmlLocator.role("button", { name: "Show Disabled team options" }))
          .toHaveAttribute("disabled", "");
      }),
    ),
  ));

it("Combobox maps all onEmit events and renders selected, highlighted and disabled options with ARIA", () =>
  Effect.runPromise(
    Effect.scoped(
      Effect.gen(function* () {
        const scene = yield* HtmlScene.make(Example, {});
        const input = HtmlLocator.role("combobox", { name: "Team" });
        const design = HtmlLocator.role("option", { name: "Design" });
        scene
          .expect(input)
          .toHaveAttribute("aria-expanded", "false")
          .childEmit(Combobox.kit, { _tag: "RequestedOpen", reason: "input-press" })
          .expect(input)
          .toHaveAttribute("aria-expanded", "true")
          .expect(design)
          .toHaveAttribute("data-slot", "combobox-item")
          .expect(design)
          .toHaveAttribute("class", /data-highlighted:bg-accent/)
          .expect(HtmlLocator.role("option", { name: "Archived" }))
          .toHaveAttribute("aria-disabled", "true")
          .childEmit(Combobox.kit, {
            _tag: "RequestedInputValue",
            inputValue: "Design",
            reason: "input-change",
          })
          .expect(input)
          .toHaveValue("Design")
          .childEmit(Combobox.kit, { _tag: "Picked", value: "design", reason: "item-press" })
          .expect(design)
          .toHaveAttribute("aria-selected", "true")
          .expect(design)
          .toHaveAttribute("data-selected", "")
          .childEmit(Combobox.kit, {
            _tag: "Highlighted",
            value: "design",
            index: 0,
            reason: "keyboard",
          })
          .childEmit(Combobox.kit, { _tag: "Settled", open: true })
          .expect(HtmlLocator.role("status", { name: "Events" }))
          .toHaveText("design / true")
          .childEmit(Combobox.kit, { _tag: "RequestedClose", reason: "escape-key" })
          .expect(input)
          .toHaveAttribute("aria-expanded", "false");
      }),
    ),
  ));

const silent = {
  RequestedOpen: () => undefined,
  RequestedClose: () => undefined,
  RequestedInputValue: () => undefined,
  Picked: () => undefined,
  Highlighted: () => undefined,
  Settled: () => undefined,
};

// React's inputs alone switch to 16px text on a touch screen; Effect UI has not caught up yet.
const reactOnlyClasses = new Set(controlTouchTextClasses.split(" "));

// Every styled element in document order: its tag, the data attributes the recipes select on, and
// its classes. The classes are sorted, as the two libraries merge the same ones in another order.
const styledElements = (html: string) =>
  [...html.matchAll(/<([a-z]+)\s[^>]*>/g)].flatMap(([element, tag]) => {
    const attr = (name: string) => new RegExp(` ${name}="([^"]*)"`).exec(element)?.[1];
    const className = attr("class")
      ?.replaceAll("&#x27;", "'")
      .replaceAll("&gt;", ">")
      .replaceAll("&amp;", "&");
    if (className === undefined) return [];
    const data = ["data-slot", "data-align", "data-size", "data-chips"]
      .map(
        (name) =>
          `${name}=${name === "data-slot" ? (attr("data-omnisuite-slot") ?? attr(name)) : attr(name)}`,
      )
      .join(" ");
    const classes = className.split(" ").filter((name) => !reactOnlyClasses.has(name));
    return [`${tag} ${data}: ${classes.toSorted().join(" ")}`];
  });

it.for(
  (["xs", "sm", "default", "md", "lg"] as const).flatMap((size) => [
    { size, showClear: false, showTrigger: true },
    { size, showClear: true, showTrigger: true },
    { size, showClear: true, showTrigger: false },
  ]),
)("Combobox control matches React's ComboboxInput: %j", async (options) => {
  const Sample = Html.component({
    name: "ComboboxControl",
    model: Schema.Struct({}),
    message: Schema.Never,
  }).make({
    init: () => ({}),
    update: ($) => $.model,
    view: (h) =>
      Combobox(h, {
        props: { open: false, inputValue: "Design", value: "design", items },
        onEmit: silent,
        view: (combo) => combo.control(h, { label: "Team", ...options }),
      }),
  });
  const { html } = await Effect.runPromise(HtmlServer.renderToHtml(Sample, {}));
  const react = renderToStaticMarkup(
    e(
      ReactCombobox,
      { items: ["Design"], defaultValue: "Design" },
      e(ComboboxInput, { "aria-label": "Team", ...options }),
    ),
  );
  expect(styledElements(html)).toEqual(styledElements(react));
  expect(styledElements(html)).toHaveLength(
    3 + (options.showTrigger ? 2 : 0) + (options.showClear ? 2 : 0),
  );
});

const Chips = Html.component({
  name: "ComboboxChips",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    Combobox(h, {
      props: { open: true, inputValue: "", value: ["design"], multiple: true, items },
      onEmit: silent,
      view: (combo) =>
        h.div(
          combo.chips(h.div).children(
            combo.selectedItems.map((item) => combo.chipWithRemove(h, item)),
            combo.chipsInput(h.input).attr("aria-label", "Team"),
          ),
          combo.content(
            h,
            combo.items.map((item) => combo.option(h, item)),
          ),
        ),
    }),
});

it("Combobox chips match React's and mark the popup with data-chips", async () => {
  const { html } = await Effect.runPromise(HtmlServer.renderToHtml(Chips, {}));
  const react = renderToStaticMarkup(
    e(
      ReactCombobox,
      { items: ["Design"], multiple: true, defaultValue: ["Design"] },
      e(ComboboxChips, null, e(ComboboxChip, { value: "Design" }, "Design"), e(ComboboxChipsInput)),
    ),
  );
  // React draws the popup in a portal, which a static render leaves out.
  const [chips, popup] = html.split('data-slot="combobox-positioner"');
  expect(styledElements(chips!)).toEqual(styledElements(react));
  expect(styledElements(chips!)).toHaveLength(5);
  expect(/<div[^>]* data-slot="combobox-content"[^>]*>/.exec(popup!)?.[0]).toContain(
    'data-chips="true"',
  );
});

it.for([
  { inputValue: "", empty: false },
  { inputValue: "Nothing", empty: true },
])("Combobox shows its empty state only for an empty list: %j", async ({ inputValue, empty }) => {
  const Sample = Html.component({
    name: "ComboboxEmpty",
    model: Schema.Struct({}),
    message: Schema.Never,
  }).make({
    init: () => ({}),
    update: ($) => $.model,
    view: (h) =>
      Combobox(h, {
        props: { open: true, inputValue, value: null, items },
        onEmit: silent,
        view: (combo) =>
          h.div(
            combo.control(h, { label: "Team" }),
            combo.content(
              h,
              combo.items.map((item) => combo.option(h, item)),
            ),
          ),
      }),
  });
  const { html } = await Effect.runPromise(HtmlServer.renderToHtml(Sample, {}));
  const popup = /<div[^>]* data-slot="combobox-content"[^>]*>/.exec(html)![0];
  // The recipe hides the message until the popup carries `data-empty`.
  expect(/ data-empty[ >]/.test(popup)).toBe(empty);
  expect(popup).toContain('data-chips="false"');
  expect(html).toContain(
    `class="${comboboxEmptyClasses}">${empty ? "No results found." : ""}</div>`,
  );
});
