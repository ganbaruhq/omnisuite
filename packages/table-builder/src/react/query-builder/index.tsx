import {
  IconArrowsSplit,
  IconChevronDown,
  IconChevronUp,
  IconCopy,
  IconLock,
  IconLockOpen,
  IconPlus,
  IconX,
} from "@tabler/icons-react";
import type {
  ControlElementsProp,
  FullField,
  QueryBuilderContextProvider,
  Translations,
} from "react-querybuilder";
import { getCompatContextProvider } from "react-querybuilder";

import { ShadcnActionElement } from "./ShadcnActionElement.tsx";
import { ShadcnNotToggle } from "./ShadcnNotToggle.tsx";
import { ShadcnShiftActions } from "./ShadcnShiftActions.tsx";
import { ShadcnValueEditor } from "./ShadcnValueEditor.tsx";
import { ShadcnValueSelector } from "./ShadcnValueSelector.tsx";

export * from "./ShadcnActionElement.tsx";
export * from "./ShadcnNotToggle.tsx";
export * from "./ShadcnShiftActions.tsx";
export * from "./ShadcnValueEditor.tsx";
export * from "./ShadcnValueSelector.tsx";

export const shadcnControlElements: ControlElementsProp<FullField, string> = {
  actionElement: ShadcnActionElement,
  notToggle: ShadcnNotToggle,
  shiftActions: ShadcnShiftActions,
  valueEditor: ShadcnValueEditor,
  valueSelector: ShadcnValueSelector,
};

// Icons instead of the library's text glyphs ("+ Rule", "⧉", "⨯", "˄"), which
// render at the font's size and baseline rather than the icon grid. The titles
// stay the library defaults and become the accessible names of icon-only actions.
export const shadcnTranslations: Partial<Translations> = {
  addRule: {
    label: (
      <>
        <IconPlus data-icon="inline-start" aria-hidden />
        Rule
      </>
    ),
  },
  addGroup: {
    label: (
      <>
        <IconPlus data-icon="inline-start" aria-hidden />
        Group
      </>
    ),
  },
  removeRule: { label: <IconX aria-hidden /> },
  removeGroup: { label: <IconX aria-hidden /> },
  cloneRule: { label: <IconCopy aria-hidden /> },
  cloneRuleGroup: { label: <IconCopy aria-hidden /> },
  ungroupRuleGroup: { label: <IconArrowsSplit aria-hidden /> },
  lockRule: { label: <IconLockOpen aria-hidden /> },
  lockGroup: { label: <IconLockOpen aria-hidden /> },
  lockRuleDisabled: { label: <IconLock aria-hidden /> },
  lockGroupDisabled: { label: <IconLock aria-hidden /> },
  shiftActionUp: { label: <IconChevronUp aria-hidden /> },
  shiftActionDown: { label: <IconChevronDown aria-hidden /> },
};

export const QueryBuilderShadcn: QueryBuilderContextProvider = getCompatContextProvider({
  controlElements: shadcnControlElements,
  translations: shadcnTranslations,
});
