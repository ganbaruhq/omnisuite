import { chromium } from "playwright";
import { mkdir, rmdir, unlink, writeFile, readFile } from "node:fs/promises";
import os from "node:os";
import { execFileSync } from "node:child_process";
const output = "/tmp/bench";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const stats = (values) => {
  const s = [...values].sort((a, b) => a - b);
  return {
    median: s[Math.floor(s.length / 2)],
    p95: s[Math.ceil(s.length * 0.95) - 1],
    min: s[0],
    max: s.at(-1),
    n: s.length,
  };
};
let locked = false,
  browser;
const result = {
  environment: {
    cpu: os.cpus()[0].model,
    cores: os.cpus().length,
    memory: os.totalmem(),
    platform: os.platform(),
    release: os.release(),
    node: process.version,
    load: os.loadavg(),
    build: "Vite production, unminified with source maps",
    viewport: { width: 1280, height: 900 },
  },
  core: [],
  browser: [],
  profiles: [],
  failures: [],
};
await mkdir(output, { recursive: true });
try {
  const released = Number(await readFile(output + "/agenda-lock-released", "utf8"));
  while (performance.timeOrigin + performance.now() - released < 300000) {
    console.log("Five-minute lock fairness cooldown");
    await sleep(20000);
  }
} catch (e) {
  if (e.code !== "ENOENT") throw e;
}
while (!locked) {
  try {
    await mkdir(output + "/lock");
    await writeFile(output + "/lock/owner-agenda", String(process.pid));
    locked = true;
  } catch (e) {
    if (e.code !== "EEXIST") throw e;
    console.log("Waiting for shared benchmark lock");
    await sleep(20000);
  }
}
const deadline = setTimeout(
  () => {
    console.error("15-minute lock budget reached");
    process.exitCode = 1;
    browser?.close();
  },
  14 * 60 * 1000,
);
result.environment.loadAtLock = os.loadavg();
result.environment.lockStartEpochMs = performance.timeOrigin + performance.now();
async function checkpoint() {
  await writeFile(output + "/agenda-results.json", JSON.stringify(result, null, 2));
}
async function fresh(count, view, throttle = 1, profile = false) {
  const page = await browser.newPage({ viewport: result.environment.viewport });
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Performance.enable");
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle });
  if (profile) {
    await cdp.send("Profiler.enable");
    await cdp.send("Profiler.setSamplingInterval", { interval: 1000 });
    await cdp.send("Profiler.start");
  }
  await page.goto(`http://127.0.0.1:4314/?count=${count}&view=${view}`);
  await page.waitForFunction(() => window.bench?.ready, {}, { timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  const metrics = await cdp.send("Performance.getMetrics");
  const mount = await page.evaluate(() => {
    const walker = document.createTreeWalker(document, NodeFilter.SHOW_ALL);
    let nodes = 0;
    while (walker.nextNode()) nodes++;
    return {
      ...window.bench,
      allNodes: nodes,
      elements: document.querySelectorAll("*").length,
      rows: document.querySelectorAll("[data-event-id]").length,
      days: document.querySelectorAll("[data-agenda-day]").length,
      sticky: getComputedStyle(document.querySelector("[data-agenda-day]")).position,
      scrollHeight: document.querySelector("[data-agenda-scroll]").scrollHeight,
    };
  });
  mount.heap = metrics.metrics.find((x) => x.name === "JSHeapUsedSize")?.value;
  mount.errors.push(...errors);
  return { page, cdp, mount };
}
async function action(page, name, locator) {
  await page.evaluate(() => {
    window.bench.sample = null;
    document.addEventListener(
      "click",
      () => {
        const start = performance.now();
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            window.bench.sample = {
              ms: performance.now() - start,
              longTasks: window.bench.longTasks.filter((x) => x.start >= start - 1),
            };
          }),
        );
      },
      { capture: true, once: true },
    );
  });
  await locator.click();
  await page.waitForFunction(() => window.bench.sample !== null);
  return {
    name,
    ...(await page.evaluate(() => ({
      ...window.bench.sample,
      view: document.querySelector("[data-agenda-root]").getAttribute("data-agenda-view"),
      rows: document.querySelectorAll("[data-event-id]").length,
      title: document.querySelector("h2").textContent,
    }))),
  };
}
async function scroll(page) {
  await page.locator("[data-agenda-scroll]").hover();
  await page.evaluate(() => {
    window.bench.scrolling = true;
    window.bench.frames = [];
    window.bench.scrollStart = performance.now();
    let previous = performance.now();
    const frame = (t) => {
      window.bench.frames.push(t - previous);
      previous = t;
      if (window.bench.scrolling) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
  for (let i = 0; i < 40; i++) {
    const distance = await page.evaluate(() => {
      const el = document.querySelector("[data-agenda-scroll]");
      return Math.ceil(el.scrollHeight / 35);
    });
    await page.mouse.wheel(0, distance);
    await sleep(17);
  }
  await page.waitForTimeout(100);
  return page.evaluate(() => {
    window.bench.scrolling = false;
    const el = document.querySelector("[data-agenda-scroll]");
    return {
      frames: window.bench.frames,
      longTasks: window.bench.longTasks.filter((x) => x.start >= window.bench.scrollStart),
      scrollTop: el.scrollTop,
      scrollHeight: el.scrollHeight,
      clientHeight: el.clientHeight,
      bottom: Math.abs(el.scrollHeight - el.clientHeight - el.scrollTop) < 2,
    };
  });
}
try {
  execFileSync(process.execPath, ["/tmp/bench/agenda-core/core.mjs"], {
    stdio: "inherit",
    timeout: 360000,
  });
  result.core = JSON.parse(await readFile(output + "/agenda-core.json", "utf8"));
  browser = await chromium.launch({ headless: true });
  result.environment.chromium = browser.version();
  for (const throttle of [1, 4])
    for (const count of throttle === 1 ? [100, 1000, 10000, 50000] : [1000])
      for (const view of ["year", "month", "week"]) {
        for (let repetition = 0; repetition < 5; repetition++) {
          let page;
          try {
            const session = await fresh(count, view, throttle);
            page = session.page;
            const entry = { count, view, throttle, repetition, mount: session.mount, actions: [] };
            entry.scroll = await scroll(page);
            entry.scroll.stats = stats(entry.scroll.frames);
            entry.scroll.over16_7 =
              entry.scroll.frames.filter((v) => Math.round(v * 1000) / 1000 > 16.7).length /
              entry.scroll.frames.length;
            for (const name of ["Next", "Previous", "Next", "Today"])
              entry.actions.push(
                await action(page, name, page.getByRole("button", { name, exact: true })),
              );
            for (const target of ["Month", "Week", "Year"].filter((v) => v.toLowerCase() !== view))
              entry.actions.push(
                await action(
                  page,
                  "switch-" + target,
                  page.getByRole("radio", { name: target, exact: true }),
                ),
              );
            // Back to initial range, then exercise the example's infinite toggle.
            if (
              (await page.locator("[data-agenda-root]").getAttribute("data-agenda-view")) !== view
            )
              await action(
                page,
                "restore",
                page.getByRole("radio", {
                  name: view[0].toUpperCase() + view.slice(1),
                  exact: true,
                }),
              );
            entry.actions.push(await action(page, "infinite-on", page.getByRole("switch")));
            entry.actions.push(await action(page, "infinite-off", page.getByRole("switch")));
            result.browser.push(entry);
            console.log(
              JSON.stringify({
                count,
                view,
                throttle,
                repetition,
                mount: entry.mount.mountMs,
                rows: entry.mount.rows,
                scroll: entry.scroll.stats,
                bottom: entry.scroll.bottom,
              }),
            );
          } catch (e) {
            result.failures.push({ count, view, throttle, repetition, error: String(e) });
            console.error(String(e));
          } finally {
            await page?.close();
            await checkpoint();
          }
        }
      }
  // Profiles collected separately, excluded from timings.
  for (const scenario of ["mount-year-50000", "week-to-year-50000"]) {
    let session;
    try {
      session = await fresh(50000, scenario.startsWith("mount") ? "year" : "week", 1, true);
      if (scenario.startsWith("week")) {
        await session.cdp.send("Profiler.stop");
        await session.cdp.send("Profiler.start");
        await action(
          session.page,
          "switch-Year",
          session.page.getByRole("radio", { name: "Year", exact: true }),
        );
      }
      const { profile } = await session.cdp.send("Profiler.stop");
      await writeFile(output + "/agenda-" + scenario + ".cpuprofile", JSON.stringify(profile));
      const times = new Map();
      for (let i = 0; i < (profile.samples || []).length; i++)
        times.set(
          profile.samples[i],
          (times.get(profile.samples[i]) || 0) + profile.timeDeltas[i] / 1000,
        );
      const top = profile.nodes
        .map((n) => ({
          function: n.callFrame.functionName || "(anonymous)",
          url: n.callFrame.url,
          line: n.callFrame.lineNumber + 1,
          column: n.callFrame.columnNumber,
          selfMs: times.get(n.id) || 0,
        }))
        .sort((a, b) => b.selfMs - a.selfMs)
        .slice(0, 30);
      result.profiles.push({
        scenario,
        top,
        totalMs: (profile.endTime - profile.startTime) / 1000,
      });
    } catch (e) {
      result.failures.push({ scenario, error: String(e) });
    } finally {
      await session?.page.close();
      await checkpoint();
    }
  }
} finally {
  clearTimeout(deadline);
  await browser?.close();
  if (locked) {
    const owner = await readFile(output + "/lock/owner-agenda", "utf8");
    if (owner.toString() === String(process.pid)) {
      await unlink(output + "/lock/owner-agenda");
      await rmdir(output + "/lock");
      await writeFile(
        output + "/agenda-lock-released",
        String(performance.timeOrigin + performance.now()),
      );
    }
  }
  await checkpoint();
}
