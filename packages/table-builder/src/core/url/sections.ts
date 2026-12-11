import { filtersSection } from "./filters-section.ts";
import { pagingSection } from "./paging-section.ts";
import type { UrlSection } from "./section.ts";
import { sortSection } from "./sort-section.ts";

/** Every part of the table's URL state. A new part adds one entry here. */
export const SECTIONS: readonly UrlSection[] = [filtersSection, pagingSection, sortSection];
