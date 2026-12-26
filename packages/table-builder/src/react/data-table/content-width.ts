/**
 * The widths at which the columns at `indexes` show their header and mounted cells on one line.
 * Lifts the widths for one synchronous measurement, so nothing is painted in between.
 */
export function contentWidths(table: HTMLTableElement, indexes: readonly number[]): number[] {
  const heads = table.tHead?.rows[0]?.cells;
  const rows = Array.from(table.tBodies).flatMap((body) => Array.from(body.rows));
  const cells = indexes.flatMap((index) =>
    [heads?.[index], ...rows.map((row) => row.cells[index])].filter(
      // A virtual table's spacer is one cell across every column.
      (cell) => cell !== undefined && cell.colSpan === 1,
    ),
  ) as HTMLElement[];
  const elements = [table, ...cells];
  const before = elements.map((element) => element.style.cssText);
  // A table that is smaller for a moment can pull its scrollers back.
  const scrolled: { element: Element; top: number; left: number }[] = [];
  for (let element = table.parentElement; element; element = element.parentElement) {
    const { scrollTop: top, scrollLeft: left } = element;
    if (top !== 0 || left !== 0) scrolled.push({ element, top, left });
  }
  for (const element of elements) {
    element.style.width = element === table ? "max-content" : "auto";
    element.style.minWidth = "0";
    element.style.maxWidth = "none";
  }
  const widths = indexes.map((index) =>
    Math.ceil(heads?.[index]?.getBoundingClientRect().width ?? 0),
  );
  elements.forEach((element, index) => {
    element.style.cssText = before[index]!;
  });
  for (const { element, top, left } of scrolled) {
    if (element.scrollTop !== top) element.scrollTop = top;
    if (element.scrollLeft !== left) element.scrollLeft = left;
  }
  return widths;
}
