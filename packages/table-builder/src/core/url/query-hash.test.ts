import { expect, it } from "vite-plus/test";
import { parseQueryHash, stringifyQueryHash } from "./query-hash.ts";

it("restores nested groups and Unicode from a URL-safe fragment", () => {
  const draft = {
    combinator: "and",
    rules: [{ combinator: "or", rules: [{ field: "name", operator: "=", value: "Đặng 🐾" }] }],
  };
  const hash = stringifyQueryHash(draft);
  expect(hash).toMatch(/^#query=[\w-]+$/);
  expect(parseQueryHash(hash)).toEqual(draft);
  for (const invalid of [
    "#other",
    "#query=!!!",
    "#query=e30",
    "#query=" + btoa('{"combinator":"or","rules":[{}]}'),
  ])
    expect(parseQueryHash(invalid)).toBeUndefined();
});
