import { chromium } from "playwright";
import { mkdir, rmdir, unlink, readFile, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import os from "node:os";
const root = "/tmp/bench",
  owner = root + "/lock/owner-agenda";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  const released = Number(await readFile(root + "/agenda-lock-released", "utf8"));
  while (performance.timeOrigin + performance.now() - released < 300000) {
    console.log("Five-minute lock fairness cooldown");
    await sleep(20000);
  }
} catch (e) {
  if (e.code !== "ENOENT") throw e;
}
for (;;) {
  try {
    await mkdir(root + "/lock");
    await writeFile(owner, String(process.pid));
    break;
  } catch (e) {
    if (e.code !== "EEXIST") throw e;
    console.log("Waiting for lock");
    await sleep(20000);
  }
}
let browser;
try {
  const r = JSON.parse(await readFile(root + "/agenda-results.json", "utf8"));
  r.environment.finalPhaseLoad = os.loadavg();
  // Repeat core in a quiet phase: IDE inspection overlapped part of the initial core run.
  r.coreInitial = r.core;
  execFileSync(process.execPath, [root + "/agenda-core/core.mjs"], {
    stdio: "ignore",
    timeout: 300000,
  });
  r.core = JSON.parse(await readFile(root + "/agenda-core.json", "utf8"));
  r.coreNote =
    "Core repeated in a quiet locked phase because IDE inspections overlapped part of the first run; initial samples retained as coreInitial, final report uses core.";
  browser = await chromium.launch({ headless: true });
  r.additionalProfiles = r.profiles;
  r.profiles = [];
  async function click(page, locator) {
    await page.evaluate(() => {
      window.bench.profileReady = false;
      document.addEventListener(
        "click",
        () =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => (window.bench.profileReady = true)),
          ),
        { capture: true, once: true },
      );
    });
    await locator.click();
    await page.waitForFunction(() => window.bench.profileReady);
  }
  for (const action of ["Today", "infinite-on"]) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    page.setDefaultTimeout(60000);
    await page.goto("http://127.0.0.1:4314/?count=50000&view=year");
    await page.waitForFunction(() => window.bench?.ready);
    await page.evaluate(() => document.fonts.ready);
    if (action === "Today")
      await click(page, page.getByRole("button", { name: "Next", exact: true }));
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Profiler.enable");
    await cdp.send("Profiler.setSamplingInterval", { interval: 1000 });
    await cdp.send("Profiler.start");
    await click(
      page,
      action === "Today"
        ? page.getByRole("button", { name: "Today", exact: true })
        : page.getByRole("switch"),
    );
    const { profile } = await cdp.send("Profiler.stop");
    const scenario = "year-50000-" + action;
    await writeFile(root + "/agenda-" + scenario + ".cpuprofile", JSON.stringify(profile));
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
      .slice(0, 40);
    r.profiles.push({ scenario, top, totalMs: (profile.endTime - profile.startTime) / 1000 });
    console.log(scenario, r.profiles.at(-1).totalMs, top.slice(0, 5));
    await page.close();
  }
  await writeFile(root + "/agenda-results.json", JSON.stringify(r, null, 2));
} finally {
  await browser?.close();
  if ((await readFile(owner, "utf8")).toString() === String(process.pid)) {
    await unlink(owner);
    await rmdir(root + "/lock");
    await writeFile(
      root + "/agenda-lock-released",
      String(performance.timeOrigin + performance.now()),
    );
  }
}
