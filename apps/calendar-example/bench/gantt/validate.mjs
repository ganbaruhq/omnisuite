import { chromium } from "playwright";
import { createServer } from "node:http";
import { mkdir, readFile, writeFile, unlink, rmdir } from "node:fs/promises";
const out = "/tmp/bench",
  owner = out + "/lock/owner-gantt";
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
    await writeFile(owner, String(process.pid));
    break;
  } catch {
    console.log("Waiting validation lock");
    await new Promise((r) => setTimeout(r, 20000));
  }
}
let browser, server;
try {
  server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, "http://local").pathname;
      res.setHeader(
        "Content-Type",
        path.endsWith(".js")
          ? "application/javascript"
          : path.endsWith(".css")
            ? "text/css"
            : "text/html",
      );
      res.end(await readFile(out + "/gantt-dist" + (path === "/" ? "/index.html" : path)));
    } catch {
      res.statusCode = 404;
      res.end();
    }
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  browser = await chromium.launch({ headless: true });
  const result = JSON.parse(await readFile(out + "/gantt-results.json", "utf8"));
  result.validation = [];
  for (const c of result.cases)
    for (let run = 0; run < 5; run++) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
      await page.goto(
        "http://127.0.0.1:" + server.address().port + "/?events=" + c.events + "&rows=" + c.rows,
      );
      await page.waitForFunction(() => window.bench?.ready);
      await page.getByRole("button", { name: "Next", exact: true }).click();
      await page.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
      );
      const before = await page.locator("section p").first().textContent();
      await page.evaluate(() => {
        const b = window.bench;
        b.todayStart = performance.now();
        b.todayLatencies = [];
        document.addEventListener(
          "click",
          () => {
            const t = performance.now();
            requestAnimationFrame(() =>
              requestAnimationFrame(() => b.todayLatencies.push(performance.now() - t)),
            );
          },
          { capture: true, once: true },
        );
      });
      await page.getByRole("button", { name: "Today", exact: true }).click();
      await page.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
      );
      const today = await page.evaluate(() => ({
        latencies: window.bench.todayLatencies,
        longTasks: window.bench.longTasks.filter((t) => t.start >= window.bench.todayStart),
        frames: window.bench.frames.filter((f) => f.t >= window.bench.todayStart),
      }));
      const after = await page.locator("section p").first().textContent();
      await page.locator('[aria-expanded="true"]').first().click();
      await page.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
      );
      const check = await page.evaluate(() => ({
        stacked: document
          .querySelector('[data-group-id="g0"]')
          ?.querySelectorAll("[data-timeline-event]").length,
        expanded: document
          .querySelector('[data-group-id="g0"] [aria-expanded]')
          ?.getAttribute("aria-expanded"),
        child: !!document.querySelector('[data-resource-id="r1"]'),
      }));
      result.validation.push({
        events: c.events,
        rows: c.rows,
        run,
        today,
        before,
        after,
        ...check,
      });
      console.log(c.events, c.rows, run, check);
      await writeFile(out + "/gantt-validation.json", JSON.stringify(result.validation, null, 2));
      await page.close();
    }
  await writeFile(out + "/gantt-results.json", JSON.stringify(result, null, 2));
} finally {
  await browser?.close();
  await new Promise((r) => (server ? server.close(r) : r()));
  if ((await readFile(owner, "utf8").catch(() => "")) === String(process.pid)) {
    await writeFile(
      "/tmp/bench/gantt-last-release",
      String(performance.timeOrigin + performance.now()),
    );
    await unlink(owner);
    await rmdir(out + "/lock");
  }
}
