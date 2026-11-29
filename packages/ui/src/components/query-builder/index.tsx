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

import { ShadcnActionElement } from "./ShadcnActionElement";
import { ShadcnNotToggle } from "./ShadcnNotToggle";
import { ShadcnShiftActions } from "./ShadcnShiftActions";
import { ShadcnValueEditor } from "./ShadcnValueEditor";
import { ShadcnValueSelector } from "./ShadcnValueSelector";

export * from "./ShadcnActionElement";
export * from "./ShadcnNotToggle";
export * from "./ShadcnShiftActions";
export * from "./ShadcnValueEditor";
export * from "./ShadcnValueSelector";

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
