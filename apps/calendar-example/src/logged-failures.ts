import { afterEach, beforeEach, expect, vi } from "vite-plus/test";

// A component that fails is only logged, and blanks its part of the page, so every test that
// imports this also checks that nothing failed.
let failures: string[];
beforeEach(() => {
  failures = [];
  for (const method of ["log", "warn", "error"] as const) {
    const original = console[method].bind(console);
    vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
      const line = args.map(String).join(" ");
      if (/ failed /.test(line)) failures.push(line);
      original(...args);
    });
  }
});

afterEach(() => {
  vi.restoreAllMocks();
  expect(failures).toEqual([]);
});
