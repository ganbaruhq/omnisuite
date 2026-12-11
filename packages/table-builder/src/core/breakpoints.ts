import type { ColumnDef } from "./columns.ts";

/** A screen width class: `sm` phones, `md` tablets, `lg` desktops. */
export type Screen = "sm" | "md" | "lg";

/** The narrowest viewport width (px) of each screen, on Tailwind's `md` and `lg` breakpoints. */
export const SCREEN_MIN_WIDTH: Readonly<Record<Screen, number>> = { sm: 0, md: 768, lg: 1024 };

const SCREENS: readonly Screen[] = ["sm", "md", "lg"];

/** The screen a viewport `width` (px) falls in. */
export function screenAt(width: number): Screen {
  return SCREENS.findLast((screen) => width >= SCREEN_MIN_WIDTH[screen]) ?? "sm";
}

/** Whether the screen-width rule lets `column` show on `screen`: from its `minScreen` up. */
export function isShownAt(column: Pick<ColumnDef<never>, "minScreen">, screen: Screen): boolean {
  return SCREENS.indexOf(screen) >= SCREENS.indexOf(column.minScreen ?? "sm");
}
