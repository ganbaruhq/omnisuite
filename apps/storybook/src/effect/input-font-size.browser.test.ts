import { beforeEach, describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import {
  controlHeights,
  controlSizeScales,
  fontSize,
  height,
  inputControls,
  useStoryRoot,
  viewports,
} from "./input-font-size.cases";

// Fine pointer: the desktop sizes stay as they were. See the `.touch` file for coarse pointers.
const render = useStoryRoot();

it("runs with a fine pointer", () => {
  expect(matchMedia("(pointer: fine)").matches).toBe(true);
});

describe.for(viewports.map((viewport, index) => [...viewport, index + 3] as const))(
  "on a %s viewport",
  ([, width, viewportHeight, column]) => {
    beforeEach(async () => {
      await page.viewport(width, viewportHeight);
    });

    it.for(inputControls)("React %s keeps its text size", async (control) => {
      const [element] = await render(control[1], control[2]);
      expect(fontSize(element!)).toBe(control[column]);
    });
  },
);

it.for(controlSizeScales)("React %s keeps the ControlSize heights", async ([, story, selector]) => {
  await page.viewport(1280, 900);
  expect((await render(story, selector)).map(height)).toEqual(controlHeights);
});
