import { chromium } from "playwright";
import { SourceMap } from "node:module";
import { readFile, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";

const base = process.env.BENCH_URL ?? "http://127.0.0.1:4178";
const output =
  process.env.BENCH_OUTPUT ??
  (process.env.BENCH_SMOKE === "1"
    ? "/tmp/omnisuite-ui-stacks-smoke.json"
    : "/tmp/omnisuite-ui-stacks.json");
const count = Number(process.env.BENCH_ROWS ?? 50);
const runs = Number(process.env.BENCH_RUNS ?? 7);
const actions = Number(process.env.BENCH_ACTIONS ?? 10);
const smoke = process.env.BENCH_SMOKE === "1";
const profileOnly = process.env.BENCH_PROFILE_ONLY === "1";
const previous = profileOnly ? JSON.parse(await readFile(output, "utf8")) : undefined;
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  reducedMotion: "reduce",
});
const page = await context.newPage();
const browserErrors = [];
page.on("pageerror", (error) => browserErrors.push(String(error)));
page.on("console", (message) => {
  if (message.type() === "error") browserErrors.push(message.text());
});
const run = async (stack) => {
  browserErrors.length = 0;
  const response = await page.goto(`${base}/?stack=${stack}&count=${count}`, {
    waitUntil: "networkidle",
  });
  if (!response?.ok()) throw new Error(`HTTP failure: ${response?.status()}`);
  await page.waitForFunction(() => "uiStacksBenchmark" in window, null, { timeout: 20000 });
  for (let index = 1; index <= actions; index++) {
    await page.locator("#update-all").click();
    await page.waitForFunction(
      (expected) => window.uiStacksBenchmark.samples.length === expected,
      index,
    );
  }
  const result = await page.evaluate((revision) => {
    window.uiStacksBenchmark.verify(revision);
    const { stack, count, mount, samples, errors } = window.uiStacksBenchmark;
    return { stack, count, mount, samples, errors };
  }, actions);
  if (browserErrors.length || result.errors.length)
    throw new Error(JSON.stringify({ browserErrors, result }));
  return result;
};
const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};
const stats = (values) => ({
  median: median(values),
  min: Math.min(...values),
  max: Math.max(...values),
});
const results = previous?.results ?? [];
try {
  for (const stack of ["react", "effect"]) await run(stack);
  if (!smoke && !profileOnly) {
    for (let index = 0; index < runs; index++) {
      for (const stack of index % 2 ? ["effect", "react"] : ["react", "effect"]) {
        const result = await run(stack);
        results.push(result);
        process.stdout.write(
          `${index + 1}/${runs} ${stack}: mount ${result.mount.domMs.toFixed(2)}ms\n`,
        );
      }
    }
  }
  const profiles = {};
  if (!smoke)
    for (const stack of ["react", "effect"]) {
      await run(stack);
      const client = await context.newCDPSession(page);
      await client.send("Profiler.enable");
      await client.send("Profiler.setSamplingInterval", { interval: 100 });
      await client.send("Profiler.start");
      await page.evaluate(
        async ({ actions }) => {
          const button = document.getElementById("update-all");
          if (!(button instanceof HTMLButtonElement)) throw new Error("Missing update button");
          for (let index = actions + 1; index <= actions + 50; index++) {
            button.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
            button.click();
            const deadline = performance.now() + 10000;
            while (window.uiStacksBenchmark.samples.length < index) {
              if (performance.now() > deadline) throw new Error("Profile update timed out");
              await new Promise((resolve) => requestAnimationFrame(resolve));
            }
          }
        },
        { actions },
      );
      const { profile } = await client.send("Profiler.stop");
      await client.detach();
      const maps = new Map();
      for (const node of profile.nodes) {
        const url = node.callFrame.url;
        if (!url.startsWith(base) || maps.has(url)) continue;
        const response = await page.request.get(url + ".map");
        if (response.ok()) {
          try {
            maps.set(url, new SourceMap(await response.json()));
          } catch {}
        }
      }
      const nodes = new Map(profile.nodes.map((node) => [node.id, node]));
      const parents = new Map();
      for (const node of profile.nodes)
        for (const child of node.children ?? []) parents.set(child, node.id);
      const animationCallers = new Set();
      const bySource = new Map();
      let busyUs = 0;
      for (let index = 0; index < profile.samples.length; index++) {
        const frame = nodes.get(profile.samples[index])?.callFrame;
        if (!frame || ["(idle)", "(root)", "(program)"].includes(frame.functionName)) continue;
        const elapsed = profile.timeDeltas[index];
        if (frame.functionName === "getAnimations") {
          const caller = nodes.get(parents.get(profile.samples[index]))?.callFrame;
          const originalCaller =
            caller && maps.get(caller.url)?.findEntry(caller.lineNumber, caller.columnNumber);
          animationCallers.add(
            originalCaller
              ? `${originalCaller.originalSource}:${originalCaller.originalLine + 1}`
              : caller?.functionName,
          );
        }
        busyUs += elapsed;
        const map = maps.get(frame.url);
        const original = map?.findEntry(frame.lineNumber, frame.columnNumber);
        const source = original?.originalSource ?? (frame.url || frame.functionName);
        bySource.set(source, (bySource.get(source) ?? 0) + elapsed);
      }
      profiles[stack] = {
        busyMs: busyUs / 1000,
        animationCallers: [...animationCallers],
        topSources: [...bySource]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 15)
          .map(([source, us]) => ({ source, selfMs: us / 1000, busyPercent: (us / busyUs) * 100 })),
      };
    }
  const summaries = {};
  for (const stack of ["react", "effect"]) {
    const side = results.filter((result) => result.stack === stack);
    if (!side.length) continue;
    summaries[stack] = {
      mountDomMs: stats(side.map((result) => result.mount.domMs)),
      mountPaintMs: stats(side.map((result) => result.mount.paintMs)),
      actionDomMs: stats(
        side.map((result) => median(result.samples.map((sample) => sample.domMs))),
      ),
      actionPaintMs: stats(
        side.map((result) => median(result.samples.map((sample) => sample.paintMs))),
      ),
    };
  }
  const artifact = {
    date: previous?.date ?? new Date().toISOString(),
    profileDate: new Date().toISOString(),
    browser: browser.version(),
    node: process.version,
    machine: {
      uptime: execFileSync("uptime", { encoding: "utf8" }).trim(),
      cores: execFileSync("sysctl", ["-n", "hw.ncpu"], { encoding: "utf8" }).trim(),
    },
    count,
    runs,
    actionsPerRun: actions,
    errors: browserErrors,
    summaries,
    profiles,
    results,
  };
  await writeFile(output, JSON.stringify(artifact, null, 2));
  process.stdout.write(
    JSON.stringify({ smoke, output, summaries, profiles, errors: browserErrors }, null, 2) + "\n",
  );
} finally {
  await browser.close();
}
