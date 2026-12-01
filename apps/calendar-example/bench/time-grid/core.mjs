import { timeGridLayout } from "@omnisuite/calendar-core";
import { generate, decoded, geometry, anchor, timeZone } from "./data.mjs";
import { performance } from "node:perf_hooks";
import { writeFileSync, mkdirSync } from "node:fs";
import { mkdir, rmdir, writeFile, access, unlink, readFile } from "node:fs/promises";
const percentile = (a, p) => [...a].sort((a, b) => a - b)[Math.ceil(a.length * p) - 1];
const results = [];
await mkdir("/tmp/bench", { recursive: true });
for (;;) {
  const last = await readFile("/tmp/bench/time-grid-last-release", "utf8").catch(() => "0");
  if (process.hrtime.bigint() - BigInt(last.toString()) >= 300000000000n) break;
  console.log("Respecting 300 s cooldown");
  await new Promise((resolve) => setTimeout(resolve, 20000));
}
for (;;) {
  try {
    await mkdir("/tmp/bench/lock");
    await writeFile("/tmp/bench/lock/owner-time-grid", String(process.pid));
    break;
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    console.log("Waiting for benchmark lock");
    await new Promise((resolve) => setTimeout(resolve, 20000));
  }
}
const leaseStart = performance.now();
try {
  for (const density of ["typical", "dense"])
    for (const count of [100, 1000, 10000, 50000])
      for (const view of ["week", "day"]) {
        const events = decoded(generate(count, density));
        const options = { events, anchor, timeZone, view, minEventMinutes: 40 };
        for (let i = 0; i < 5; i++) timeGridLayout(options);
        const runs = [];
        let layout;
        for (let i = 0; i < 30; i++) {
          if (performance.now() - leaseStart > 270000) throw Error("Lock lease reached 4.5 min");
          const start = performance.now();
          layout = timeGridLayout(options);
          runs.push(performance.now() - start);
        }
        const row = {
          count,
          density,
          view,
          median: percentile(runs, 0.5),
          p95: percentile(runs, 0.95),
          runs,
          ...geometry(layout),
        };
        results.push(row);
        console.log(JSON.stringify({ ...row, runs: undefined }));
        mkdirSync("/tmp/bench", { recursive: true });
        writeFileSync("/tmp/bench/time-grid-core.json", JSON.stringify(results, null, 2));
      }
} finally {
  try {
    await access("/tmp/bench/lock/owner-time-grid");
    await unlink("/tmp/bench/lock/owner-time-grid");
    await rmdir("/tmp/bench/lock");
    await writeFile("/tmp/bench/time-grid-last-release", process.hrtime.bigint().toString());
  } catch (error) {
    console.error("Could not release owned benchmark lock", error);
    process.exitCode = 1;
  }
}
