import { Button } from "@omnisuite/ui/components/button";
import { Select, SelectTrigger, SelectValue } from "@omnisuite/ui/components/select";
import { IconSelector } from "@tabler/icons-react";
import { createElement } from "react";
import { expect, it } from "vite-plus/test";
import { useStoryRoot } from "./input-font-size.cases";

const variants = ["default", "outline", "secondary", "ghost", "destructive", "link"] as const;
const sizes = [
  ["xs", 14, 8, 4],
  ["sm", 16, 8, 4],
  ["default", 16, 10, 6],
  ["md", 18, 12, 6],
  ["lg", 20, 14, 8],
] as const;

const render = useStoryRoot();
const trailingIconProps = { "data-icon": "inline-end", "aria-hidden": true };

it.for(sizes)(
  "matches the %s select and button icon size and spacing",
  async ([size, pixels, padding, gap]) => {
    const icons = await render(
      () =>
        createElement(
          "div",
          null,
          createElement(
            Select,
            { defaultValue: "owner" },
            createElement(SelectTrigger, { size }, createElement(SelectValue)),
          ),
          variants.map((variant) =>
            createElement(
              Button,
              { key: variant, variant, size },
              "Owner",
              createElement(IconSelector, trailingIconProps),
            ),
          ),
        ),
      "button svg.tabler-icon-selector",
    );

    expect(icons).toHaveLength(variants.length + 1);
    expect(
      icons.map((icon) => {
        const style = getComputedStyle(icon);
        return [style.width, style.height, style.marginInlineEnd];
      }),
    ).toEqual(
      Array.from({ length: variants.length + 1 }, () => [`${pixels}px`, `${pixels}px`, "-2px"]),
    );

    // Link buttons remove padding, so only compare the box spacing for standard controls.
    for (const icon of icons.slice(0, -1)) {
      const button = icon.closest("button");
      if (!button) throw new Error("Expected a control around the selector icon");
      const style = getComputedStyle(button);
      expect([
        style.paddingBlockStart,
        style.paddingBlockEnd,
        style.paddingInlineStart,
        style.paddingInlineEnd,
        style.columnGap,
      ]).toEqual(["0px", "0px", `${padding}px`, `${padding}px`, `${gap}px`]);
    }
  },
);
