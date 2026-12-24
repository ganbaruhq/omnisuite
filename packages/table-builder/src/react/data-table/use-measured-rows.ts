import * as React from "react";

/**
 * Measures the mounted rows again when `signature` changes, for a virtualizer that only measures
 * a row as it mounts.
 */
export function useMeasuredRows(
  root: React.RefObject<HTMLElement | null>,
  measureRow: ((row: HTMLTableRowElement | null) => void) | undefined,
  signature: string,
) {
  const measured = React.useRef(signature);
  React.useLayoutEffect(() => {
    if (measured.current === signature) return;
    measured.current = signature;
    if (!measureRow) return;
    root.current
      ?.querySelectorAll<HTMLTableRowElement>("tbody > tr[data-index]")
      .forEach((row) => measureRow(row));
  }, [root, measureRow, signature]);
}
