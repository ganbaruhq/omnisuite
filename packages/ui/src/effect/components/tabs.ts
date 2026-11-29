import type { View } from "@effect/ui";
import { Tabs as KitTabs } from "@effect/ui-kit/Tabs";
import type { ControlSize } from "@omnisuite/ui/lib/recipes/control";
import { controlSizeVars } from "@omnisuite/ui/lib/recipes/control";
import { tabsContentClasses, tabsListVariantClasses } from "@omnisuite/ui/lib/recipes/tabs";
import {
  restyle,
  styleElementPart,
  stylePart,
  styledSlot,
} from "@omnisuite/ui/effect/lib/styled";

export type TabsVariant = keyof typeof tabsListVariantClasses;
export type TabsSize = ControlSize;

// Copies of the recipe's `tabsClasses`, `tabsListClasses` and `tabsTriggerClasses` with Base UI's
// `data-horizontal` and `data-vertical` written as the kit's `data-[orientation=…]`. Tailwind
// reads class names from the source, so the copies can't be derived from the recipe;
// `recipe-copies.test.ts` holds them together.
const rootClasses = "group/tabs flex gap-2 data-[orientation=horizontal]:flex-col";

const listClasses = `${controlSizeVars} group/tabs-list inline-flex w-fit items-center justify-center rounded-lg p-[3px] text-muted-foreground group-data-[orientation=horizontal]/tabs:h-(--control-height) group-data-[orientation=vertical]/tabs:h-fit group-data-[orientation=vertical]/tabs:flex-col data-[variant=line]:rounded-none`;

const triggerClasses =
  "relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center gap-1.5 rounded-md border border-transparent px-(--control-px) py-0.5 text-sm font-medium whitespace-nowrap text-foreground/60 transition-all group-data-[orientation=vertical]/tabs:w-full group-data-[orientation=vertical]/tabs:justify-start group-data-[orientation=vertical]/tabs:py-1 group-data-[size=xs]/tabs-list:text-xs hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 dark:text-muted-foreground dark:hover:text-foreground group-data-[variant=default]/tabs-list:data-active:shadow-sm group-data-[variant=line]/tabs-list:data-active:shadow-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:data-active:bg-transparent dark:group-data-[variant=line]/tabs-list:data-active:border-transparent dark:group-data-[variant=line]/tabs-list:data-active:bg-transparent data-active:bg-background data-active:text-foreground dark:data-active:border-input dark:data-active:bg-input/30 dark:data-active:text-foreground after:absolute after:bg-foreground after:opacity-0 after:transition-opacity group-data-[orientation=horizontal]/tabs:after:inset-x-0 group-data-[orientation=horizontal]/tabs:after:bottom-[-5px] group-data-[orientation=horizontal]/tabs:after:h-0.5 group-data-[orientation=vertical]/tabs:after:inset-y-0 group-data-[orientation=vertical]/tabs:after:-right-1 group-data-[orientation=vertical]/tabs:after:w-0.5 group-data-[variant=line]/tabs-list:data-active:after:opacity-100";

/** The recipe copies above, for the test that holds each to its recipe. */
export const tabsRecipeCopies = { rootClasses, listClasses, triggerClasses };

/**
 * The kit's `Tabs` with our styles. `list` takes the variant and the control size React's
 * `TabsList` does:
 *
 * ```ts
 * Tabs(h, {
 *   props: { value: model.tab, tabs: [{ value: "overview" }, { value: "members" }] },
 *   onEmit: { Selected: ({ value }) => Message.SelectedTab({ value }) },
 *   view: (tabs) =>
 *     tabs.root(h.div).children(
 *       tabs.list(h.div).children(
 *         tabs.tab({ element: h.button, value: "overview" }).children("Overview"),
 *         tabs.tab({ element: h.button, value: "members" }).children("Members"),
 *       ),
 *       tabs.panel({ element: h.div, value: "overview" })?.children("…"),
 *       tabs.panel({ element: h.div, value: "members" })?.children("…"),
 *     ),
 * })
 * ```
 */
export const Tabs = restyle(KitTabs, (tabs) => ({
  ...tabs,
  root: stylePart(tabs.root, "tabs", rootClasses),
  list: <B extends View.PartTarget<"div">>(
    element: B,
    options: { readonly variant?: TabsVariant; readonly size?: TabsSize } = {},
  ): ReturnType<B["attr"]> => {
    const { variant = "default", size = "default" } = options;
    return tabs.list(
      styledSlot(element, "tabs-list", listClasses, tabsListVariantClasses[variant])
        .attr("data-variant", variant)
        .attr("data-size", size),
    ) as ReturnType<B["attr"]>;
  },
  tab: styleElementPart(tabs.tab, "tabs-trigger", triggerClasses),
  panel: styleElementPart(tabs.panel, "tabs-content", tabsContentClasses),
}));
