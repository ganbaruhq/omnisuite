import type * as React from "react";
import { EDITORS } from "./editors/registry.ts";
import type { EditorProps } from "./editors/types.ts";

/** The field's own editor, by its kind. */
export function FieldEditor(props: EditorProps) {
  const Editor = EDITORS[props.field.kind] as React.ComponentType<EditorProps>;
  return <Editor {...props} />;
}
