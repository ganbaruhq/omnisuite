import { expect, it } from "vite-plus/test";
import { inputOTPRecipeCopies } from "@omnisuite/ui/effect/components/input-otp";
import { sliderRecipeCopies } from "@omnisuite/ui/effect/components/slider";
import { tabsRecipeCopies } from "@omnisuite/ui/effect/components/tabs";
import { toggleGroupRecipeCopies } from "@omnisuite/ui/effect/components/toggle-group";
import { inputOTPSlotClasses } from "@omnisuite/ui/lib/recipes/input-otp";
import {
  sliderClasses,
  sliderControlClasses,
  sliderRangeClasses,
  sliderTrackClasses,
} from "@omnisuite/ui/lib/recipes/slider";
import { tabsClasses, tabsListClasses, tabsTriggerClasses } from "@omnisuite/ui/lib/recipes/tabs";
import { toggleGroupClasses, toggleGroupItemClasses } from "@omnisuite/ui/lib/recipes/toggle-group";

// Base UI marks a slot `data-active="true"` where the kit marks it `data-focused`.
const focused = (recipe: string) => recipe.replaceAll("data-[active=true]", "data-focused");
// Base UI writes the orientation as `data-horizontal` or `data-vertical`, the kit as
// `data-orientation`.
const oriented = (recipe: string) =>
  recipe.replaceAll(/data-(horizontal|vertical)/g, "data-[orientation=$1]");

// A recipe edit that skips the Effect copy fails here.
it.for([
  ["InputOTP slot", inputOTPRecipeCopies.slotClasses, focused(inputOTPSlotClasses)],
  ["ToggleGroup root", toggleGroupRecipeCopies.rootClasses, oriented(toggleGroupClasses)],
  ["ToggleGroup item", toggleGroupRecipeCopies.itemClasses, oriented(toggleGroupItemClasses)],
  ["Slider root", sliderRecipeCopies.rootClasses, oriented(sliderClasses)],
  ["Slider control", sliderRecipeCopies.controlClasses, oriented(sliderControlClasses)],
  ["Slider track", sliderRecipeCopies.trackClasses, oriented(sliderTrackClasses)],
  ["Slider range", sliderRecipeCopies.rangeClasses, oriented(sliderRangeClasses)],
  ["Tabs root", tabsRecipeCopies.rootClasses, oriented(tabsClasses)],
  ["Tabs list", tabsRecipeCopies.listClasses, oriented(tabsListClasses)],
  ["Tabs trigger", tabsRecipeCopies.triggerClasses, oriented(tabsTriggerClasses)],
] as const)("%s is its recipe with the kit's state selector", ([, copy, recipe]) => {
  expect(copy).toBe(recipe);
});
