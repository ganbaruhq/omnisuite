import { chromium } from "playwright";
import { createRequire, SourceMap } from "node:module";
import { readFile, writeFile } from "node:fs/promises";
import { cpus, hostname, loadavg, platform, release, totalmem } from "node:os";
import { gzipSync } from "node:zlib";
import { execFileSync } from "node:child_process";

const base = process.env.BENCH_URL ?? "http://127.0.0.1:4178";
const smoke = process.env.BENCH_SMOKE === "1";
const output =
  process.env.BENCH_OUTPUT ??
  (smoke
    ? "/tmp/omnisuite-ui-stacks-expanded-smoke.json"
    : "/tmp/omnisuite-ui-stacks-expanded.json");
const counts = (process.env.BENCH_ROWS ?? "50,500").split(",").map(Number);
const surfaces = (process.env.BENCH_SURFACES ?? "form,overlays").split(",");
const cssMotionDisabled = process.env.BENCH_DISABLE_CSS_MOTION === "1";
const runs = smoke ? 1 : Number(process.env.BENCH_RUNS ?? 7);
const actions = smoke ? 2 : Number(process.env.BENCH_ACTIONS ?? 10);
const lifecycleCycles = smoke ? 1 : Number(process.env.BENCH_LIFECYCLES ?? 3);
const memoryCycles = smoke ? 2 : Number(process.env.BENCH_MEMORY_CYCLES ?? 10);
const profilesEnabled =
  (!smoke || process.env.BENCH_PROFILE_SMOKE === "1") && process.env.BENCH_PROFILES !== "0";
const cpuRate = Number(process.env.BENCH_CPU_RATE ?? 1);
if (
  surfaces.length === 0 ||
  surfaces.some((surface) => !["form", "overlays"].includes(surface)) ||
  new Set(surfaces).size !== surfaces.length ||
  counts.some((count) => !Number.isSafeInteger(count) || count < 1 || count > 1000) ||
  [runs, actions, lifecycleCycles, memoryCycles].some(
    (value) => !Number.isSafeInteger(value) || value < 1,
  ) ||
  (!smoke && runs < 5) ||
  !Number.isFinite(cpuRate) ||
  cpuRate < 1
)
  throw new Error("Invalid benchmark counts; measured runs require at least five trials");
const stacks = ["react", "effect"];
const machine = () => ({
  hostname: hostname(),
  platform: platform(),
  release: release(),
  cpu: cpus()[0]?.model,
  logicalCores: cpus().length,
  totalMemoryBytes: totalmem(),
  loadAverage: loadavg(),
});
const versions = {};
const uiRequire = createRequire(import.meta.resolve("@omnisuite/ui/components/button"));
for (const name of [
  "react",
  "react-dom",
  "effect",
  "@effect/ui",
  "@effect/ui-kit",
  "@ui-sdk/react",
  "@ui-sdk/core",
  "vite-plus",
  "playwright",
]) {
  try {
    const packagePath = name.startsWith("@ui-sdk/")
      ? uiRequire.resolve(name + "/package.json")
      : import.meta.resolve(name + "/package.json");
    versions[name] = JSON.parse(
      await readFile(packagePath.startsWith("file:") ? new URL(packagePath) : packagePath, "utf8"),
    ).version;
  } catch {
    try {
      versions[name] = JSON.parse(
        await readFile(
          new URL("../../node_modules/" + name + "/package.json", import.meta.url),
          "utf8",
        ),
      ).version;
    } catch {
      versions[name] = "unresolved";
    }
  }
}
let revision;
try {
  revision = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
} catch {
  revision = "unknown";
}

async function bundleSizes() {
  const dist = new URL("./dist/", import.meta.url);
  const manifest = JSON.parse(await readFile(new URL(".vite/manifest.json", dist), "utf8"));
  const result = {};
  for (const stack of stacks) {
    const collect = (includeDynamic) => {
      const found = new Set(),
        visited = new Set();
      const visit = (key) => {
        if (visited.has(key)) return;
        visited.add(key);
        const entry = manifest[key];
        if (!entry) throw new Error("Missing manifest entry " + key);
        found.add(entry.file);
        for (const file of [...(entry.css ?? []), ...(entry.assets ?? [])]) found.add(file);
        for (const child of [
          ...(entry.imports ?? []),
          ...(includeDynamic ? (entry.dynamicImports ?? []) : []),
        ])
          visit(child);
      };
      visit(stack + ".html");
      return found;
    };
    const found = collect(true),
      initial = collect(false);
    const files = [];
    for (const file of [...found].sort()) {
      const content = await readFile(new URL(file, dist));
      files.push({
        file,
        initial: initial.has(file),
        kind: file.endsWith(".js") ? "javascript" : file.endsWith(".css") ? "css" : "asset",
        bytes: content.byteLength,
        gzipBytes: gzipSync(content).byteLength,
      });
    }
    const sum = (kind, initialOnly = false) =>
      files
        .filter((file) => file.kind === kind && (!initialOnly || file.initial))
        .reduce(
          (total, file) => ({
            bytes: total.bytes + file.bytes,
            gzipBytes: total.gzipBytes + file.gzipBytes,
          }),
          { bytes: 0, gzipBytes: 0 },
        );
    result[stack] = {
      files,
      initialJavascript: sum("javascript", true),
      reachableJavascript: sum("javascript"),
      css: sum("css"),
      emittedAssets: sum("asset"),
    };
  }
  return result;
}

const browser = await chromium.launch({ headless: true });
const backgroundBefore = machine();
const results = [];
const profiles = {};
const failures = [];

async function openCase(stack, count, surface, cold = true) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    reducedMotion: "reduce",
  });
  if (cssMotionDisabled) {
    await context.addInitScript(() => {
      const install = () => {
        if (!document.documentElement) return false;
        const style = document.createElement("style");
        style.id = "benchmark-disable-css-motion";
        style.textContent =
          "*,*::before,*::after{animation:none!important;transition:none!important}";
        document.documentElement.append(style);
        return true;
      };
      if (!install()) {
        const observer = new MutationObserver(() => {
          if (install()) observer.disconnect();
        });
        observer.observe(document, { childList: true, subtree: true });
      }
    });
  }
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("requestfailed", (request) =>
    errors.push("Request failed: " + request.url() + " " + request.failure()?.errorText),
  );
  page.on("response", (response) => {
    if (response.status() >= 400) errors.push("HTTP " + response.status() + ": " + response.url());
  });
  const client = await context.newCDPSession(page);
  await client.send("Emulation.setCPUThrottlingRate", { rate: cpuRate });
  if (cold) {
    await client.send("Network.enable");
    await client.send("Network.setCacheDisabled", { cacheDisabled: true });
  }
  const response = await page.goto(`${base}/${stack}.html?count=${count}&surface=${surface}`, {
    waitUntil: "networkidle",
  });
  if (!response?.ok()) throw new Error("Main document failed " + response?.status());
  await page.waitForFunction(() => "uiStacksBenchmark" in window, null, { timeout: 30000 });
  const assertClean = async () => {
    const inPage = await page.evaluate(() => window.uiStacksBenchmark.errors);
    if (errors.length || inPage.length) throw new Error(JSON.stringify({ errors, inPage }));
  };
  await assertClean();
  return { context, page, client, errors, assertClean };
}

async function waitSample(page, expected) {
  await page.waitForFunction(
    (count) => {
      if (window.uiStacksBenchmark.errors.length)
        throw new Error(window.uiStacksBenchmark.errors.join("\n"));
      return window.uiStacksBenchmark.samples.length === count;
    },
    expected,
    { timeout: 20000 },
  );
}

async function formActions(page, repetitions) {
  let sample = 0;
  const input = page.getByRole("textbox", { name: "Name 0", exact: true });
  await input.focus();
  await input.press("End");
  for (let index = 0; index < repetitions; index++) {
    await input.press("a");
    await waitSample(page, ++sample);
  }
  const checkbox = page.getByRole("checkbox", { name: "Select 0", exact: true });
  for (let index = 0; index < repetitions; index++) {
    await checkbox.click();
    await waitSample(page, ++sample);
  }
  for (let index = 0; index < repetitions; index++) {
    await page.locator("#update-all").click();
    await waitSample(page, ++sample);
  }
}

async function overlayActions(page, repetitions) {
  let sample = 0;
  for (let index = 0; index < repetitions; index++) {
    await page.locator("#dialog-trigger").click();
    await waitSample(page, ++sample);
    await page.locator("#dialog-close").click();
    await waitSample(page, ++sample);
    await page.locator("#popover-trigger").click();
    await waitSample(page, ++sample);
    await page.locator("#popover-trigger").click();
    await waitSample(page, ++sample);
    await page.getByRole("combobox", { name: "Workspace role" }).click();
    await waitSample(page, ++sample);
    await page.locator("#select-option-" + (index % 2 ? "viewer" : "editor")).click();
    await waitSample(page, ++sample);
  }
}

async function keyboardChecks(page) {
  try {
    await page.locator("#dialog-trigger").focus();
    await page.keyboard.press("Enter");
    await page.waitForFunction(
      () => {
        const panel = document.getElementById("dialog-panel");
        return (
          String(document.getElementById("dialog-state")?.textContent) === "open" &&
          panel instanceof HTMLElement &&
          panel.getClientRects().length > 0 &&
          panel.contains(document.activeElement)
        );
      },
      undefined,
      { timeout: 2000 },
    );
    await page.keyboard.press("Escape");
    await page.waitForFunction(
      () =>
        String(document.getElementById("dialog-state")?.textContent) === "closed" &&
        document.activeElement?.id === "dialog-trigger",
      undefined,
      { timeout: 2000 },
    );
    await page.getByRole("combobox", { name: "Workspace role" }).focus();
    await page.keyboard.press("Enter");
    await page.waitForFunction(
      () => {
        return (
          String(document.getElementById("select-state")?.textContent) === "open" &&
          document.getElementById("select-option-owner")?.getClientRects().length > 0
        );
      },
      undefined,
      { timeout: 2000 },
    );
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
    await page.keyboard.press("Home");
    await page.waitForFunction(
      () => document.getElementById("select-option-owner")?.hasAttribute("data-highlighted"),
      undefined,
      { timeout: 2000 },
    );
    await page.keyboard.press("Enter");
    await page.waitForFunction(
      () =>
        String(document.getElementById("selected-value")?.textContent) === "owner" &&
        String(document.getElementById("select-state")?.textContent) === "closed" &&
        document.activeElement?.getAttribute("aria-label") === "Workspace role",
      undefined,
      { timeout: 2000 },
    );
    return {
      workflow: "Enter → Home → Enter",
      passed: true,
      dialogEnterEscapeAndFocus: true,
      selectKeyboardSelectionAndFocus: true,
    };
  } catch (error) {
    const diagnostics = await page.evaluate(() => ({
      selected: String(document.getElementById("selected-value")?.textContent),
      selectState: String(document.getElementById("select-state")?.textContent),
      dialogState: String(document.getElementById("dialog-state")?.textContent),
      active: {
        id: document.activeElement?.id,
        role: document.activeElement?.getAttribute("role"),
        label: document.activeElement?.getAttribute("aria-label"),
        activeDescendant: document.activeElement?.getAttribute("aria-activedescendant"),
        text: document.activeElement?.textContent,
      },
      options: Array.from(document.querySelectorAll('[role="option"]')).map((option) => ({
        id: option.id,
        text: option.textContent,
        selected: option.getAttribute("aria-selected"),
        highlighted: option.hasAttribute("data-highlighted"),
        tabIndex: option.getAttribute("tabindex"),
        focused: option === document.activeElement,
        visible: option.getClientRects().length > 0,
      })),
      errors: window.uiStacksBenchmark.errors,
    }));
    await page.keyboard.press("Escape");
    await page.waitForFunction(
      () => String(document.getElementById("select-state")?.textContent) === "closed",
      undefined,
      { timeout: 2000 },
    );
    const alternative = {
      workflow: "Enter → Tab into selected option when popup owns focus → Home → Enter",
      passed: false,
      error: null,
    };
    try {
      await page.getByRole("combobox", { name: "Workspace role" }).focus();
      await page.keyboard.press("Enter");
      await page.waitForFunction(
        () =>
          String(document.getElementById("select-state")?.textContent) === "open" &&
          document.activeElement?.getAttribute("role") === "presentation",
        undefined,
        { timeout: 2000 },
      );
      await page.keyboard.press("Tab");
      await page.waitForFunction(
        () => document.activeElement?.getAttribute("role") === "option",
        undefined,
        { timeout: 2000 },
      );
      await page.keyboard.press("Home");
      await page.waitForFunction(
        () =>
          document.activeElement?.id === "select-option-owner" &&
          document.activeElement.hasAttribute("data-highlighted"),
        undefined,
        { timeout: 2000 },
      );
      await page.keyboard.press("Enter");
      await page.waitForFunction(
        () =>
          String(document.getElementById("selected-value")?.textContent) === "owner" &&
          String(document.getElementById("select-state")?.textContent) === "closed" &&
          document.activeElement?.getAttribute("aria-label") === "Workspace role",
        undefined,
        { timeout: 2000 },
      );
      alternative.passed = true;
    } catch (alternativeError) {
      alternative.error = String(alternativeError);
    } finally {
      await page.keyboard.press("Escape");
      await page.waitForFunction(
        () => String(document.getElementById("select-state")?.textContent) === "closed",
        undefined,
        { timeout: 2000 },
      );
    }
    return {
      workflow: "Enter → Home → Enter",
      passed: false,
      error: String(error),
      diagnostics,
      alternative,
    };
  }
}

async function lifecycle(page, cycles) {
  const mounts = [],
    unmounts = [];
  for (let index = 0; index < cycles; index++) {
    unmounts.push(await page.evaluate(() => window.uiStacksBenchmark.unmount()));
    mounts.push(await page.evaluate(() => window.uiStacksBenchmark.mountAgain()));
  }
  return { mounts, unmounts };
}

async function retainedMemory(page, client, cycles) {
  const collect = async () => {
    await client.send("HeapProfiler.collectGarbage");
    const heap = await client.send("Runtime.getHeapUsage");
    const dom = await client.send("Memory.getDOMCounters");
    return { usedJsHeapBytes: heap.usedSize, totalJsHeapBytes: heap.totalSize, ...dom };
  };
  const mounted = await collect();
  await page.evaluate(() => window.uiStacksBenchmark.unmount());
  const before = await collect();
  for (let index = 0; index < cycles; index++) {
    await page.evaluate(async () => {
      await window.uiStacksBenchmark.mountAgain();
      await window.uiStacksBenchmark.unmount();
    });
  }
  const after = await collect();
  return {
    cycles,
    mounted,
    before,
    after,
    retainedJsHeapDeltaBytes: after.usedJsHeapBytes - before.usedJsHeapBytes,
    domNodeDelta: after.nodes - before.nodes,
    listenerDelta: after.jsEventListeners - before.jsEventListeners,
  };
}

async function runCase(stack, count, surface, trial) {
  const session = await openCase(stack, count, surface);
  try {
    const initial = await session.page.evaluate(() => {
      const api = window.uiStacksBenchmark;
      return {
        mount: api.mount,
        startup: {
          ...api.startup,
          navigation: performance.getEntriesByType("navigation")[0]?.toJSON(),
        },
      };
    });
    if (surface === "form") await formActions(session.page, actions);
    else await overlayActions(session.page, actions);
    await session.page.evaluate(() => window.uiStacksBenchmark.verify());
    const interactions = await session.page.evaluate(() => window.uiStacksBenchmark.samples);
    const keyboard = surface === "overlays" ? await keyboardChecks(session.page) : undefined;
    const cycles = await lifecycle(session.page, lifecycleCycles);
    const memory = await retainedMemory(session.page, session.client, memoryCycles);
    await session.assertClean();
    return {
      trial,
      stack,
      rows: surface === "form" ? count : 0,
      surface,
      ...initial,
      interactions,
      lifecycle: cycles,
      memory,
      ...(keyboard ? { keyboard } : {}),
      errors: [],
    };
  } finally {
    await session.context.close();
  }
}

async function profile(stack, count, scenario) {
  const surface = scenario === "overlays" ? "overlays" : "form";
  const session = await openCase(stack, count, surface, false);
  try {
    await session.client.send("Profiler.enable");
    await session.client.send("Profiler.setSamplingInterval", { interval: 100 });
    await session.client.send("Profiler.start");
    const repetitions = smoke ? 2 : 30;
    await session.page.evaluate(
      async ({ scenario, repetitions }) => {
        const wait = async (expected) => {
          const deadline = performance.now() + 20000;
          while (window.uiStacksBenchmark.samples.length < expected) {
            if (window.uiStacksBenchmark.errors.length)
              throw new Error(window.uiStacksBenchmark.errors.join("\n"));
            if (performance.now() > deadline) throw new Error("Profile action timeout");
            await new Promise((resolve) => requestAnimationFrame(resolve));
          }
        };
        const click = (id) => {
          const element =
            id === "select-trigger"
              ? document.querySelector('[data-slot="select-trigger"][aria-label="Workspace role"]')
              : document.getElementById(id);
          if (!(element instanceof HTMLElement)) throw new Error("Missing " + id);
          element.focus();
          element.dispatchEvent(
            new PointerEvent("pointerdown", {
              bubbles: true,
              pointerType: "mouse",
              button: 0,
              buttons: 1,
            }),
          );
          element.dispatchEvent(
            new PointerEvent("pointerup", {
              bubbles: true,
              pointerType: "mouse",
              button: 0,
              buttons: 0,
            }),
          );
          element.click();
        };
        let sample = 0;
        for (let index = 0; index < repetitions; index++) {
          if (scenario === "bulk") {
            click("update-all");
            await wait(++sample);
          } else if (scenario === "typing") {
            const input = document.querySelector('input[aria-label="Name 0"]');
            if (!(input instanceof HTMLInputElement)) throw new Error("Missing text field");
            const setter = Object.getOwnPropertyDescriptor(
              HTMLInputElement.prototype,
              "value",
            )?.set;
            if (!setter) throw new Error("Missing native input setter");
            setter.call(input, input.value + "a");
            input.dispatchEvent(
              new InputEvent("input", {
                bubbles: true,
                composed: true,
                inputType: "insertText",
                data: "a",
              }),
            );
            await wait(++sample);
          } else {
            for (const id of [
              "dialog-trigger",
              "dialog-close",
              "popover-trigger",
              "popover-trigger",
              "select-trigger",
              "select-option-" + (index % 2 ? "viewer" : "editor"),
            ]) {
              click(id);
              await wait(++sample);
            }
          }
        }
        window.uiStacksBenchmark.verify();
      },
      { scenario, repetitions },
    );
    const { profile: cpu } = await session.client.send("Profiler.stop");
    const maps = new Map();
    for (const node of cpu.nodes) {
      const url = node.callFrame.url;
      if (!url.startsWith(base) || maps.has(url)) continue;
      const response = await session.page.request.get(url + ".map");
      if (response.ok()) maps.set(url, new SourceMap(await response.json()));
    }
    const nodes = new Map(cpu.nodes.map((node) => [node.id, node]));
    const parents = new Map();
    for (const node of cpu.nodes)
      for (const child of node.children ?? []) parents.set(child, node.id);
    const callers = new Set(),
      sources = new Map();
    let busyUs = 0;
    for (let index = 0; index < cpu.samples.length; index++) {
      const frame = nodes.get(cpu.samples[index])?.callFrame;
      if (!frame || ["(idle)", "(root)", "(program)"].includes(frame.functionName)) continue;
      const elapsed = cpu.timeDeltas[index];
      busyUs += elapsed;
      const original = maps.get(frame.url)?.findEntry(frame.lineNumber, frame.columnNumber);
      const source = original?.originalSource ?? (frame.url || frame.functionName);
      sources.set(source, (sources.get(source) ?? 0) + elapsed);
      if (frame.functionName === "getAnimations") {
        const caller = nodes.get(parents.get(cpu.samples[index]))?.callFrame;
        const originalCaller =
          caller && maps.get(caller.url)?.findEntry(caller.lineNumber, caller.columnNumber);
        callers.add(
          originalCaller
            ? `${originalCaller.originalSource}:${originalCaller.originalLine + 1}`
            : caller?.functionName,
        );
      }
    }
    await session.assertClean();
    return {
      stack,
      rows: surface === "form" ? count : 0,
      scenario,
      sampledActions: scenario === "overlays" ? repetitions * 6 : repetitions,
      busyMs: busyUs / 1000,
      animationCallers: [...callers],
      topSources: [...sources]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 20)
        .map(([source, us]) => ({ source, selfMs: us / 1000, busyPercent: (us / busyUs) * 100 })),
    };
  } finally {
    await session.context.close();
  }
}

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};
const stats = (values) => ({
  median: median(values),
  min: Math.min(...values),
  max: Math.max(...values),
  trials: values.length,
});
function summarize(items) {
  const output = {};
  for (const stack of stacks)
    for (const rows of [...counts, 0]) {
      const group = items.filter((item) => item.stack === stack && item.rows === rows);
      if (!group.length) continue;
      const kinds = [
        ...new Set(group.flatMap((item) => item.interactions.map((sample) => sample.kind))),
      ];
      output[`${stack}:${rows}`] = {
        startupReadyMs: stats(group.map((item) => item.startup.readyMs)),
        fontsReadyMs: stats(group.map((item) => item.startup.fontsReadyMs)),
        mountDomMs: stats(group.map((item) => item.mount.domMs)),
        mountPaintMs: stats(group.map((item) => item.mount.paintMs)),
        interactions: Object.fromEntries(
          kinds.map((kind) => [
            kind,
            {
              domMs: stats(
                group.map((item) =>
                  median(
                    item.interactions
                      .filter((sample) => sample.kind === kind)
                      .map((sample) => sample.domMs),
                  ),
                ),
              ),
              paintMs: stats(
                group.map((item) =>
                  median(
                    item.interactions
                      .filter((sample) => sample.kind === kind)
                      .map((sample) => sample.paintMs),
                  ),
                ),
              ),
            },
          ]),
        ),
        remountDomMs: stats(
          group.map((item) => median(item.lifecycle.mounts.map((sample) => sample.domMs))),
        ),
        unmountDomMs: stats(
          group.map((item) => median(item.lifecycle.unmounts.map((sample) => sample.domMs))),
        ),
        mountedJsHeapBytes: stats(group.map((item) => item.memory.mounted.usedJsHeapBytes)),
        retainedJsHeapDeltaBytes: stats(group.map((item) => item.memory.retainedJsHeapDeltaBytes)),
        domNodeDelta: stats(group.map((item) => item.memory.domNodeDelta)),
      };
    }
  return output;
}

try {
  const bundles = await bundleSizes();
  const cases = [
    ...counts.map((count) => ({ count, surface: "form" })),
    { count: 50, surface: "overlays" },
  ].filter((item) => surfaces.includes(item.surface));
  if (!smoke)
    for (const item of cases)
      for (const stack of stacks) await runCase(stack, item.count, item.surface, "warmup");
  for (let trial = 0; trial < runs; trial++) {
    for (const item of cases)
      for (const stack of trial % 2 ? [...stacks].reverse() : stacks) {
        const result = await runCase(stack, item.count, item.surface, trial + 1);
        results.push(result);
        process.stdout.write(
          `${trial + 1}/${runs} ${stack} ${item.surface} ${item.count}: verified\n`,
        );
      }
  }
  if (profilesEnabled)
    for (const scenario of [
      ...(surfaces.includes("form") ? ["bulk", "typing"] : []),
      ...(surfaces.includes("overlays") ? ["overlays"] : []),
    ])
      for (const stack of stacks) {
        const count = Math.max(...counts);
        profiles[`${stack}:${scenario}`] = await profile(stack, count, scenario);
        process.stdout.write(`profile ${stack} ${scenario}: verified\n`);
      }
  const artifact = {
    schemaVersion: 2,
    date: new Date().toISOString(),
    smoke,
    metadata: {
      revision,
      browser: browser.version(),
      node: process.version,
      versions,
      effectPreviewCommit: "dec1ca9f98b9ab7687cd962bf70e488607239fa3",
      hostBefore: backgroundBefore,
      hostAfter: machine(),
      config: {
        counts,
        surfaces,
        cssMotionDisabled,
        runs,
        actionsPerKind: actions,
        lifecycleCycles,
        memoryCycles,
        viewport: { width: 1280, height: 900 },
        reducedMotion: "reduce",
        coldBrowserCache: true,
        cpuThrottleRate: cpuRate,
        reactRowMemoization: true,
        decisionThresholdPercent: 20,
        profilesExcludedFromTiming: true,
      },
      limitations: [
        "Paint is a two-rAF proxy, not pixel presentation",
        "Startup is local-origin cold browser cache, not WAN latency",
        "DOM timestamps exclude value assertions; paint proxy includes them",
        "Bundle assets are emitted footprint, not necessarily transferred font subsets",
        "Both entries include representative form and overlay components, not intrinsic library package size",
        "Memory is forced-GC retained JS heap, not total/native memory; delta alone does not prove a leak",
        "CPU throttle is a browser simulation, not a mobile device measurement",
        "SSR and hydration unsupported for matched Effect-in-React path",
        "CSS motion control disables CSS animations/transitions only, not Web Animations API or JavaScript lifecycle delays",
      ],
    },
    bundles,
    summaries: summarize(results),
    profiles,
    results,
    keyboardFailures: results
      .filter((item) => item.keyboard?.passed === false)
      .map((item) => ({ stack: item.stack, trial: item.trial, ...item.keyboard })),
    failures,
  };
  await writeFile(output, JSON.stringify(artifact, null, 2) + "\n");
  process.stdout.write(
    JSON.stringify(
      { output, smoke, completedCases: results.length, failures, summaries: artifact.summaries },
      null,
      2,
    ) + "\n",
  );
} catch (error) {
  failures.push(String(error));
  await writeFile(
    output,
    JSON.stringify(
      {
        schemaVersion: 2,
        date: new Date().toISOString(),
        smoke,
        metadata: {
          browser: browser.version(),
          hostBefore: backgroundBefore,
          hostAfter: machine(),
        },
        results,
        profiles,
        failures,
      },
      null,
      2,
    ) + "\n",
  );
  throw error;
} finally {
  await browser.close();
}
