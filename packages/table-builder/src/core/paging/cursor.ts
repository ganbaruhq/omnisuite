import type { PageInput } from "../paging.ts";

/** A cursor from the API or the URL, or `undefined` for none (null or empty). */
export const cursorOf = (cursor: string | null | undefined): string | undefined =>
  cursor === null || cursor === undefined || cursor === "" ? undefined : cursor;

/** A cursor page; no cursor is the first page. */
export const cursorPage = (size: number, cursor: string | undefined): PageInput =>
  cursor === undefined ? { kind: "cursor", size } : { kind: "cursor", cursor, size };
