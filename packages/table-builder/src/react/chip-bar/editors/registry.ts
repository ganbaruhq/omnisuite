import type * as React from "react";
import { DateRangeEditor } from "./date-range-editor.tsx";
import type { FilterKindMap, FilterKindName } from "../../../core/filters/types.ts";
import { OptionsEditor } from "./options-editor.tsx";
import { TextEditor } from "./text-editor.tsx";
import type { EditorProps } from "./types.ts";

/** Every kind's editor. A new kind adds one entry here. */
export const EDITORS: {
  readonly [K in FilterKindName]: React.ComponentType<EditorProps<FilterKindMap[K]>>;
} = {
  dateRange: DateRangeEditor,
  options: OptionsEditor,
  text: TextEditor,
};
