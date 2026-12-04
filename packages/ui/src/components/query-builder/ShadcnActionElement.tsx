import * as React from "react";
import type { ActionProps } from "react-querybuilder";

import { Button } from "@omnisuite/ui/components/button";

export type ShadcnActionProps = Omit<ActionProps, "handleOnClick"> & {
  handleOnClick: ActionProps["handleOnClick"];
};

export function ShadcnActionElement({
  className,
  handleOnClick,
  label,
  title,
  disabled,
  disabledTranslation,
  testID,
  rules: _rules,
  ruleOrGroup: _ruleOrGroup,
  path: _path,
  level: _level,
  context: _context,
  validation: _validation,
  schema: _schema,
  ...props
}: ShadcnActionProps): React.JSX.Element {
  const locked = Boolean(disabledTranslation && disabled);
  const currentLabel = locked ? disabledTranslation?.label : label;
  const currentTitle = locked ? disabledTranslation?.title : title;
  // Row actions (remove, clone, ungroup, lock) are quiet square icon buttons so
  // the selects and the value editor stay the heaviest things in a rule row.
  // A caller's text label (via `translations`) keeps the regular button shape.
  const iconOnly =
    ROW_ACTION.test(className ?? "") &&
    (typeof currentLabel !== "string" || currentLabel.length <= 2);

  return (
    <Button
      {...props}
      data-testid={testID}
      type="button"
      variant={iconOnly ? "ghost" : "outline"}
      size={iconOnly ? "icon" : "default"}
      className={className ?? ""}
      title={currentTitle}
      aria-label={iconOnly ? currentTitle : undefined}
      disabled={Boolean(disabled && !disabledTranslation)}
      onClick={(event: React.MouseEvent) => handleOnClick(event)}
    >
      {currentLabel}
    </Button>
  );
}

const ROW_ACTION = /-(remove|clone(Rule|Group)|ungroup|lock)(\s|$)/;
