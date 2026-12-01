import type { TimelineWindow } from "@omnisuite/calendar-core";
import { describe, expect, it } from "vite-plus/test";
import { createResourceQueries, type ResourcePage } from "./resource-queries.ts";
import { createWindowQueries } from "./window-queries.ts";

const window: TimelineWindow = {
  key: "october",
  range: { start: "2026-10-26T00:00:00Z", end: "2026-11-02T00:00:00Z" },
  timeZone: "UTC",
  resourceScope: ["bed-1"],
};
const stay = { id: "stay-1", title: "Ada" };
const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

/** A fetch whose answer the test gives, so that what happens while it is pending can be read. */
const deferred = <T>() => {
  const calls: { resolve: (value: T) => void; reject: (error: unknown) => void }[] = [];
  const signals: AbortSignal[] = [];
  const fetch = (signal?: AbortSignal) =>
    new Promise<T>((resolve, reject) => {
      calls.push({ resolve, reject });
      if (signal) signals.push(signal);
    });
  return { calls, signals, fetch };
};

describe("createWindowQueries", () => {
  it("reports a window as pending, then loaded with its events", async () => {
    const server = deferred<readonly (typeof stay)[]>();
    const queries = createWindowQueries((_, signal) => server.fetch(signal));
    queries.observe(window, { retry: false });
    expect(queries.getSnapshot().coverage).toEqual({ october: { status: "pending" } });
    server.calls[0]!.resolve([stay]);
    await settled();
    expect(queries.getSnapshot()).toEqual({
      coverage: { october: { status: "loaded" } },
      events: [stay],
    });
  });

  it("shares one request between observers and cancels it when the last one leaves", async () => {
    const server = deferred<readonly (typeof stay)[]>();
    const queries = createWindowQueries((_, signal) => server.fetch(signal));
    const first = queries.observe(window, { retry: false });
    const second = queries.observe(window, { retry: false });
    expect(server.calls).toHaveLength(1);
    first();
    expect(server.signals[0]!.aborted).toBe(false);
    second();
    await settled();
    expect(server.signals[0]!.aborted).toBe(true);
    // A cancelled request is not a failure: nothing is known about the window.
    expect(queries.getSnapshot().coverage).toEqual({});
  });

  it("keeps a failure until it is asked to retry", async () => {
    const server = deferred<readonly (typeof stay)[]>();
    const queries = createWindowQueries((_, signal) => server.fetch(signal));
    const leave = queries.observe(window, { retry: false });
    const error = new Error("offline");
    server.calls[0]!.reject(error);
    await settled();
    expect(queries.getSnapshot().coverage).toEqual({ october: { status: "failed", error } });
    leave();
    queries.observe(window, { retry: false });
    await settled();
    expect(server.calls).toHaveLength(1);
    queries.observe(window, { retry: true });
    expect(server.calls).toHaveLength(2);
    server.calls[1]!.resolve([]);
    await settled();
    expect(queries.getSnapshot().coverage).toEqual({ october: { status: "loaded-empty" } });
  });

  it("replaces a loaded event and tells its subscribers only when something changed", async () => {
    const queries = createWindowQueries(async () => [stay]);
    let told = 0;
    queries.subscribe(() => told++);
    const leave = queries.observe(window, { retry: false });
    await settled();
    const before = queries.getSnapshot();
    const toldBefore = told;
    // Joining and leaving a loaded window changes nothing the calendar reads.
    queries.observe(window, { retry: false })();
    leave();
    expect(queries.getSnapshot()).toBe(before);
    expect(told).toBe(toldBefore);
    queries.update({ ...stay, title: "Grace" });
    expect(queries.getSnapshot().events).toEqual([{ id: "stay-1", title: "Grace" }]);
    expect(told).toBe(toldBefore + 1);
  });
});

describe("createResourceQueries", () => {
  const scope = { key: "root", parentId: null };
  const bed = (id: string) => ({ id, title: id, kind: "resource" as const });
  const context = { retry: false };

  it("loads a scope page by page, handing back the cursor each page named", async () => {
    const server = deferred<ResourcePage>();
    const cursors: unknown[] = [];
    const queries = createResourceQueries(({ cursor }) => {
      cursors.push(cursor);
      return server.fetch();
    });
    queries.observe({ scope, cursor: undefined }, context);
    expect(queries.getSnapshot().coverage).toEqual({ root: { status: "pending" } });
    server.calls[0]!.resolve({ resources: [bed("bed-1")], nextCursor: "page-2" });
    await settled();
    expect(queries.getSnapshot().coverage).toEqual({
      root: { status: "loaded", hasMore: true, cursor: "page-2" },
    });

    queries.observe({ scope, cursor: "page-2" }, context);
    // The end of the list is still known while the next page loads.
    expect(queries.getSnapshot().coverage).toEqual({
      root: { status: "pending", hasMore: true, cursor: "page-2" },
    });
    server.calls[1]!.resolve({ resources: [bed("bed-2")] });
    await settled();
    expect(cursors).toEqual([undefined, "page-2"]);
    expect(queries.getSnapshot()).toEqual({
      coverage: { root: { status: "loaded", hasMore: false } },
      resources: [bed("bed-1"), bed("bed-2")],
    });
  });

  it("asks once for a page however many timelines ask, and never for one already loaded", async () => {
    const server = deferred<ResourcePage>();
    const queries = createResourceQueries(() => server.fetch());
    queries.observe({ scope, cursor: undefined }, context);
    queries.observe({ scope, cursor: undefined }, context);
    expect(server.calls).toHaveLength(1);
    server.calls[0]!.resolve({ resources: [bed("bed-1")], nextCursor: "page-2" });
    await settled();
    queries.observe({ scope, cursor: undefined }, context);
    expect(server.calls).toHaveLength(1);
  });

  it("keeps the pages before a failed one, and asks for it again on the next request", async () => {
    const server = deferred<ResourcePage>();
    const queries = createResourceQueries(() => server.fetch());
    queries.observe({ scope, cursor: undefined }, context);
    server.calls[0]!.resolve({ resources: [bed("bed-1")], nextCursor: "page-2" });
    await settled();
    queries.observe({ scope, cursor: "page-2" }, context);
    const error = new Error("offline");
    server.calls[1]!.reject(error);
    await settled();
    expect(queries.getSnapshot()).toEqual({
      coverage: { root: { status: "failed", error, hasMore: true, cursor: "page-2" } },
      resources: [bed("bed-1")],
    });
    queries.observe({ scope, cursor: "page-2" }, { retry: true });
    server.calls[2]!.resolve({ resources: [] });
    await settled();
    expect(queries.getSnapshot().coverage).toEqual({ root: { status: "loaded", hasMore: false } });
  });

  it("reports a scope whose only page is empty as empty", async () => {
    const queries = createResourceQueries(async () => ({ resources: [] }));
    queries.observe({ scope, cursor: undefined }, context);
    await settled();
    expect(queries.getSnapshot().coverage).toEqual({ root: { status: "loaded-empty" } });
  });
});
