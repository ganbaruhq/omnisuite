import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
const child = spawn(
  process.execPath,
  [
    fileURLToPath(new URL("./run.mjs", import.meta.url)),
    "--browser-only",
    "--resume",
    "--with-mounts",
  ],
  { stdio: "inherit" },
);
child.on("exit", (code) => {
  process.exitCode = code ?? 1;
});
