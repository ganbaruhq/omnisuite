import type { PageInput } from "@omnisuite/table-builder/core";
import type { PageResult } from "@omnisuite/table-builder/react";
import type { Member, MemberStatus } from "./fixtures";

const FIRST = ["Ada", "Grace", "Alan", "Katherine", "Edsger", "Barbara", "Donald", "Frances"];
const LAST = ["Lovelace", "Hopper", "Turing", "Johnson", "Dijkstra", "Liskov", "Knuth", "Allen"];
const ROLES = ["Owner", "Engineer", "Analyst", "Designer"];
const STATUSES: readonly MemberStatus[] = ["active", "invited", "suspended"];

/** `count` made-up members, the same on every call. */
export const makeMembers = (count: number): readonly Member[] =>
  Array.from({ length: count }, (_, index) => {
    const first = FIRST[index % FIRST.length] ?? "";
    const last = LAST[Math.floor(index / FIRST.length) % LAST.length] ?? "";
    return {
      id: `m${index + 1}`,
      name: `${first} ${last} ${index + 1}`,
      email: `${first.toLowerCase()}.${index + 1}@example.com`,
      role: ROLES[index % ROLES.length] ?? "",
      status: STATUSES[index % STATUSES.length] ?? "active",
      seats: index % 13,
      joined: `2025-${String((index % 12) + 1).padStart(2, "0")}-${String((index % 28) + 1).padStart(2, "0")}`,
    };
  });

export interface MembersPage {
  readonly rows: readonly Member[];
  readonly result: PageResult;
}

/** The row a cursor starts at; an unreadable one starts at the first. */
function offsetOf(cursor: string | undefined): number {
  try {
    const offset = Number(atob(cursor ?? "").split(":")[1]);
    return Number.isInteger(offset) && offset >= 0 ? offset : 0;
  } catch {
    return 0;
  }
}

/**
 * A stand-in for the members API: page/size returns the total, a cursor page returns opaque
 * `previous`/`next` cursors and no count.
 */
export function fetchMembers(members: readonly Member[], page: PageInput): MembersPage {
  if (page.kind === "page") {
    const rows = members.slice((page.page - 1) * page.size, page.page * page.size);
    return {
      rows,
      result: {
        kind: "page",
        rows: rows.length,
        total: members.length,
        totalPages: Math.ceil(members.length / page.size),
      },
    };
  }
  const offset = offsetOf(page.cursor);
  const rows = members.slice(offset, offset + page.size);
  const cursor = (at: number) => btoa(`offset:${at}`);
  return {
    rows,
    result: {
      kind: "cursor",
      rows: rows.length,
      previous: offset > 0 ? cursor(Math.max(0, offset - page.size)) : null,
      next: offset + page.size < members.length ? cursor(offset + page.size) : null,
    },
  };
}
