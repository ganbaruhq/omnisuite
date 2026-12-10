import { describe, expect, it } from "vite-plus/test";
import { matchRows, unhandledFields, type FilterAdapter } from "./adapter.ts";
import { defineTable } from "./config.ts";
import { matchers } from "./match.ts";
import { toTableRequest } from "./request.ts";
import { initialState } from "./state.ts";

interface Room {
  readonly name: string;
  readonly site: string;
  readonly kind: string;
}

const ROOMS: readonly Room[] = [
  { name: "Hanoi Main", site: "hn", kind: "class" },
  { name: "Hanoi Lab", site: "hn", kind: "lab" },
  { name: "Saigon Main", site: "sg", kind: "class" },
];

const rooms = defineTable({
  columns: [],
  filters: [
    { kind: "text", name: "q", label: "Search" },
    {
      kind: "options",
      name: "site",
      label: "Site",
      options: [
        { value: "hn", label: "Hanoi" },
        { value: "sg", label: "Saigon" },
      ],
    },
    {
      kind: "options",
      name: "kind",
      label: "Kind",
      options: [
        { value: "class", label: "Classroom" },
        { value: "lab", label: "Lab" },
      ],
    },
  ],
});

type Filters = ReturnType<typeof initialState<typeof rooms>>["filters"];
const requestFor = (filters: Filters) =>
  toTableRequest({ ...initialState(rooms), filters }, new Date("2025-01-01T00:00:00Z"));

describe("matchRows", () => {
  it("keeps the rows the adapter's match accepts", () => {
    const adapter: FilterAdapter<typeof rooms, Room> = {
      match: (row, filters) => matchers.like(row.name, filters.q),
    };
    expect(matchRows(adapter, ROOMS, { q: "main" }).map((row) => row.name)).toEqual([
      "Hanoi Main",
      "Saigon Main",
    ]);
  });

  it("returns the loaded rows themselves when the adapter has no match", () => {
    expect(matchRows({}, ROOMS, { q: "main" })).toBe(ROOMS);
  });
});

describe("unhandledFields", () => {
  it("is empty when request and match between them read every field", () => {
    const adapter: FilterAdapter<typeof rooms, Room> = {
      request: ({ filters }) => ({ site_in: filters.site, kind_in: filters.kind }),
      match: (row, filters) => matchers.like(row.name, filters.q),
    };
    expect(unhandledFields(rooms, adapter, requestFor({}), ROOMS)).toEqual([]);
  });

  it("names each declared field that neither reads", () => {
    const adapter: FilterAdapter<typeof rooms, Room> = {
      request: ({ filters }) => ({ site_in: filters.site }),
    };
    expect(unhandledFields(rooms, adapter, requestFor({}), ROOMS)).toEqual(["q", "kind"]);
  });

  it("counts a field match reads only after an earlier field ruled the row out", () => {
    const adapter: FilterAdapter<typeof rooms, Room> = {
      match: (row, filters) =>
        matchers.like(row.name, filters.q) &&
        matchers.in(row.site, filters.site) &&
        matchers.in(row.kind, filters.kind),
    };
    expect(unhandledFields(rooms, adapter, requestFor({ q: "nowhere" }), ROOMS)).toEqual([]);
  });

  it("does not judge match before any row has loaded", () => {
    const adapter: FilterAdapter<typeof rooms, Room> = {
      match: (row, filters) => matchers.like(row.name, filters.q),
    };
    expect(unhandledFields(rooms, adapter, requestFor({}), [])).toBeUndefined();
  });

  it("counts what an adapter read before it threw", () => {
    const adapter: FilterAdapter<typeof rooms, Room> = {
      request: ({ filters }) => {
        if (filters.site === undefined) throw new Error("site is required");
        return {};
      },
      match: (row, filters) => matchers.like(row.name, filters.q) && filters.kind!.length > 0,
    };
    expect(unhandledFields(rooms, adapter, requestFor({}), ROOMS)).toEqual([]);
  });
});
