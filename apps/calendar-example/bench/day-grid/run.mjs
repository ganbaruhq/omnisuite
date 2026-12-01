import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import os from "node:os";
import { spawn } from "node:child_process";
const dir = "/tmp/bench";
await mkdir(dir, { recursive: true });
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const stats = (a) => {
  if (!a.length) return null;
  const s = [...a].sort((a, b) => a - b);
  return {
    median: s[Math.floor(s.length * 0.5)],
    p95: s[Math.ceil(s.length * 0.95) - 1],
    min: s[0],
    max: s.at(-1),
    over16_7: s.filter((x) => x > 16.7).length / s.length,
  };
};
const server = createServer(
  /**
   * @param {import("node:http").IncomingMessage} q
   * @param {import("node:http").ServerResponse} r
   */ async (q, r) => {
    try {
      const p = new URL(q.url, "http://x").pathname;
      const b = await readFile(dir + "/day-grid-dist" + (p === "/" ? "/index.html" : p));
      r.setHeader(
        "Content-Type",
        p.endsWith(".js")
          ? "application/javascript"
          : p.endsWith(".css")
            ? "text/css"
            : p.endsWith(".woff2")
              ? "font/woff2"
              : "text/html",
      );
      r.end(b);
    } catch {
      r.statusCode = 404;
      r.end();
    }
  },
).listen(4313);
const browser = await chromium.launch({ headless: true });
const result = {
  machine: {
    platform: os.platform(),
    release: os.release(),
    arch: os.arch(),
    cpu: os.cpus()[0].model,
    cores: os.cpus().length,
    memory: os.totalmem(),
    node: process.version,
    chromium: browser.version(),
    viewport: { width: 1440, height: 1100 },
  },
  cases: [],
  profiles: [],
};
if (process.argv.includes("--resume")) {
  const previous = JSON.parse(await readFile(dir + "/day-grid-browser.json", "utf8"));
  Object.assign(result, previous);
  const interrupted = result.cases.filter((c) => c.errors.length || c.interactions.length !== 21);
  result.failureCases ??= [];
  for (const c of interrupted)
    if (
      c.interactions.some((o) => (o.name.startsWith("drag") || o.name === "resize") && o.ms > 60000)
    )
      result.failureCases.push({
        ...c,
        reason: "30-move gesture exceeded 60-second budget; further timing repetitions omitted",
      });
  if (interrupted.length)
    await writeFile(dir + "/day-grid-interrupted.json", JSON.stringify(interrupted, null, 2));
  result.cases = result.cases.filter((c) => !c.errors.length && c.interactions.length === 21);
}
const save = () => writeFile(dir + "/day-grid-browser.json", JSON.stringify(result, null, 2));
async function frame(p) {
  await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}
async function measure(p, name, action) {
  if (name !== "move") console.log("operation", name);
  const before = await p.evaluate(() => ({
    t: performance.now(),
    long: window.bench.longTasks.length,
    frame: window.bench.frames.length,
    proposals: window.bench.proposals.length,
    input: window.bench.inputs.length,
  }));
  await action();
  await frame(p);
  const after = await p.evaluate(
    (b) => ({
      ms: performance.now() - b.t,
      inputs: window.bench.inputs.slice(b.input),
      longTasks: window.bench.longTasks.slice(b.long),
      frames: window.bench.frames.slice(b.frame).map((x) => x.dt),
      proposals: window.bench.proposals.length - b.proposals,
    }),
    before,
  );
  return {
    name,
    ...after,
    inputToPaint: stats(after.inputs.map((x) => x.ms).filter(Number.isFinite)),
    frameStats: stats(after.frames),
  };
}
async function drag(p, name, week = false, resize = false, steps = 30) {
  const event = resize
    ? p
        .locator('[data-day-grid-event="e0"]')
        .filter({ has: p.locator('[data-day-grid-resize-handle][data-edge="end"]') })
        .first()
    : p.locator('[data-day-grid-event="e0"]').first();
  const handle = resize ? event.locator('[data-day-grid-resize-handle][data-edge="end"]') : event;
  const box = await handle.boundingBox();
  if (!box) throw Error("e0 not visible");
  const from = {
    x: box.x + (resize ? box.width / 2 : Math.min(box.width / 2, 50)),
    y: box.y + box.height / 2,
  };
  const cells = await p.locator('[data-date][role="gridcell"]').evaluateAll((es) =>
    es.map((e) => {
      const b = e.getBoundingClientRect();
      return {
        date: e.dataset.date,
        x: b.x + b.width / 2,
        y: b.y + b.height / 2,
        left: b.left,
        right: b.right,
        top: b.top,
        bottom: b.bottom,
      };
    }),
  );
  const start = cells.find(
    (c) => from.x >= c.left && from.x < c.right && from.y >= c.top && from.y < c.bottom,
  );
  if (!start) throw Error("no starting cell");
  const index = cells.indexOf(start);
  const target = cells[index + (week ? 7 : 1)];
  if (!target) throw Error("no target cell");
  await p.mouse.move(from.x, from.y);
  const moves = [];
  let started = false;
  const total = await measure(p, name, async () => {
    await p.mouse.down();
    if (!resize) await p.waitForTimeout(330);
    await frame(p);
    started = (await p.locator('[data-gesture="pointer"]').count()) > 0;
    for (let i = 1; i <= steps; i++) {
      const k = i / steps;
      moves.push(
        await measure(p, "move", () =>
          p.mouse.move(from.x + (target.x - from.x) * k, from.y + (target.y - from.y) * k),
        ),
      );
    }
    await p.mouse.up();
  });
  return { ...total, started, moves, moveRoundTrip: stats(moves.map((m) => m.ms)) };
}
let locked = false,
  holdStart = 0,
  watchdog;
async function release() {
  if (!locked) return;
  const fs = await import("node:fs/promises");
  await fs.access(dir + "/lock/owner-day-grid");
  await fs.unlink(dir + "/lock/owner-day-grid");
  await fs.rmdir(dir + "/lock");
  locked = false;
  clearTimeout(watchdog);
  await writeFile(
    dir + "/day-grid-released-at",
    String(performance.timeOrigin + performance.now()),
  );
}
async function acquire() {
  let released = 0;
  try {
    released = Number(await readFile(dir + "/day-grid-released-at", "utf8"));
  } catch {}
  while (performance.timeOrigin + performance.now() - released < 300000) {
    console.log("Five-minute lock cooldown");
    await pause(Math.min(20000, 300000 - (performance.timeOrigin + performance.now() - released)));
  }
  while (!locked) {
    try {
      await mkdir(dir + "/lock");
      await writeFile(dir + "/lock/owner-day-grid", "day-grid");
      locked = true;
    } catch (e) {
      if (e.code !== "EEXIST") throw e;
      console.log("Waiting for benchmark lock");
      await pause(20000);
    }
  }
  holdStart = performance.now();
  watchdog = setTimeout(() => {
    console.error("Five-minute lock budget reached");
    void browser.close();
  }, 299000);
  watchdog.unref();
}
try {
  await acquire();
  console.log("Lock acquired");
  if (!process.argv.includes("--browser-only")) {
    await new Promise((res, rej) => {
      const p = spawn(process.execPath, [dir + "/day-grid-node/core.mjs"], { stdio: "inherit" });
      p.on("exit", (c) => (c ? rej(Error("core exit " + c)) : res()));
    });
  }
  const sizes = process.argv.includes("--smoke") ? [100] : [100, 1000, 10000];
  for (const n of sizes)
    for (const density of n === 50000 ? [0.7] : [0.2, 0.7])
      for (
        let repeat = 0;
        repeat < (process.argv.includes("--smoke") ? 1 : n === 1000 && density === 0.7 ? 6 : 5);
        repeat++
      ) {
        const throttle = n === 1000 && density === 0.7 && repeat === 5 ? 4 : 1;
        if (
          result.cases.some(
            (c) =>
              c.n === n &&
              c.density === density &&
              c.repeat === repeat &&
              c.throttle === throttle &&
              !c.errors.length &&
              c.interactions.length === 21,
          )
        )
          continue;
        if (
          n === 10000 &&
          density === 0.7 &&
          !result.failureCases?.some((c) => c.n === n && c.density === density) &&
          performance.now() - holdStart > 30000
        ) {
          await release();
          await acquire();
        }
        const page = await browser.newPage({ viewport: result.machine.viewport });
        page.setDefaultTimeout(60000);
        const cdp = await page.context().newCDPSession(page);
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle });
        const record = { n, density, repeat, throttle, interactions: [], errors: [] };
        result.cases.push(record);
        page.on("pageerror", (e) => record.errors.push(e.message));
        try {
          await page.goto("http://localhost:4313/?n=" + n + "&density=" + density);
          await page.waitForFunction(() => window.bench?.ready, {}, { timeout: 60000 });
          await frame(page);
          Object.assign(
            record,
            await page.evaluate(() => ({
              mountMs: window.bench.mountMs,
              nodes: document.querySelectorAll("*").length,
              eventNodes: document.querySelectorAll("[data-day-grid-event]").length,
              hiddenCells: [...document.querySelectorAll("span")].filter((e) =>
                /^\\+\\d+ more$/.test(e.textContent),
              ).length,
              longTasks: window.bench.longTasks,
            })),
          );
          await cdp.send("HeapProfiler.collectGarbage");
          record.heap = (await cdp.send("Runtime.getHeapUsage")).usedSize;
          record.view = "month";
          for (const name of ["Next", "Previous", "Today"]) {
            if (name === "Today") {
              await page.getByRole("button", { name: "Next", exact: true }).click();
              await frame(page);
            }
            record.interactions.push(
              await measure(page, name, () =>
                page.getByRole("button", { name, exact: true }).click(),
              ),
            );
          }
          for (const name of ["Week", "List", "Month"]) {
            record.interactions.push(
              await measure(page, "switch-" + name, () =>
                page.getByRole("radio", { name, exact: true }).click(),
              ),
            );
            for (const nav of ["Next", "Previous", "Today"]) {
              if (nav === "Today") {
                await page.getByRole("button", { name: "Next", exact: true }).click();
                await frame(page);
              }
              record.interactions.push(
                await measure(page, name + "-" + nav, () =>
                  page.getByRole("button", { name: nav, exact: true }).click(),
                ),
              );
            }
            if (name === "List")
              record.interactions.push(
                await measure(page, "list-scroll", async () => {
                  for (let i = 0; i < 30; i++) {
                    await page.mouse.wheel(0, 80);
                    await frame(page);
                  }
                }),
              );
            await page.evaluate(() => window.scrollTo(0, 0));
            await frame(page);
          }
          const more = page.getByRole("button", { name: /more/ }).first();
          if (await more.count())
            record.interactions.push(await measure(page, "more", () => more.click()));
          // Restore Month if +N more navigates to another view.
          await page.getByRole("radio", { name: "Month", exact: true }).click();
          await frame(page);
          for (const [name, week, resize] of [
            ["drag-day", false, false],
            ["drag-week-row", true, false],
            ["resize", false, true],
          ]) {
            if (
              n === 10000 &&
              density === 0.7 &&
              result.failureCases?.some((c) => c.n === n && c.density === density)
            ) {
              record.interactions.push({
                name,
                status: "over-budget",
                reason: "Prior 30-move gesture exceeded 60 seconds; repetitions omitted",
                ms: null,
                inputs: [],
                frames: [],
                longTasks: [],
                proposals: 0,
              });
              continue;
            }
            try {
              await page.reload();
              await page.waitForFunction(() => window.bench?.ready, {}, { timeout: 60000 });
              await frame(page);
              record.interactions.push(await drag(page, name, week, resize));
            } catch (e) {
              record.errors.push(name + ": " + e.message);
            }
          }
          await page.reload();
          await page.waitForFunction(() => window.bench?.ready, {}, { timeout: 60000 });
          await frame(page);
          const event = page.locator('[data-day-grid-event="e0"]').first();
          await event.focus();
          await frame(page);
          record.interactions.push(
            await measure(page, "keyboard-move", async () => {
              await page.keyboard.press("Enter");
              await frame(page);
              await page.keyboard.press("ArrowRight");
              await frame(page);
              await page.keyboard.press("Enter");
            }),
          );
          record.interactions.push(
            await measure(page, "scroll", async () => {
              for (let i = 0; i < 30; i++) {
                await page.mouse.wheel(0, 80);
                await frame(page);
              }
            }),
          );
        } catch (e) {
          record.errors.push(e.message);
        }
        await page.close();
        if (
          record.interactions.some(
            (o) => (o.name.startsWith("drag") || o.name === "resize") && o.ms > 60000,
          )
        ) {
          result.failureCases ??= [];
          result.failureCases.push({
            ...record,
            reason: "30-move gesture exceeded 60-second budget; further timing repetitions omitted",
          });
        }
        await save();
        if (performance.now() - holdStart > 180000) {
          await release();
          await acquire();
        }
        console.log("case", n, density, repeat, record.mountMs, record.errors);
      }
  // Profile the two largest completed input cases, separately from timing runs.
  for (const density of process.argv.includes("--smoke") ? [] : [0.2, 0.7]) {
    const n = 10000;
    if (result.profiles.some((p) => p.n === n && p.density === density && p.path)) continue;
    const p = await browser.newPage({ viewport: result.machine.viewport });
    p.setDefaultTimeout(60000);
    const cdp = await p.context().newCDPSession(p);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    try {
      await p.goto("http://localhost:4313/?n=" + n + "&density=" + density);
      await p.waitForFunction(() => window.bench?.ready, {}, { timeout: 60000 });
      await cdp.send("Profiler.enable");
      await cdp.send("Profiler.setSamplingInterval", { interval: 1000 });
      await cdp.send("Profiler.start");
      await drag(p, "profile-drag", true, false, 10);
      const { profile } = await cdp.send("Profiler.stop");
      const path = dir + "/day-grid-" + n + "-" + density + ".cpuprofile";
      await writeFile(path, JSON.stringify(profile));
      const weights = new Map();
      for (let i = 0; i < (profile.samples || []).length; i++)
        weights.set(
          profile.samples[i],
          (weights.get(profile.samples[i]) || 0) + (profile.timeDeltas[i] || 0),
        );
      result.profiles.push({
        n,
        density,
        path,
        top: profile.nodes
          .map((x) => ({
            function: x.callFrame.functionName,
            url: x.callFrame.url,
            line: x.callFrame.lineNumber + 1,
            selfMs: (weights.get(x.id) || 0) / 1000,
          }))
          .sort((a, b) => b.selfMs - a.selfMs)
          .slice(0, 25),
      });
    } catch (e) {
      result.profiles.push({ n, density, error: e.message });
    }
    await p.close();
    await save();
    if (performance.now() - holdStart > 180000) {
      await release();
      await acquire();
    }
  }

  if (process.argv.includes("--with-mounts")) {
    let mounts = [];
    try {
      mounts = JSON.parse(await readFile(dir + "/day-grid-mounts.json", "utf8"));
    } catch {}
    for (const n of [100, 1000, 10000])
      for (const density of [0.2, 0.7])
        for (const view of ["week", "list"])
          for (let repeat = 0; repeat < 5; repeat++) {
            if (
              mounts.some(
                (m) =>
                  m.n === n &&
                  m.density === density &&
                  m.view === view &&
                  m.repeat === repeat &&
                  !m.error,
              )
            )
              continue;
            const p = await browser.newPage({ viewport: result.machine.viewport });
            const cdp = await p.context().newCDPSession(p);
            const record = { n, density, view, repeat, throttle: 1 };
            mounts.push(record);
            try {
              await p.goto(
                "http://localhost:4313/?n=" + n + "&density=" + density + "&view=" + view,
              );
              await p.waitForFunction(() => window.bench?.ready, {}, { timeout: 60000 });
              Object.assign(
                record,
                await p.evaluate(() => ({
                  mountMs: window.bench.mountMs,
                  nodes: document.querySelectorAll("*").length,
                  eventNodes: document.querySelectorAll("[data-day-grid-event]").length,
                  longTasks: window.bench.longTasks,
                })),
              );
              await cdp.send("HeapProfiler.collectGarbage");
              record.heap = (await cdp.send("Runtime.getHeapUsage")).usedSize;
            } catch (e) {
              record.error = e.message;
            }
            await p.close();
            await writeFile(dir + "/day-grid-mounts.json", JSON.stringify(mounts, null, 2));
            console.log("mount", n, density, view, repeat, record.mountMs, record.error || "");
            if (performance.now() - holdStart > 180000) {
              await release();
              await acquire();
            }
          }
  }

  clearTimeout(watchdog);
} finally {
  await browser.close();
  server.close();
  await release();
  await save();
}
