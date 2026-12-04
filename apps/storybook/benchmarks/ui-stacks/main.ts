import "@omnisuite/ui/globals.css";

const root = document.getElementById("root");
if (!root) throw new Error("Missing root");
const container = root;
const params = new URLSearchParams(location.search);
const stack = params.get("stack") === "effect" ? "effect" : "react";
const count = Number(params.get("count") ?? 50);
if (!Number.isSafeInteger(count) || count < 1 || count > 1000) throw new Error("Invalid count");
const module = stack === "react" ? await import("./react") : await import("./effect");
const errors: string[] = [];
addEventListener("error", (event) => errors.push(event.message));
addEventListener("unhandledrejection", (event) => errors.push(String(event.reason)));
const samples: { domMs: number; paintMs: number }[] = [];

const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
const paint = async () => {
  await frame();
  await frame();
};

function verify(revision: number) {
  const rows = Array.from(document.querySelectorAll("[data-row]"));
  if (rows.length !== count) throw new Error(`Expected ${count} rows, got ${rows.length}`);
  rows.forEach((row, index) => {
    const input = row.querySelector('input[aria-label^="Name "]');
    const checkbox = row.querySelector('[role="checkbox"]');
    if (
      !(input instanceof HTMLInputElement) ||
      input.value !== `Collection ${index} / ${revision}`
    ) {
      throw new Error(`Wrong input ${index} at revision ${revision}`);
    }
    if (checkbox?.getAttribute("aria-checked") !== String(revision % 2 === 1)) {
      throw new Error(`Wrong checkbox ${index} at revision ${revision}`);
    }
  });
  if (errors.length) throw new Error(errors.join("\n"));
}

function until(predicate: () => boolean) {
  return new Promise<number>((resolve, reject) => {
    const start = performance.now();
    if (predicate()) {
      resolve(performance.now());
      return;
    }
    const observer = new MutationObserver(() => {
      if (predicate()) {
        observer.disconnect();
        clearTimeout(timeout);
        resolve(performance.now());
      }
    });
    observer.observe(container, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
    });
    const timeout = setTimeout(() => {
      observer.disconnect();
      reject(new Error(`DOM timeout after ${performance.now() - start}ms`));
    }, 10000);
  });
}

const started = performance.now();
const mounted = until(() => document.querySelectorAll("[data-row]").length === count);
module.mount(root, count);
const domMs = (await mounted) - started;
verify(0);
await paint();
const mountSample = { domMs, paintMs: performance.now() - started };

root.addEventListener(
  "pointerdown",
  (event) => {
    if (!(event.target instanceof Element) || !event.target.closest("#update-all")) return;
    const revision = Number(document.getElementById("revision")?.textContent) + 1;
    const start = performance.now();
    void until(() => document.getElementById("revision")?.textContent === String(revision)).then(
      async (ended) => {
        verify(revision);
        await paint();
        samples.push({ domMs: ended - start, paintMs: performance.now() - start });
      },
    );
  },
  true,
);

Object.assign(window, {
  uiStacksBenchmark: { stack, count, mount: mountSample, samples, errors, verify },
});
