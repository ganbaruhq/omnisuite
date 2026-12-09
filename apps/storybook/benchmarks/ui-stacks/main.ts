import "@omnisuite/ui/globals.css";
import { seedRows, type Mount, type Row, type Stack, type Surface } from "./shared";

type Sample = { kind: string; domMs: number; paintMs: number; controlsChanged: number };
const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
const paint = async () => {
  await frame();
  await frame();
};
const visible = (selector: string) =>
  Array.from(document.querySelectorAll(selector)).some(
    (element) =>
      element instanceof HTMLElement &&
      element.getClientRects().length > 0 &&
      getComputedStyle(element).visibility !== "hidden",
  );
const text = (id: string) => document.getElementById(id)?.textContent ?? "";

export async function start(stack: Stack, mountStack: Mount) {
  const root = document.getElementById("root");
  if (!root) throw new Error("Missing root");
  const container = root;
  const params = new URLSearchParams(location.search);
  const count = Number(params.get("count") ?? 50);
  const surface: Surface = params.get("surface") === "overlays" ? "overlays" : "form";
  if (!Number.isSafeInteger(count) || count < 1 || count > 1000) throw new Error("Invalid count");
  const errors: string[] = [];
  addEventListener("error", (event) => errors.push(event.message));
  addEventListener("unhandledrejection", (event) => errors.push(String(event.reason)));
  const samples: Sample[] = [];
  let expectedRows: Row[] = seedRows(count);
  let revision = 0;
  let dispose: (() => Promise<void>) | undefined;
  let pending = false;

  function until(predicate: () => boolean) {
    return new Promise<number>((resolve, reject) => {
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
      observer.observe(document.body, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
      });
      const timeout = setTimeout(() => {
        observer.disconnect();
        reject(new Error("DOM update timed out"));
      }, 15000);
    });
  }

  function verifyForm() {
    const rows = Array.from(document.querySelectorAll("[data-row]"));
    if (rows.length !== count) throw new Error(`Expected ${count} rows, got ${rows.length}`);
    rows.forEach((row, index) => {
      const expected = expectedRows[index];
      const input = row.querySelector('input[aria-label^="Name "]');
      const checkbox = row.querySelector('[role="checkbox"]');
      if (!expected || !(input instanceof HTMLInputElement) || input.value !== expected.name)
        throw new Error(`Wrong input ${index}`);
      if (checkbox?.getAttribute("aria-checked") !== String(expected.checked))
        throw new Error(`Wrong checkbox ${index}`);
    });
    if (
      text("revision") !== String(revision) ||
      text("first-name") !== expectedRows[0]?.name ||
      text("first-checked") !== String(expectedRows[0]?.checked)
    )
      throw new Error("Model commit outputs differ from controls");
  }

  function verify() {
    if (errors.length) throw new Error(errors.join("\n"));
    if (surface === "form") verifyForm();
    else {
      for (const id of ["dialog-state", "popover-state", "select-state", "selected-value"])
        if (!document.getElementById(id)) throw new Error(`Missing ${id}`);
    }
  }

  function begin(
    kind: string,
    predicate: () => boolean,
    controlsChanged: number,
    afterPaint?: () => void,
  ) {
    if (pending) {
      errors.push(`Overlapping action ${kind}`);
      return;
    }
    pending = true;
    const started = performance.now();
    void until(predicate)
      .then(async (ended) => {
        verify();
        await paint();
        afterPaint?.();
        samples.push({
          kind,
          domMs: ended - started,
          paintMs: performance.now() - started,
          controlsChanged,
        });
      })
      .catch((error: unknown) => errors.push(String(error)))
      .finally(() => {
        pending = false;
      });
  }

  document.addEventListener(
    "input",
    (event) => {
      if (
        !(event.target instanceof HTMLInputElement) ||
        event.target.getAttribute("aria-label") !== "Name 0"
      )
        return;
      const first = expectedRows[0];
      if (!first) return;
      first.name = event.target.value;
      begin("typing", () => text("first-name") === first.name, 1);
    },
    true,
  );

  document.addEventListener(
    "pointerdown",
    (event) => {
      if (!(event.target instanceof Element)) return;
      const target = event.target;
      if (target.closest("#update-all")) {
        revision += 1;
        expectedRows = expectedRows.map((row) => ({
          ...row,
          name: `Collection ${row.id} / ${revision}`,
          checked: revision % 2 === 1,
        }));
        begin("bulk", () => text("revision") === String(revision), count * 2);
      } else if (target.closest('[role="checkbox"][aria-label="Select 0"]')) {
        const first = expectedRows[0];
        if (!first) return;
        first.checked = !first.checked;
        begin("checkbox", () => text("first-checked") === String(first.checked), 1);
      } else if (target.closest("#dialog-trigger")) {
        begin(
          "dialog-open",
          () => text("dialog-state") === "open" && visible("#dialog-panel"),
          1,
          () => {
            if (!document.getElementById("dialog-panel")?.contains(document.activeElement))
              throw new Error("Dialog did not receive focus");
          },
        );
      } else if (target.closest("#dialog-close")) {
        begin(
          "dialog-close",
          () => text("dialog-state") === "closed" && !visible("#dialog-panel"),
          1,
          () => {
            if (document.activeElement?.id !== "dialog-trigger")
              throw new Error("Dialog did not restore trigger focus");
          },
        );
      } else if (target.closest("#popover-trigger")) {
        const open = text("popover-state") !== "open";
        begin(
          open ? "popover-open" : "popover-close",
          () =>
            text("popover-state") === (open ? "open" : "closed") &&
            visible("#popover-panel") === open,
          1,
        );
      } else if (target.closest('[data-slot="select-trigger"][aria-label="Workspace role"]')) {
        begin(
          "select-open",
          () => text("select-state") === "open" && visible('[role="option"]'),
          1,
          () => {
            if (
              Array.from(document.querySelectorAll('[role="option"]')).filter(
                (element) => element.getClientRects().length,
              ).length !== 3
            )
              throw new Error("Select did not render all options");
          },
        );
      } else {
        const option = target.closest('[id^="select-option-"]');
        if (option) {
          const selected = option.id.slice("select-option-".length);
          begin(
            "select-pick",
            () =>
              text("selected-value") === selected &&
              text("select-state") === "closed" &&
              !visible('[role="option"]'),
            1,
            () => {
              if (document.activeElement?.getAttribute("aria-label") !== "Workspace role")
                throw new Error("Select did not restore trigger focus");
            },
          );
        }
      }
    },
    true,
  );

  async function mount() {
    if (dispose) throw new Error("Already mounted");
    expectedRows = seedRows(count);
    revision = 0;
    const started = performance.now();
    const mounted = until(() =>
      surface === "form"
        ? document.querySelectorAll("[data-row]").length === count
        : document.getElementById("selected-value") !== null,
    );
    dispose = mountStack(container, { count, surface });
    const domMs = (await mounted) - started;
    verify();
    await paint();
    return {
      kind: "mount",
      domMs,
      paintMs: performance.now() - started,
      controlsChanged: surface === "form" ? count * 2 : 3,
    };
  }

  async function unmount() {
    if (!dispose) throw new Error("Not mounted");
    const started = performance.now();
    const current = dispose;
    dispose = undefined;
    await current();
    await until(
      () =>
        container.childElementCount === 0 &&
        !visible("#dialog-panel, #popover-panel, [role=option]"),
    );
    if (document.querySelectorAll("[data-row]").length)
      throw new Error("Rows remained after unmount");
    const domMs = performance.now() - started;
    await paint();
    return {
      kind: "unmount",
      domMs,
      paintMs: performance.now() - started,
      controlsChanged: surface === "form" ? count * 2 : 3,
    };
  }

  const mountSample = await mount();
  const readyMs = performance.now();
  await document.fonts.ready;
  const fontsReadyMs = performance.now();
  const navigation = performance.getEntriesByType("navigation")[0];
  const resources = performance
    .getEntriesByType("resource")
    .filter((entry) => entry instanceof PerformanceResourceTiming)
    .map((entry) => ({
      url: entry.name,
      transferBytes: entry.transferSize,
      encodedBytes: entry.encodedBodySize,
      decodedBytes: entry.decodedBodySize,
      durationMs: entry.duration,
    }));
  Object.assign(window, {
    uiStacksBenchmark: {
      stack,
      count,
      surface,
      mount: mountSample,
      samples,
      errors,
      verify,
      mountAgain: mount,
      unmount,
      startup: { readyMs, fontsReadyMs, navigation: navigation?.toJSON(), resources },
    },
  });
}
