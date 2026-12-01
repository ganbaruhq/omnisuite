import { describe, expect, it } from "vite-plus/test";
import { initialRows, shownPlacementsOf, shownRowsOf, windowedLanes } from "./viewport.js";

const rows = Array.from({ length: 100 }, (_, index) => ({ id: `row-${index}`, lanes: 1 }));
const estimate = (row: { lanes: number }) => row.lanes * 40;
const indexes = (shown: ReturnType<typeof shownRowsOf<(typeof rows)[number]>>) =>
  shown.rows.map(({ index }) => index);

describe("shownRowsOf", () => {
  it("shows every row when rows are not virtual", () => {
    const shown = shownRowsOf(rows, undefined);
    expect(shown.rows).toHaveLength(100);
    expect(shown.skippedAfter).toBe(0);
    expect(shown.rows.every(({ skipped }) => skipped === 0)).toBe(true);
  });

  it("shows the first rows, and keeps the height of the rest, before anything is measured", () => {
    const shown = shownRowsOf(rows, { measured: null, pinned: [], estimate });
    expect(indexes(shown)).toEqual(Array.from({ length: initialRows }, (_, index) => index));
    expect(shown.skippedAfter).toBe((100 - initialRows) * 40);
  });

  it("shows the measured rows where they were measured", () => {
    const measured = {
      total: 4100,
      rows: [
        { index: 10, start: 400, size: 50 },
        { index: 11, start: 450, size: 40 },
      ],
    };
    const shown = shownRowsOf(rows, { measured, pinned: [], estimate });
    expect(shown.rows.map(({ index, skipped }) => ({ index, skipped }))).toEqual([
      { index: 10, skipped: 400 },
      { index: 11, skipped: 0 },
    ]);
    expect(shown.skippedAfter).toBe(4100 - 490);
  });

  it("keeps a pinned row that was not measured, placed by estimate between the others", () => {
    const measured = { total: 4000, rows: [{ index: 10, start: 400, size: 40 }] };
    const shown = shownRowsOf(rows, { measured, pinned: [2, 50], estimate });
    expect(shown.rows.map(({ index, skipped }) => ({ index, skipped }))).toEqual([
      { index: 2, skipped: 80 },
      // From the end of row 2 at 120 to row 10 at 400.
      { index: 10, skipped: 280 },
      // Rows 11 to 49 are left out between them.
      { index: 50, skipped: 39 * 40 },
    ]);
    expect(shown.skippedAfter).toBe(4000 - (440 + 39 * 40 + 40));
  });

  it("leaves out a measured row that is no longer there", () => {
    const measured = { total: 8000, rows: [{ index: 150, start: 6000, size: 40 }] };
    const shown = shownRowsOf(rows, { measured, pinned: [], estimate });
    expect(shown.rows).toEqual([]);
    expect(shown.skippedAfter).toBe(8000);
  });
});

describe("shownPlacementsOf", () => {
  const tall = windowedLanes * 4;
  const placements = Array.from({ length: tall }, (_, lane) => ({ id: `card-${lane}`, lane }));
  // A row that starts 100px down the list, each lane 40px tall.
  const box = { top: 100, size: tall * 40 };
  const lanesOf = (shown: ReturnType<typeof shownPlacementsOf<(typeof placements)[number]>>) =>
    shown.map(({ placement }) => placement.lane);

  it("draws every card of a row with few lanes", () => {
    const few = placements.slice(0, windowedLanes);
    const shown = shownPlacementsOf(
      few,
      windowedLanes,
      { top: 0, size: windowedLanes * 40 },
      { top: 0, bottom: 80 },
      () => false,
    );
    expect(shown).toHaveLength(windowedLanes);
  });

  it("draws every card until the window is known", () => {
    expect(shownPlacementsOf(placements, tall, box, undefined, () => false)).toHaveLength(tall);
    expect(
      shownPlacementsOf(placements, tall, undefined, { top: 0, bottom: 80 }, () => false),
    ).toHaveLength(tall);
  });

  it("draws the cards whose lane is in the window, with their place among them all", () => {
    const shown = shownPlacementsOf(placements, tall, box, { top: 500, bottom: 900 }, () => false);
    expect(lanesOf(shown)).toEqual([10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
    expect(shown.map(({ index }) => index)).toEqual(lanesOf(shown));
  });

  it("keeps a card outside the window that must stay drawn", () => {
    const shown = shownPlacementsOf(
      placements,
      tall,
      box,
      { top: 500, bottom: 580 },
      ({ id }) => id === "card-90",
    );
    expect(lanesOf(shown)).toEqual([10, 11, 12, 90]);
  });
});
