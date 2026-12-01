import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile, writeFile, mkdir, rmdir, unlink, access, readdir } from "node:fs/promises";
import { cpus, platform, release, totalmem } from "node:os";
import { performance } from "node:perf_hooks";
const out = "/tmp/bench";
await mkdir(out, { recursive: true });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const quantile = (a, p) =>
  a.length ? [...a].sort((a, b) => a - b)[Math.ceil(a.length * p) - 1] : null;
const stats = (a) => ({
  median: quantile(a, 0.5),
  p95: quantile(a, 0.95),
  worst: a.length ? Math.max(...a) : null,
  min: a.length ? Math.min(...a) : null,
  n: a.length,
});
const frames = (a) => ({
  ...stats(a),
  over16_7: a.filter((n) => n > 16.700001).length,
  shareOver16_7: a.length ? a.filter((n) => n > 16.700001).length / a.length : null,
});
const server = createServer(
  async (
    /** @type {import('node:http').IncomingMessage} */ req,
    /** @type {import('node:http').ServerResponse} */ res,
  ) => {
    try {
      const pathname = new URL(req.url, "http://localhost").pathname;
      const file = out + "/time-grid-dist" + (pathname === "/" ? "/index.html" : pathname);
      const data = await readFile(file);
      res.setHeader(
        "Content-Type",
        file.endsWith(".html")
          ? "text/html"
          : file.endsWith(".js")
            ? "text/javascript"
            : file.endsWith(".css")
              ? "text/css"
              : "application/octet-stream",
      );
      res.end(data);
    } catch {
      res.statusCode = 404;
      res.end();
    }
  },
);
await new Promise((resolve) => server.listen({ port: 0, host: "127.0.0.1" }, () => resolve()));
const origin = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({ headless: true });
const results = {
  machine: {
    cpu: cpus()[0].model,
    cores: cpus().length,
    memory: totalmem(),
    platform: platform(),
    release: release(),
    node: process.version,
    chromium: browser.version(),
    viewport: { width: 1440, height: 1000 },
  },
  cases: [],
};
async function acquire() {
  for (;;) {
    const last = await readFile(out + "/time-grid-last-release", "utf8").catch(() => "0");
    if (process.hrtime.bigint() - BigInt(last.toString()) >= 300000000000n) break;
    console.log("Respecting 300 s cooldown");
    await sleep(20000);
  }
  for (;;) {
    try {
      await mkdir(out + "/lock");
      await writeFile(out + "/lock/owner-time-grid", String(process.pid));
      return;
    } catch (e) {
      if (e.code !== "EEXIST") throw e;
      console.log("Waiting for benchmark lock");
      await sleep(20000);
    }
  }
}
async function releaseLock() {
  try {
    await access(out + "/lock/owner-time-grid");
  } catch {
    return;
  }
  await unlink(out + "/lock/owner-time-grid");
  await rmdir(out + "/lock");
  await writeFile(out + "/time-grid-last-release", process.hrtime.bigint().toString());
}
const paint = (page) =>
  page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
async function mark(page) {
  return page.evaluate(() => performance.now());
}
async function metrics(page, start, end) {
  return page.evaluate(
    ({ start, end }) => {
      const b = globalThis.bench;
      return {
        elapsed: end - start,
        inputs: b.inputs.filter((x) => x.start >= start && x.start <= end),
        frames: b.frames.filter((x) => x.at >= start && x.at <= end),
        longTasks: b.longTasks.filter((x) => x.start < end && x.start + x.duration >= start),
        proposals: b.proposals.length,
        scrollTop: document.querySelector("[data-time-grid-viewport]").scrollTop,
      };
    },
    { start, end },
  );
}
async function measure(page, name, action) {
  const start = await mark(page);
  try {
    const detail = await action();
    await paint(page);
    const end = await mark(page);
    const raw = await metrics(page, start, end);
    return {
      name,
      ...raw,
      inputPaint: stats(raw.inputs.map((x) => x.duration)),
      frameTimes: frames(raw.frames.map((x) => x.duration)),
      detail,
    };
  } catch (error) {
    return { name, error: String(error), elapsed: (await mark(page)) - start };
  }
}
async function point(page, selector, { handle = false, allDay = false } = {}) {
  return page.evaluate(
    ({ selector, handle, allDay }) => {
      const item = document.querySelector(selector);
      if (!item) return { error: "Event absent" };
      const viewport = document.querySelector("[data-time-grid-viewport]");
      if (!allDay) {
        const sticky = document.querySelector("[data-time-grid-sticky]");
        const available = viewport.clientHeight - sticky.getBoundingClientRect().height;
        if (available < 40)
          return {
            error: "Sticky all-day row covers timed grid",
            stickyHeight: sticky.getBoundingClientRect().height,
            viewportHeight: viewport.clientHeight,
          };
        viewport.scrollTop = item.offsetTop - Math.min(60, available / 4);
      } else viewport.scrollTop = 0;
      const target = handle
        ? item.querySelector('[data-time-grid-resize-handle][data-edge="end"]')
        : item;
      const box = target.getBoundingClientRect();
      let x = box.left + box.width / 2,
        y = box.top + box.height / 2,
        reachable = false;
      for (const fraction of [0.5, 0.15, 0.85, 0.04, 0.96]) {
        const candidate = box.left + box.width * fraction;
        const hit = document.elementFromPoint(candidate, y);
        if (target.contains(hit)) {
          x = candidate;
          reachable = true;
          break;
        }
      }
      if (!reachable)
        return {
          error: "Event not reachable at real pointer coordinates",
          x,
          y,
          width: box.width,
          height: box.height,
          hit: document.elementFromPoint(x, y)?.outerHTML.slice(0, 200),
        };
      const day = document.querySelector("[data-time-grid-day]").getBoundingClientRect();
      return {
        x,
        y,
        width: box.width,
        dayWidth: day.width,
        viewportBottom: viewport.getBoundingClientRect().bottom,
        scrollTop: viewport.scrollTop,
        proposalCount: globalThis.bench.proposals.length,
      };
    },
    { selector, handle, allDay },
  );
}
async function drag(page, kind) {
  const allDay = kind === "all-day",
    handle = kind === "resize";
  const selector = allDay
    ? "[data-time-grid-all-day]"
    : handle
      ? '[data-time-grid-event="event-1"]'
      : '[data-time-grid-event="event-0"]';
  const p = await point(page, selector, { handle, allDay });
  if (p.error) throw Error(JSON.stringify(p));
  await paint(page);
  await page.mouse.move(p.x, p.y);
  await page.mouse.down();
  if (!handle) await page.waitForTimeout(350);
  await paint(page);
  const gesture = await page.locator("[data-time-grid]").getAttribute("data-gesture");
  if (gesture !== "pointer") {
    await page.mouse.up();
    throw Error("Pointer pickup did not start");
  }
  const moveStart = await mark(page);
  for (let i = 1; i <= 30; i++) {
    const dx = allDay || kind === "across-day" ? (p.dayWidth * i) / 30 : 0;
    const y =
      kind === "edge-scroll"
        ? p.y + ((p.viewportBottom - 3 - p.y) * i) / 30
        : p.y + (allDay ? 0 : (27 * i) / 30);
    await page.mouse.move(Math.min(1430, p.x + dx), y);
    await paint(page);
  }
  if (kind === "edge-scroll") await page.waitForTimeout(500);
  const moveEnd = await mark(page);
  const movement = await metrics(page, moveStart, moveEnd);
  await page.mouse.up();
  await paint(page);
  const after = await page.evaluate(() => ({
    proposals: globalThis.bench.proposals.length,
    last: globalThis.bench.proposals.at(-1),
    scrollTop: document.querySelector("[data-time-grid-viewport]").scrollTop,
  }));
  if (after.proposals <= p.proposalCount) throw Error("Drop emitted no proposal");
  return {
    holdMs: handle ? 0 : 350,
    requestedMoves: 30,
    movement: {
      ...movement,
      inputPaint: stats(movement.inputs.map((x) => x.duration)),
      frameTimes: frames(movement.frames.map((x) => x.duration)),
    },
    after,
    scrollDelta: after.scrollTop - p.scrollTop,
  };
}
async function one(count, density, view, throttle, repetition, profile = false) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle });
  if (profile && !profileDrag) {
    await cdp.send("Profiler.enable");
    await cdp.send("Profiler.start");
  }
  const row = { count, density, view, throttle, repetition, errors, interactions: [] };
  const deadline = setTimeout(() => {
    row.error = "Page exceeded 120 s budget; closed";
    page.close().catch(() => {});
  }, 120000);
  try {
    const navStart = performance.now();
    await page.goto(origin + "/?" + new URLSearchParams({ count: String(count), density, view }), {
      timeout: 60000,
    });
    await page.waitForFunction(() => globalThis.bench?.painted || globalThis.bench?.error, {
      timeout: 60000,
    });
    row.navigationToReady = performance.now() - navStart;
    row.mount = await page.evaluate(() => ({
      ms: globalThis.bench.mountMs,
      geometry: globalThis.bench.geometry,
      domNodes: document.querySelectorAll("*").length,
      error: globalThis.bench.error,
      stickyHeight: document.querySelector("[data-time-grid-sticky]")?.getBoundingClientRect()
        .height,
      viewportHeight: document.querySelector("[data-time-grid-viewport]")?.clientHeight,
    }));
    row.heap = await cdp.send("Runtime.getHeapUsage");
    if (profile && !profileDrag) {
      row.profileScope =
        "navigation/data generation, first mount, heap sample; generation excluded from mount timing";
      return row;
    }
    row.mount.geometry = await page.evaluate(() => globalThis.bench.auditGeometry());
    if (row.mount.error) {
      row.error = row.mount.error;
      return row;
    }
    for (const name of ["Next", "Previous", "Previous", "Today"])
      row.interactions.push(
        await measure(
          page,
          name === "Previous" && row.interactions.length === 2 ? "Previous-away" : name,
          () => page.getByRole("button", { name, exact: true }).click(),
        ),
      );
    const other = view === "week" ? "Day" : "Week";
    row.interactions.push(
      await measure(page, "switch-" + other.toLowerCase(), () =>
        page.getByRole("radio", { name: other, exact: true }).click(),
      ),
    );
    row.interactions.push(
      await measure(page, "switch-" + view, () =>
        page.getByRole("radio", { name: view === "week" ? "Week" : "Day", exact: true }).click(),
      ),
    );
    row.interactions.push(
      await measure(page, "vertical-scroll", async () => {
        const box = await page.locator("[data-time-grid-viewport]").boundingBox();
        await page.mouse.move(box.x + box.width - 15, box.y + box.height - 70);
        const before = await page.locator("[data-time-grid-viewport]").evaluate((e) => e.scrollTop);
        let maxScroll = before;
        for (let i = 0; i < 30; i++) {
          await page.mouse.wheel(0, i < 15 ? 15 : -15);
          await paint(page);
          maxScroll = Math.max(
            maxScroll,
            await page.locator("[data-time-grid-viewport]").evaluate((e) => e.scrollTop),
          );
        }
        return {
          requestedWheels: 30,
          before,
          maxScroll,
          after: await page.locator("[data-time-grid-viewport]").evaluate((e) => e.scrollTop),
        };
      }),
    );
    for (const kind of [
      "within-day",
      ...(view === "week" ? ["across-day"] : []),
      "resize",
      "all-day",
      "edge-scroll",
    ]) {
      if (profileDrag && kind === "within-day") {
        await cdp.send("Profiler.enable");
        await cdp.send("Profiler.start");
        row.profileScope = "within-day pick-up, 30 pointer moves, drop";
      }
      row.interactions.push(await measure(page, kind, () => drag(page, kind)));
      if (profileDrag) return row;
    }
    row.interactions.push(
      await measure(page, "keyboard-move", async () => {
        const event = page.locator('[data-time-grid-event="event-1"]').first();
        await event.focus();
        const before = await page.evaluate(() => globalThis.bench.proposals.length);
        await page.keyboard.press("Enter");
        await paint(page);
        await page.keyboard.press("ArrowDown");
        await paint(page);
        if (view === "week") {
          await page.keyboard.press("ArrowRight");
          await paint(page);
        }
        await page.keyboard.press("Enter");
        await paint(page);
        const after = await page.evaluate(() => ({
          count: globalThis.bench.proposals.length,
          last: globalThis.bench.proposals.at(-1),
        }));
        if (after.count <= before) throw Error("Keyboard emitted no proposal");
        return after;
      }),
    );
  } catch (e) {
    row.error = String(e);
  } finally {
    clearTimeout(deadline);
    if (profile) {
      try {
        const { profile: p } = await cdp.send("Profiler.stop");
        const path = out + "/time-grid-" + count + "-" + density + "-" + view + ".cpuprofile";
        await writeFile(path, JSON.stringify(p));
        row.profile = path;
      } catch (error) {
        row.profileError = String(error);
      }
    }
    await page.close();
  }
  return row;
}
const smoke = process.argv.includes("--smoke");
const profileDrag = process.argv.includes("--profile-drag");
const profiling = process.argv.includes("--profile") || profileDrag;
const only = process.argv.find((x) => x.startsWith("--only="))?.slice(7);
const cases = smoke
  ? [[100, "typical", "week", 1]]
  : [
      ...[100, 1000, 10000].flatMap((n) =>
        ["typical", "dense"].flatMap((d) => ["week", "day"].map((v) => [n, d, v, 1])),
      ),
      [1000, "typical", "week", 4],
      [1000, "dense", "week", 4],
      [50000, "typical", "week", 1],
      [50000, "dense", "week", 1],
    ];
let held = false,
  leaseStart = 0,
  watchdog;
async function ensureLock() {
  if (held && performance.now() - leaseStart > 150000) {
    clearTimeout(watchdog);
    await releaseLock();
    held = false;
    console.log("Released lock; fairness cooldown 300 s");
    for (let i = 0; i < 15; i++) await sleep(20000);
  }
  if (!held) {
    await acquire();
    held = true;
    leaseStart = performance.now();
    watchdog = setTimeout(async () => {
      console.error("Lock lease exceeded");
      await releaseLock();
      process.exit(2);
    }, 288000);
  }
}
if (process.argv.includes("--after-day-grid")) {
  let seen = false;
  for (;;) {
    const owners = await readdir(out + "/lock").catch(() => []);
    const dayGrid = owners.some((n) => /^owner-day-?grid$/.test(n));
    if (dayGrid) seen = true;
    if (seen && !dayGrid) break;
    console.log("Respecting day-grid reserved slot", { seen });
    await sleep(20000);
  }
}
try {
  for (const [count, density, view, throttle] of cases) {
    const id = [count, density, view, throttle].join("-");
    if (only && !id.includes(only)) continue;
    const path = out + "/time-grid-" + id + (profiling ? "-profile" : "") + ".json";
    const rows = process.argv.includes("--resume")
      ? JSON.parse(await readFile(path, "utf8").catch(() => "[]"))
      : [];
    for (let i = rows.length; i < (smoke || profiling || throttle === 4 ? 1 : 5); i++) {
      await ensureLock();
      console.log("RUN", id, i);
      const row = await one(count, density, view, throttle, i, profiling);
      rows.push(row);
      console.log(
        JSON.stringify({
          id,
          i,
          mount: row.mount,
          errors: row.interactions
            .filter((x) => x.error)
            .map((x) => ({ name: x.name, error: x.error })),
          error: row.error,
        }),
      );
      await writeFile(
        out + "/time-grid-" + id + (profiling ? "-profile" : "") + ".json",
        JSON.stringify(rows, null, 2),
      );
    }
    results.cases.push(...rows);
    await writeFile(
      out + (profiling ? "/time-grid-profile-runs.json" : "/time-grid-browser.json"),
      JSON.stringify(results, null, 2),
    );
  }
} finally {
  clearTimeout(watchdog);
  if (held) await releaseLock();
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
