import type * as React from "react";
import { EDITORS } from "./editors/registry.ts";
import type { EditorProps } from "./editors/types.ts";

/**
 * The editor popover's class. No padding: every editor's command list and calendar bring their
 * own. An editor whose root is `data-editor-width="fit"` sets its width.
 */
export const editorPopoverClass = "p-0 has-data-[editor-width=fit]:w-auto";

/** The field's own editor, by its kind. */
export function FieldEditor(props: EditorProps) {
  const Editor = EDITORS[props.field.kind] as React.ComponentType<EditorProps>;
  return <Editor {...props} />;
}
