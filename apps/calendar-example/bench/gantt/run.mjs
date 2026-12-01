import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile, writeFile, mkdir, rmdir, unlink } from "node:fs/promises";
import { execSync } from "node:child_process";
import { cpus, platform, release, totalmem } from "node:os";
import { build } from "vite-plus";
const out = "/tmp/bench",
  app = "/tmp/bench/gantt-dist";
const stats = (a) => {
  if (!a.length) return null;
  const s = [...a].sort((a, b) => a - b);
  return {
    median: s[Math.floor(s.length / 2)],
    p95: s[Math.ceil(s.length * 0.95) - 1],
    min: s[0],
    max: s.at(-1),
    over16_7: s.filter((x) => x > 16.7).length / s.length,
  };
};
if (process.argv.includes("--build-core")) {
  await build({
    configFile: "bench/gantt/vite.config.mjs",
    plugins: [],
    ssr: { noExternal: true },
    build: {
      ssr: "core.mjs",
      outDir: out + "/gantt-core-build",
      emptyOutDir: true,
      rollupOptions: { output: { entryFileNames: "core.mjs" } },
    },
  });
  process.exit(0);
}
await mkdir(out, { recursive: true });
if (
  process.argv.includes("--held-lock") &&
  (await readFile(out + "/lock/owner-gantt", "utf8").catch(() => "")) !==
    process.env.GANTT_LOCK_OWNER
)
  throw Error("Parent lock ownership missing");
if (!process.argv.includes("--smoke") && !process.argv.includes("--held-lock")) {
  while (true) {
    const lastRelease = Number(
      await readFile("/tmp/bench/gantt-last-release", "utf8").catch(() => "0"),
    );
    if (performance.timeOrigin + performance.now() - lastRelease < 300000) {
      await new Promise((r) => setTimeout(r, 20000));
      continue;
    }
    try {
      await mkdir(out + "/lock");
      await writeFile(out + "/lock/owner-gantt", String(process.pid));
      break;
    } catch {
      console.log("Waiting for benchmark lock");
      await new Promise((r) => setTimeout(r, 20000));
    }
  }
}
let browser, server;
try {
  const start = performance.now();
  server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, "http://local").pathname;
      const data = await readFile(app + (path === "/" ? "/index.html" : path));
      res.setHeader(
        "Content-Type",
        path.endsWith(".js")
          ? "application/javascript"
          : path.endsWith(".css")
            ? "text/css"
            : path.endsWith(".woff2")
              ? "font/woff2"
              : "text/html",
      );
      res.end(data);
    } catch {
      res.statusCode = 404;
      res.end();
    }
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const port = server.address().port;
  browser = await chromium.launch({ headless: true });
  let results = {
    machine: {
      cpu: cpus()[0].model,
      cores: cpus().length,
      memory: totalmem(),
      platform: platform(),
      release: release(),
      node: process.version,
      chromium: browser.version(),
      load: execSync("uptime").toString().trim(),
    },
    method: {
      viewport: [1280, 900],
      paint: "double requestAnimationFrame proxy after captured input; not presentation timestamp",
      cpuThrottle: 1,
      runs: 5,
    },
    cases: [],
  };
  if (process.argv.includes("--resume"))
    results = JSON.parse(await readFile(out + "/gantt-results.json", "utf8"));
  async function ready(page, events, rows, throttle = 1) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle });
    await page.goto("http://127.0.0.1:" + port + "/?events=" + events + "&rows=" + rows, {
      timeout: 60000,
    });
    await page.waitForFunction(() => window.bench?.ready, { timeout: 60000 });
    await page.evaluate(() => {
      const b = window.bench;
      b.latencies = [];
      for (const type of [
        "pointerdown",
        "pointermove",
        "pointerup",
        "keydown",
        "click",
        "scroll",
        "wheel",
      ])
        document.addEventListener(
          type,
          () => {
            const t = performance.now();
            requestAnimationFrame(() =>
              requestAnimationFrame(() => b.latencies.push({ type, t, ms: performance.now() - t })),
            );
          },
          { capture: true, passive: true },
        );
    });
    return cdp;
  }
  const paint = (page) =>
    page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  async function measure(page, name, fn) {
    await paint(page);
    const before = await page.evaluate(() => ({
      t: performance.now(),
      proposals: window.bench.proposals.length,
      width: document.querySelector("[data-timeline-viewport]")?.scrollWidth,
      axis: document.querySelectorAll("[data-timeline-axis-slot]").length,
    }));
    let error;
    try {
      await fn();
      await paint(page);
    } catch (e) {
      error = String(e);
    }
    const data = await page.evaluate(
      ({ before, name, error }) => {
        const b = window.bench,
          frames = b.frames.filter((f) => f.t >= before.t);
        return {
          name,
          error,
          before,
          width: document.querySelector("[data-timeline-viewport]")?.scrollWidth,
          collapsedEvents: document
            .querySelector('[data-group-id="g0"]')
            ?.querySelectorAll("[data-timeline-event]").length,
          elapsed: performance.now() - before.t,
          inputs: b.latencies.filter((x) => x.t >= before.t),
          frames,
          longTasks: b.longTasks.filter((x) => x.start >= before.t),
          proposalDelta: b.proposals.length - before.proposals,
          gesture: document.querySelector("[data-timeline-root]")?.getAttribute("data-gesture"),
        };
      },
      { before, name, error },
    );
    return {
      ...data,
      input: stats(
        data.inputs
          .filter((x) =>
            name === "keyboardMove"
              ? x.type === "keydown"
              : ["collapse", "expand", "next", "previous", "today", "scaleWeek"].includes(name)
                ? x.type === "click"
                : ["verticalScroll", "horizontalScrollExtend"].includes(name)
                  ? x.type === "scroll"
                  : x.type.startsWith("pointer"),
          )
          .map((x) => x.ms),
      ),
      frame: stats(data.frames.map((x) => x.ms)),
    };
  }
  const event = (page) => page.locator('[data-timeline-event][data-event-id="e0"]').first();
  async function edit(page, resize = false) {
    const loc = resize
      ? event(page).locator('[data-timeline-resize-handle][data-edge="end"]')
      : event(page);
    const box = await loc.boundingBox();
    if (!box) throw Error("e0 missing");
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    if (!resize) await page.waitForTimeout(310);
    for (let i = 1; i <= 30; i++) {
      await page.mouse.move(x + i * 2, y);
      await page.waitForTimeout(16);
    }
    await page.mouse.up();
  }
  async function operations(page) {
    const list = [];
    list.push(await measure(page, "pointerMove", () => edit(page)));
    list.push(await measure(page, "resize", () => edit(page, true)));
    list.push(
      await measure(page, "keyboardMove", async () => {
        await event(page).focus();
        await page.keyboard.press("Enter");
        await page.keyboard.press("ArrowRight");
        await page.keyboard.press("Enter");
      }),
    );
    list.push(
      await measure(page, "collapse", () => page.locator('[aria-expanded="true"]').first().click()),
    );
    list.push(
      await measure(page, "expand", () => page.locator('[aria-expanded="false"]').first().click()),
    );
    const viewport = page.locator("[data-timeline-viewport]");
    list.push(
      await measure(page, "verticalScroll", async () => {
        await viewport.hover();
        for (let i = 0; i < 30; i++) {
          await page.mouse.wheel(0, 85);
          await page.waitForTimeout(16);
        }
      }),
    );
    await viewport.evaluate((el) => (el.scrollTop = 0));
    await paint(page);
    list.push(
      await measure(page, "horizontalScrollExtend", async () => {
        await viewport.hover();
        for (let i = 0; i < 30; i++) {
          await page.mouse.wheel(100, 0);
          await page.waitForTimeout(16);
        }
      }),
    );
    for (const name of ["Next", "Previous", "Today"])
      list.push(
        await measure(page, name.toLowerCase(), () =>
          page.getByRole("button", { name, exact: true }).click(),
        ),
      );
    list.push(
      await measure(page, "scaleWeek", () =>
        page.getByRole("radio", { name: "Week", exact: true }).click(),
      ),
    );
    return list;
  }
  const sizes = process.argv.includes("--smoke") ? [100] : [100, 1000, 10000];
  const rowSizes = process.argv.includes("--smoke") ? [20] : [20, 200, 2000];
  for (const rows of rowSizes)
    for (const events of sizes) {
      let item = results.cases.find((c) => c.events === events && c.rows === rows);
      if (!item) {
        item = { events, rows, runs: [] };
        results.cases.push(item);
      }
      for (let run = item.runs.length; run < (process.argv.includes("--smoke") ? 1 : 5); run++) {
        if (performance.now() - start > 780000)
          throw Error("Lock budget 13min reached; partial results saved; rerun --resume");
        const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
        const errors = [];
        page.on("pageerror", (e) => errors.push(String(e)));
        try {
          const cdp = await ready(page, events, rows);
          const heap = await cdp.send("Runtime.getHeapUsage");
          const mounted = await page.evaluate(() => ({
            ms: window.bench.mountMs,
            nodes: document.querySelectorAll("*").length,
            renderedEvents: document.querySelectorAll("[data-timeline-event]").length,
            heap: performance.memory?.usedJSHeapSize,
            longTasks: window.bench.longTasks,
          }));
          mounted.cdpHeap = heap.usedSize;
          const ops = await operations(page);
          item.runs.push({ mount: mounted, operations: ops, errors });
          console.log(
            rows,
            events,
            run,
            mounted.ms.toFixed(1),
            ops
              .filter(
                (o) =>
                  o.error ||
                  (["pointerMove", "resize", "keyboardMove"].includes(o.name) &&
                    o.proposalDelta !== 1),
              )
              .map((o) => [o.name, o.error, o.proposalDelta]),
          );
        } catch (e) {
          item.runs.push({ error: String(e), errors });
          console.log("FAILED", rows, events, String(e));
        } finally {
          await page.close();
        }
        await writeFile(out + "/gantt-results.json", JSON.stringify(results, null, 2));
      }
    }
  if (!process.argv.includes("--smoke")) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await ready(page, 1000, 200, 4);
    results.throttled = {
      events: 1000,
      rows: 200,
      rate: 4,
      mount: await page.evaluate(() => window.bench.mountMs),
      operations: await operations(page),
    };
    results.throttled.proposals = await page.evaluate(() => window.bench.proposals);
    await page.close();
    await writeFile(out + "/gantt-results.json", JSON.stringify(results, null, 2));
    if (performance.now() - start > 780000)
      throw Error("Release lock before profiles; rerun with --resume");
    const ranked = results.cases
      .flatMap((c) =>
        c.runs.flatMap(
          (r) =>
            r.operations?.map((o) => ({
              events: c.events,
              rows: c.rows,
              name: o.name,
              elapsed: o.input?.p95 || 0,
            })) || [],
        ),
      )
      .sort((a, b) => b.elapsed - a.elapsed);
    results.profiles = [];
    for (const c of ranked
      .filter((x, i, a) => a.findIndex((y) => y.name === x.name) === i)
      .slice(0, 2)) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
      const cdp = await ready(page, c.events, c.rows);
      await cdp.send("Profiler.enable");
      await cdp.send("Profiler.start");
      if (c.name === "pointerMove") await edit(page);
      else if (c.name === "resize") await edit(page, true);
      else if (c.name === "keyboardMove") {
        await event(page).focus();
        await page.keyboard.press("Enter");
        await page.keyboard.press("ArrowRight");
        await page.keyboard.press("Enter");
      } else if (c.name === "collapse" || c.name === "expand") {
        if (c.name === "expand") await page.locator('[aria-expanded="true"]').first().click();
        await page
          .locator(c.name === "collapse" ? '[aria-expanded="true"]' : '[aria-expanded="false"]')
          .first()
          .click();
      } else if (c.name === "scaleWeek")
        await page.getByRole("radio", { name: "Week", exact: true }).click();
      else if (["next", "previous", "today"].includes(c.name))
        await page
          .getByRole("button", { name: c.name[0].toUpperCase() + c.name.slice(1), exact: true })
          .click();
      else {
        await page.locator("[data-timeline-viewport]").hover();
        for (let i = 0; i < 30; i++) {
          await page.mouse.wheel(
            c.name === "horizontalScrollExtend" ? 100 : 0,
            c.name === "verticalScroll" ? 85 : 0,
          );
          await page.waitForTimeout(16);
        }
      }
      await paint(page);
      const { profile } = await cdp.send("Profiler.stop");
      const path = out + "/gantt-" + c.rows + "-" + c.events + "-" + c.name + ".cpuprofile";
      await writeFile(path, JSON.stringify(profile));
      results.profiles.push({ ...c, path });
      await page.close();
    }
    await writeFile(out + "/gantt-results.json", JSON.stringify(results, null, 2));
  }
  console.log("DONE", out + "/gantt-results.json");
} finally {
  await browser?.close();
  await new Promise((r) => (server ? server.close(r) : r()));
  if (!process.argv.includes("--smoke")) {
    if (
      (await readFile(out + "/lock/owner-gantt", "utf8").catch(() => "")) === String(process.pid)
    ) {
      await writeFile(
        "/tmp/bench/gantt-last-release",
        String(performance.timeOrigin + performance.now()),
      );
      await unlink(out + "/lock/owner-gantt");
      await rmdir(out + "/lock");
    }
  }
}
