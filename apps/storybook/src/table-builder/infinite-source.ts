import type { Batch, TableRequest } from "@omnisuite/table-builder/core";

export interface Ticket {
  readonly id: string;
  /** Its place in the whole list, from 1. */
  readonly number: number;
  readonly title: string;
  readonly team: string;
}

const TOPICS = ["Login fails", "Slow export", "Missing invoice", "Broken link", "Wrong total"];
const TEAMS = ["Billing", "Identity", "Reports", "Support"];

/** 134 tickets: a page/size table has 7 pages of 20. */
export const TICKETS: readonly Ticket[] = Array.from({ length: 134 }, (_, index) => ({
  id: `t${index + 1}`,
  number: index + 1,
  title: `${TOPICS[index % TOPICS.length]} #${index + 1}`,
  team: TEAMS[index % TEAMS.length] ?? "Support",
}));

export interface FakeApi {
  /** Waits this long before answering, in ms. */
  readonly latency: number;
  /** Fails every load while it returns true. */
  readonly failing: () => boolean;
  /** Called with each request's page, as the network log would show it. */
  readonly onRequest: (page: TableRequest["page"]) => void;
}

const matching = (request: TableRequest) => {
  const title = (request.filters as { readonly title?: string }).title?.toLowerCase();
  return title === undefined
    ? TICKETS
    : TICKETS.filter((t) => t.title.toLowerCase().includes(title));
};

function respond<T>(api: FakeApi, signal: AbortSignal, answer: () => T): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (api.failing()) reject(new Error("The fake API is failing"));
      else resolve(answer());
    }, api.latency);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
}

/** A page/size API: `page` and `size` in, the rows and `total` out. */
export const pageApi =
  (api: FakeApi) =>
  (request: TableRequest, { signal }: { readonly signal: AbortSignal }): Promise<Batch<Ticket>> => {
    api.onRequest(request.page);
    return respond(api, signal, () => {
      const rows = matching(request);
      if (request.page.kind !== "page") throw new Error("Expected a page request");
      const { page, size } = request.page;
      return { rows: rows.slice((page - 1) * size, page * size), total: rows.length };
    });
  };

const offsetOf = (cursor: string | undefined) => {
  const offset = Number(cursor?.replace(/^o/, "") ?? 0);
  return Number.isInteger(offset) && offset >= 0 ? offset : 0;
};

/**
 * A cursor API: opaque `cursor` in (here `o40`, an offset), the rows with `next` and `previous`
 * cursors out, and never a count.
 */
export const cursorApi =
  (api: FakeApi) =>
  (request: TableRequest, { signal }: { readonly signal: AbortSignal }): Promise<Batch<Ticket>> => {
    api.onRequest(request.page);
    return respond(api, signal, () => {
      const rows = matching(request);
      if (request.page.kind !== "cursor") throw new Error("Expected a cursor request");
      const { size } = request.page;
      const offset = offsetOf(request.page.cursor);
      return {
        rows: rows.slice(offset, offset + size),
        next: offset + size < rows.length ? `o${offset + size}` : null,
        previous: offset > 0 ? `o${Math.max(0, offset - size)}` : null,
      };
    });
  };
