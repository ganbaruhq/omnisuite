import type { ShiftActionsProps } from "react-querybuilder";

import { Button } from "@omnisuite/ui/components/button";

export function ShadcnShiftActions({
  shiftUp,
  shiftDown,
  shiftUpDisabled,
  shiftDownDisabled,
  disabled,
  className,
  labels,
  titles,
  testID,
  path: _path,
  level: _level,
  context: _context,
  validation: _validation,
  schema: _schema,
  ruleOrGroup: _ruleOrGroup,
}: ShiftActionsProps): React.JSX.Element {
  return (
    <div data-testid={testID} className={className ?? ""}>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        disabled={Boolean(disabled || shiftUpDisabled)}
        onClick={shiftUp}
        title={titles?.shiftUp}
      >
        {labels?.shiftUp}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        disabled={Boolean(disabled || shiftDownDisabled)}
        onClick={shiftDown}
        title={titles?.shiftDown}
      >
        {labels?.shiftDown}
      </Button>
    </div>
  );
}
import type * as React from "react";
