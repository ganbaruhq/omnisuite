// Kept apart from `recipes/sidebar`, whose `cva` call would pull `class-variance-authority` and
// the sidebar's classes into every consumer of `useIsMobile`.
/** Below this viewport width (px) the sidebar opens as a sheet. */
export const sidebarMobileBreakpointPx = 768;
/** The media query that matches viewports below `sidebarMobileBreakpointPx`. */
export const sidebarMobileQuery = `(max-width: ${sidebarMobileBreakpointPx - 1}px)`;
