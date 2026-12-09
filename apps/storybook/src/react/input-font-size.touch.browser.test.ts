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

// Runs in the `touch-browser` project, whose page has a touch screen: `(pointer: coarse)`.
// iOS Safari zooms the page when a focused field's text is under 16px.
const render = useStoryRoot();

it("runs with a coarse pointer", () => {
  expect(matchMedia("(pointer: coarse)").matches).toBe(true);
});

describe.for(viewports)("on a %s viewport", ([, width, viewportHeight]) => {
  beforeEach(async () => {
    await page.viewport(width, viewportHeight);
  });

  it.for(inputControls)("React %s uses 16px text", async ([, story, selector]) => {
    const [element] = await render(story, selector);
    expect(fontSize(element!)).toBe("16px");
  });
});

it.for(controlSizeScales)("React %s keeps the ControlSize heights", async ([, story, selector]) => {
  await page.viewport(1280, 900);
  expect((await render(story, selector)).map(height)).toEqual(controlHeights);
});
