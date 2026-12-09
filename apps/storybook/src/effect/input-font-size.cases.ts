import { composeStories } from "@storybook/react-vite";
import { createElement, type ComponentType } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect } from "vite-plus/test";
import * as comboboxStories from "../react/combobox.stories";
import * as commandStories from "../react/command.stories";
import * as inputGroupStories from "../react/input-group.stories";
import * as inputStories from "../react/input.stories";
import * as nativeSelectStories from "../react/native-select.stories";
import * as selectStories from "../react/select.stories";
import * as textareaStories from "../react/textarea.stories";
import "../styles.css";

const input = composeStories(inputStories);
const textarea = composeStories(textareaStories);
const select = composeStories(selectStories);
const nativeSelect = composeStories(nativeSelectStories);
const combobox = composeStories(comboboxStories);
const command = composeStories(commandStories);
const inputGroup = composeStories(inputGroupStories);

// The box the user types or picks in, then its font size on a fine pointer on a phone-wide
// and on a desktop viewport: Input and Textarea step down from `text-sm` to `text-xs` at
// `md`, the other controls are `text-xs` at every width.
export const inputControls = [
  ["Input", input.Default, '[aria-label="Collection name"]', "14px", "12px"],
  ["Textarea", textarea.Default, '[aria-label="Description"]', "14px", "12px"],
  ["Select trigger", select.Default, '[aria-label="Owner"]', "12px", "12px"],
  ["Native select", nativeSelect.Default, '[aria-label="Owner"]', "12px", "12px"],
  ["Combobox input", combobox.Default, '[aria-label="Owner"]', "14px", "12px"],
  ["Combobox chips input", combobox.Multiple, 'input[aria-label="Owner"]', "12px", "12px"],
  ["Command input", command.Default, '[aria-label="Search commands"]', "12px", "12px"],
  ["Input group input", inputGroup.Default, '[aria-label="Email"]', "14px", "12px"],
  ["Input group textarea", inputGroup.Multiline, '[aria-label="Message"]', "14px", "12px"],
] as const;

export const viewports = [
  ["phone", 390, 844],
  ["desktop", 1280, 900],
] as const;

// Each Sizes story renders xs, sm, default, md and lg in that order.
export const controlSizeScales = [
  ["Input", input.Sizes, '[data-slot="input"]'],
  ["Select trigger", select.Sizes, '[data-slot="select-trigger"]'],
  ["Native select", nativeSelect.Sizes, "select"],
  ["Combobox input", combobox.Sizes, '[data-slot="input-group"]'],
  ["Input group", inputGroup.Sizes, '[data-slot="input-group"]'],
] as const;

export const controlHeights = [24, 28, 32, 36, 40];

// Mounts one composed story per test and returns the elements matching `selector`.
export const useStoryRoot = () => {
  let root: Root | undefined;
  let container: HTMLElement;
  beforeEach(() => {
    container = document.body.appendChild(document.createElement("div"));
    root = createRoot(container);
  });
  afterEach(() => {
    root?.unmount();
    container.remove();
  });
  return async (story: ComponentType, selector: string) => {
    root?.render(createElement(story));
    await expect.poll(() => document.querySelector(selector)).not.toBeNull();
    return [...document.querySelectorAll(selector)];
  };
};

export const fontSize = (element: Element) => getComputedStyle(element).fontSize;
export const height = (element: Element) => element.getBoundingClientRect().height;
