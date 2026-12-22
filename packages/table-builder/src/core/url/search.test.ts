import { describe, expect, it } from "vite-plus/test";
import { defineTable } from "../config.ts";
import { initialState } from "../state.ts";
import { setFilter } from "../transitions/filters.ts";
import { parseTableSearch, TABLE_SEARCH_KEYS, toTableSearch } from "./search.ts";

const table = defineTable({
  columns: [],
  filters: [
    { kind: "text", name: "topic", label: "Topic" },
    {
      kind: "options",
      name: "channel",
      label: "Channel",
      options: [
        { value: "email", label: "Email" },
        { value: "sms", label: "SMS" },
      ],
    },
    {
      kind: "options",
      name: "status",
      label: "Status",
      default: ["sent"],
      options: [
        { value: "sent", label: "Sent" },
        { value: "failed", label: "Failed" },
      ],
    },
  ],
});
const cursorTable = defineTable({ ...table, pageBy: "cursor" });

describe("toTableSearch", () => {
  it("writes nothing for a table at its defaults on page 1", () => {
    expect(toTableSearch(table, initialState(table))).toEqual({});
    expect(toTableSearch(cursorTable, initialState(cursorTable))).toEqual({});
  });

  it("writes one filters object keyed by field name, leaving defaults out", () => {
    let state = initialState(table);
    state = setFilter(table, state, "channel", ["sms", "email"]).state;
    state = setFilter(table, state, "topic", "billing").state;
    expect(toTableSearch(table, state)).toEqual({
      filters: { topic: "billing", channel: ["sms", "email"] },
    });
    state = setFilter(table, state, "status", ["failed"]).state;
    expect(toTableSearch(table, state).filters).toEqual({
      topic: "billing",
      channel: ["sms", "email"],
      status: ["failed"],
    });
  });

  it("writes the page past the first, or the cursor", () => {
    expect(
      toTableSearch(table, { ...initialState(table), page: { kind: "page", page: 3, size: 20 } }),
    ).toEqual({ page: 3 });
    expect(
      toTableSearch(cursorTable, {
        ...initialState(cursorTable),
        page: { kind: "cursor", cursor: "abc", size: 20 },
      }),
    ).toEqual({ cursor: "abc" });
  });
});

describe("parseTableSearch", () => {
  it("reads back what toTableSearch wrote", () => {
    let state = initialState(table);
    state = setFilter(table, state, "channel", ["sms"]).state;
    state = setFilter(table, state, "status", ["failed", "sent"]).state;
    state = { ...state, page: { kind: "page", page: 4, size: 20 } };
    expect(parseTableSearch(table, toTableSearch(table, state))).toEqual(state);
  });

  it("drops unknown fields and malformed values, never failing", () => {
    expect(
      parseTableSearch(table, {
        filters: { topic: "  ", channel: ["fax", "sms", "sms"], status: 7, nope: "x" },
        page: "two",
        cursor: "c1",
        activity: "a-1",
      }),
    ).toEqual({
      filters: { channel: ["sms"], status: ["sent"] },
      sort: [],
      page: { kind: "page", page: 1, size: 20 },
    });
  });

  it("ignores a filters value that is not an object", () => {
    for (const filters of ["junk", ["topic"], 3, null, "{not json"]) {
      expect(parseTableSearch(table, { filters }).filters).toEqual({ status: ["sent"] });
    }
  });

  it("accepts filters still JSON-encoded, and a page given as text", () => {
    expect(parseTableSearch(table, { filters: '{"topic":"a"}', page: "2" })).toMatchObject({
      filters: { topic: "a" },
      page: { page: 2 },
    });
  });

  it("drops a page that is not a whole number from 1, and an empty cursor", () => {
    for (const page of [0, -1, 1.5, Number.NaN]) {
      expect(parseTableSearch(table, { page }).page).toEqual({ kind: "page", page: 1, size: 20 });
    }
    expect(parseTableSearch(cursorTable, { cursor: "", page: 3 }).page).toEqual({
      kind: "cursor",
      size: 20,
    });
  });

  it("starts from the defaults when the search is not an object", () => {
    expect(parseTableSearch(table, undefined)).toEqual(initialState(table));
    expect(parseTableSearch(table, "?filters=x")).toEqual(initialState(table));
  });
});

it("names the keys the table owns in the URL", () => {
  expect(TABLE_SEARCH_KEYS).toEqual(expect.arrayContaining(["filters", "page", "cursor"]));
});

it("reads compact filters and rejects damaged links", () => {
  expect(
    parseTableSearch(table, { filters: "(topic~billing~channel~!sms~email)~" }).filters,
  ).toMatchObject({ topic: "billing", channel: ["sms", "email"] });
  for (const filters of ["(topic~billing", "(topic~billing)~junk)~", "{broken", "[]"]) {
    expect(parseTableSearch(table, { filters })).toEqual(initialState(table));
  }
});

it("resolves saved views, keeps paging and expands edited filters", () => {
  const config = { ...table, views: { "123": { filters: { topic: "billing" } } } };
  const saved = parseTableSearch(config, { view: 123, page: 4 });
  expect(saved.filters.topic).toBe("billing");
  expect(toTableSearch(config, saved)).toEqual({ view: "123", page: 4 });
  expect(toTableSearch(config, { ...saved, filters: { ...saved.filters, topic: "new" } })).toEqual({
    filters: { topic: "new" },
    page: 4,
  });
  expect(parseTableSearch(config, { view: "unknown" })).toEqual(initialState(config));
});
