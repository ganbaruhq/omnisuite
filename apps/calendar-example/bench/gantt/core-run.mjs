import { mkdir, writeFile, readFile, unlink, rmdir, copyFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
const lock = "/tmp/bench/lock",
  owner = lock + "/owner-gantt";
await mkdir("/tmp/bench", { recursive: true });
while (true) {
  const lastRelease = Number(
    await readFile("/tmp/bench/gantt-last-release", "utf8").catch(() => "0"),
  );
  if (performance.timeOrigin + performance.now() - lastRelease < 300000) {
    await new Promise((r) => setTimeout(r, 3000));
    continue;
  }
  try {
    await mkdir(lock);
    await writeFile(owner, String(process.pid));
    break;
  } catch {
    console.log("Waiting for benchmark lock");
    await new Promise((r) => setTimeout(r, 20000 + Math.floor(Math.random() * 4000)));
  }
}
const started = performance.now();
try {
  try {
    await copyFile("/tmp/bench/gantt-core.json", "/tmp/bench/gantt-core-previous.json");
  } catch {}
  const result = spawnSync(process.execPath, ["/tmp/bench/gantt-core-build/core.mjs"], {
    stdio: "inherit",
    timeout: 180000,
  });
  if (result.status !== 0) throw Error(String(result.error || result.status));
  if (process.argv.includes("--finish-browser")) {
    const browser = spawnSync(
      process.execPath,
      ["bench/gantt/run.mjs", "--resume", "--held-lock"],
      {
        stdio: "inherit",
        env: { ...process.env, GANTT_LOCK_OWNER: String(process.pid) },
        timeout: Math.max(1, Math.min(120000, 280000 - (performance.now() - started))),
      },
    );
    if (browser.status !== 0) throw Error(String(browser.error || browser.status));
  }
} finally {
  if ((await readFile(owner, "utf8").catch(() => "")) === String(process.pid)) {
    await writeFile(
      "/tmp/bench/gantt-last-release",
      String(performance.timeOrigin + performance.now()),
    );
    await unlink(owner);
    await rmdir(lock);
  }
}
