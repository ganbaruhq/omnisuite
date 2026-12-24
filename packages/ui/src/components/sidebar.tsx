import * as React from "react";
import { mergeProps, renderElement, type PartProps } from "@ui-sdk/react/primitive";
import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";

import { useIsMobile } from "@omnisuite/ui/hooks/use-mobile";
import { Button } from "@omnisuite/ui/components/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@omnisuite/ui/components/collapsible";
import { Input } from "@omnisuite/ui/components/input";
import { Popover, PopoverContent, PopoverTrigger } from "@omnisuite/ui/components/popover";
import { Separator } from "@omnisuite/ui/components/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@omnisuite/ui/components/sheet";
import { Skeleton } from "@omnisuite/ui/components/skeleton";
import { textVariants } from "@omnisuite/ui/components/text";
import {
  sidebarAnimationDuration,
  sidebarContainerBorderedClasses,
  sidebarContainerClasses,
  sidebarContainerPaddedClasses,
  sidebarContentClasses,
  sidebarDefaultWidthPx,
  sidebarEasing,
  sidebarFooterClasses,
  sidebarGapClasses,
  sidebarGapIconClasses,
  sidebarGapIconPaddedClasses,
  sidebarGroupClasses,
  sidebarGroupContentClasses,
  sidebarGroupLabelClasses,
  sidebarHeaderClasses,
  sidebarInnerClasses,
  sidebarInsetClasses,
  sidebarMenuButtonVariants,
  sidebarMenuClasses,
  sidebarMenuItemClasses,
  sidebarMobileClasses,
  sidebarMobileInnerClasses,
  sidebarRootClasses,
  sidebarStaticClasses,
  sidebarWidthIcon,
  sidebarWidthMobile,
  sidebarWrapperClasses,
} from "@omnisuite/ui/lib/recipes/sidebar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@omnisuite/ui/components/tooltip";
import { IconLayoutSidebar } from "@tabler/icons-react";

const SIDEBAR_COOKIE_NAME = "sidebar_state";
const SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;
// Drag-to-resize bounds (px), matching Kumo's resizable sidebar.
const SIDEBAR_MIN_WIDTH_PX = 200;
const SIDEBAR_MAX_WIDTH_PX = 320;
/**
 * Dragging inward holds the sidebar at its min width; it collapses only once the
 * pointer is this close to the sidebar's outer edge (the screen edge), and a
 * collapsed drag re-opens once the pointer is back past the larger mark. The
 * gap between the two keeps a pointer resting near the edge from flickering.
 */
const SIDEBAR_DRAG_COLLAPSE_PX = 48;
const SIDEBAR_DRAG_REOPEN_PX = 72;
const SIDEBAR_RESIZE_KEYBOARD_STEP_PX = 10;
/** Pointer travel before a press on the rail counts as a drag instead of a click. */
const SIDEBAR_DRAG_THRESHOLD_PX = 3;
const SIDEBAR_KEYBOARD_SHORTCUT = "b";
const SIDEBAR_HOVER_OPEN_DELAY_MS = 40;
const SIDEBAR_HOVER_CLOSE_DELAY_MS = 120;
const SIDEBAR_HOVER_OPEN_DURATION = "220ms";
const SIDEBAR_HOVER_CLOSE_DURATION = "180ms";
const SIDEBAR_HOVER_EASING = "cubic-bezier(0.16, 1, 0.3, 1)";
const OPEN_POPUP_SELECTOR = '[aria-haspopup][aria-expanded="true"], [data-popup-open]';
const SIDEBAR_TRIGGER_SELECTOR = '[data-sidebar="trigger"]';

function isOverSidebarTrigger(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest(SIDEBAR_TRIGGER_SELECTOR)) return true;
  const footer = target.closest('[data-sidebar="footer"]');
  return Boolean(footer?.querySelector(SIDEBAR_TRIGGER_SELECTOR));
}

function isFocusVisible(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  try {
    return target.matches(":focus-visible");
  } catch {
    return false;
  }
}

type SidebarHoverContextValue = {
  expandOnHover: boolean;
  hoverExpanded: boolean;
  /** Collapsing leaves an icon rail (`collapsible="icon"`), so items go icon-only with tooltips and flyouts. */
  iconRail: boolean;
};

const SidebarHoverContext = React.createContext<SidebarHoverContextValue>({
  expandOnHover: false,
  hoverExpanded: false,
  iconRail: true,
});

type SidebarContextProps = {
  state: "expanded" | "collapsed";
  open: boolean;
  setOpen: (open: boolean) => void;
  openMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  isMobile: boolean;
  toggleSidebar: () => void;
  width: number;
  setWidth: (width: number) => void;
  isResizing: boolean;
  setIsResizing: (isResizing: boolean) => void;
};

const SidebarContext = React.createContext<SidebarContextProps | null>(null);

function useSidebar() {
  const context = React.useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider.");
  }

  return context;
}

function SidebarProvider({
  defaultOpen = true,
  defaultWidth = sidebarDefaultWidthPx,
  open: openProp,
  onOpenChange: setOpenProp,
  className,
  style,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  defaultOpen?: boolean;
  /** The desktop sidebar's starting width (px), before any drag; kept within the drag bounds. */
  defaultWidth?: number;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const isMobile = useIsMobile();
  const [openMobile, setOpenMobile] = React.useState(false);

  // This is the internal state of the sidebar.
  // We use openProp and setOpenProp for control from outside the component.
  const [_open, _setOpen] = React.useState(defaultOpen);
  const open = openProp ?? _open;
  const setOpen = React.useCallback(
    (value: boolean | ((value: boolean) => boolean)) => {
      const openState = typeof value === "function" ? value(open) : value;
      if (setOpenProp) {
        setOpenProp(openState);
      } else {
        _setOpen(openState);
      }

      // This sets the cookie to keep the sidebar state.
      document.cookie = `${SIDEBAR_COOKIE_NAME}=${openState}; path=/; max-age=${SIDEBAR_COOKIE_MAX_AGE}`;
    },
    [setOpenProp, open],
  );

  // Helper to toggle the sidebar.
  const toggleSidebar = React.useCallback(() => {
    return isMobile ? setOpenMobile((open) => !open) : setOpen((open) => !open);
  }, [isMobile, setOpen, setOpenMobile]);

  // Adds a keyboard shortcut to toggle the sidebar.
  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === SIDEBAR_KEYBOARD_SHORTCUT && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        toggleSidebar();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleSidebar]);

  // We add a state so that we can do data-state="expanded" or "collapsed".
  // This makes it easier to style the sidebar with Tailwind classes.
  const state = open ? "expanded" : "collapsed";

  const [width, setWidthState] = React.useState(() =>
    Math.round(Math.min(Math.max(defaultWidth, SIDEBAR_MIN_WIDTH_PX), SIDEBAR_MAX_WIDTH_PX)),
  );
  const [isResizing, setIsResizing] = React.useState(false);
  const setWidth = React.useCallback((next: number) => {
    setWidthState(Math.round(Math.min(Math.max(next, SIDEBAR_MIN_WIDTH_PX), SIDEBAR_MAX_WIDTH_PX)));
  }, []);

  const contextValue = React.useMemo<SidebarContextProps>(
    () => ({
      state,
      open,
      setOpen,
      isMobile,
      openMobile,
      setOpenMobile,
      toggleSidebar,
      width,
      setWidth,
      isResizing,
      setIsResizing,
    }),
    [
      state,
      open,
      setOpen,
      isMobile,
      openMobile,
      setOpenMobile,
      toggleSidebar,
      width,
      setWidth,
      isResizing,
    ],
  );

  return (
    <SidebarContext.Provider value={contextValue}>
      <div
        data-slot="sidebar-wrapper"
        data-resizing={isResizing || undefined}
        style={
          {
            "--sidebar-width": `${width}px`,
            "--sidebar-width-icon": sidebarWidthIcon,
            // Follow the pointer 1:1 while dragging; animate everything else.
            "--sidebar-animation-duration": isResizing ? "0ms" : sidebarAnimationDuration,
            "--sidebar-easing": sidebarEasing,
            ...style,
          } as React.CSSProperties
        }
        className={cn(sidebarWrapperClasses, className)}
        {...props}
      >
        {children}
      </div>
    </SidebarContext.Provider>
  );
}

function Sidebar({
  side = "left",
  variant = "sidebar",
  collapsible = "offcanvas",
  expandOnHover = false,
  className,
  children,
  dir,
  ref,
  onPointerEnter,
  onPointerLeave,
  onFocusCapture,
  onBlurCapture,
  ...props
}: React.ComponentProps<"div"> & {
  side?: "left" | "right";
  variant?: "sidebar" | "floating" | "inset";
  collapsible?: "offcanvas" | "icon" | "none";
  /**
   * When `collapsible="icon"`, hovering the collapsed rail expands the fixed sidebar
   * over the page without moving `SidebarInset`, instead of using tooltips and flyouts.
   */
  expandOnHover?: boolean;
}) {
  const { isMobile, state, openMobile, setOpenMobile, isResizing } = useSidebar();
  const canExpandOnHover = expandOnHover && collapsible === "icon" && !isMobile;
  const [hoverExpanded, setHoverExpanded] = React.useState(false);
  const [hoverAnimating, setHoverAnimating] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const pointerInsideRef = React.useRef(false);
  const prevOpenRef = React.useRef(state === "expanded");
  const suppressHoverRef = React.useRef(false);
  const openTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const setContainerRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      containerRef.current = node;
      if (typeof ref === "function") {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    },
    [ref],
  );

  const clearHoverTimers = React.useCallback(() => {
    if (openTimerRef.current !== null) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const hasOpenPopup = React.useCallback(() => {
    return Boolean(containerRef.current?.querySelector(OPEN_POPUP_SELECTOR));
  }, []);

  const scheduleHoverCollapse = React.useCallback(() => {
    if (openTimerRef.current !== null) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null;
      if (!pointerInsideRef.current && !hasOpenPopup()) {
        setHoverExpanded(false);
      }
    }, SIDEBAR_HOVER_CLOSE_DELAY_MS);
  }, [hasOpenPopup]);

  React.useEffect(() => {
    const isExpanded = state === "expanded";
    if (prevOpenRef.current && !isExpanded && pointerInsideRef.current) {
      suppressHoverRef.current = true;
    }
    prevOpenRef.current = isExpanded;
    if (!canExpandOnHover || isExpanded || isResizing) {
      clearHoverTimers();
      setHoverExpanded(false);
      setHoverAnimating(false);
      if (isExpanded) {
        suppressHoverRef.current = false;
      }
    }
  }, [canExpandOnHover, state, isResizing, clearHoverTimers]);

  React.useEffect(() => clearHoverTimers, [clearHoverTimers]);

  // Keep the hover-expanded sidebar open while a portaled dropdown/popover owned by it
  // is open, then collapse once the popup closes if the pointer is outside.
  React.useEffect(() => {
    if (!hoverExpanded) return;
    const container = containerRef.current;
    if (!container || typeof MutationObserver === "undefined") return;

    const observer = new MutationObserver(() => {
      if (!pointerInsideRef.current && !hasOpenPopup()) {
        scheduleHoverCollapse();
      }
    });
    observer.observe(container, {
      subtree: true,
      attributes: true,
      attributeFilter: ["aria-expanded", "data-popup-open"],
    });
    return () => observer.disconnect();
  }, [hoverExpanded, hasOpenPopup, scheduleHoverCollapse]);

  const hoverContext = React.useMemo(
    () => ({ expandOnHover: canExpandOnHover, hoverExpanded, iconRail: collapsible === "icon" }),
    [canExpandOnHover, hoverExpanded, collapsible],
  );

  if (collapsible === "none") {
    return (
      <div
        ref={ref}
        data-slot="sidebar"
        className={cn(sidebarStaticClasses, className)}
        onPointerEnter={onPointerEnter}
        onPointerLeave={onPointerLeave}
        onFocusCapture={onFocusCapture}
        onBlurCapture={onBlurCapture}
        {...props}
      >
        {children}
      </div>
    );
  }

  if (isMobile) {
    return (
      <Sheet open={openMobile} onOpenChange={setOpenMobile} {...props}>
        <SheetContent
          dir={dir}
          data-sidebar="sidebar"
          data-slot="sidebar"
          data-mobile="true"
          className={sidebarMobileClasses}
          style={
            {
              "--sidebar-width": sidebarWidthMobile,
            } as React.CSSProperties
          }
          side={side}
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Sidebar</SheetTitle>
            <SheetDescription>Displays the mobile sidebar.</SheetDescription>
          </SheetHeader>
          <div className={sidebarMobileInnerClasses}>{children}</div>
        </SheetContent>
      </Sheet>
    );
  }

  const scheduleHoverOpen = (target: EventTarget | null) => {
    if (state !== "collapsed" || hoverExpanded || suppressHoverRef.current) return;
    if (isOverSidebarTrigger(target)) {
      if (openTimerRef.current !== null) {
        clearTimeout(openTimerRef.current);
        openTimerRef.current = null;
      }
      return;
    }
    if (openTimerRef.current === null) {
      openTimerRef.current = setTimeout(() => {
        openTimerRef.current = null;
        if (pointerInsideRef.current && !suppressHoverRef.current) {
          setHoverAnimating(true);
          setHoverExpanded(true);
        }
      }, SIDEBAR_HOVER_OPEN_DELAY_MS);
    }
  };

  const handlePointerEnter = (event: React.PointerEvent<HTMLDivElement>) => {
    onPointerEnter?.(event);
    if (!canExpandOnHover || event.pointerType === "touch" || isResizing) return;
    pointerInsideRef.current = true;
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  // `pointerenter` targets the container itself, so use bubbling `pointerover` / `pointermove`
  // to inspect the actual element under the pointer and skip `[data-sidebar="trigger"]`.
  const handlePointerOver = (event: React.PointerEvent<HTMLDivElement>) => {
    props.onPointerOver?.(event);
    if (!canExpandOnHover || event.pointerType === "touch" || isResizing) return;
    pointerInsideRef.current = true;
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (!hoverExpanded) {
      scheduleHoverOpen(event.target);
    }
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    props.onPointerMove?.(event);
    if (!canExpandOnHover || event.pointerType === "touch" || isResizing) return;
    if (pointerInsideRef.current && !hoverExpanded) {
      scheduleHoverOpen(event.target);
    }
  };

  const handlePointerLeave = (event: React.PointerEvent<HTMLDivElement>) => {
    onPointerLeave?.(event);
    if (!canExpandOnHover || event.pointerType === "touch") return;
    pointerInsideRef.current = false;
    suppressHoverRef.current = false;
    if (openTimerRef.current !== null) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (hoverExpanded && !hasOpenPopup()) {
      scheduleHoverCollapse();
    }
  };

  const handleFocusCapture = (event: React.FocusEvent<HTMLDivElement>) => {
    onFocusCapture?.(event);
    if (!canExpandOnHover || state !== "collapsed" || isResizing) return;
    if (isOverSidebarTrigger(event.target)) return;
    if (isFocusVisible(event.target)) {
      clearHoverTimers();
      setHoverAnimating(true);
      setHoverExpanded(true);
    }
  };

  const handleBlurCapture = (event: React.FocusEvent<HTMLDivElement>) => {
    onBlurCapture?.(event);
    if (!canExpandOnHover || !hoverExpanded) return;
    const nextFocus = event.relatedTarget;
    if (nextFocus instanceof Node && containerRef.current?.contains(nextFocus)) return;
    if (!pointerInsideRef.current && !hasOpenPopup()) {
      scheduleHoverCollapse();
    }
  };

  const handleContainerTransitionEnd = (event: React.TransitionEvent<HTMLDivElement>) => {
    props.onTransitionEnd?.(event);
    if (event.target === containerRef.current && event.propertyName === "width" && !hoverExpanded) {
      setHoverAnimating(false);
    }
  };

  const visualCollapsed = state === "collapsed" && !hoverExpanded;
  const overlayShadowClass =
    side === "left"
      ? "group-data-[hover-expanded]:shadow-[4px_0_24px_-4px_rgb(0_0_0/0.08)] dark:group-data-[hover-expanded]:shadow-[4px_0_24px_-4px_rgb(0_0_0/0.35)]"
      : "group-data-[hover-expanded]:shadow-[-4px_0_24px_-4px_rgb(0_0_0/0.08)] dark:group-data-[hover-expanded]:shadow-[-4px_0_24px_-4px_rgb(0_0_0/0.35)]";
  const hoverMotionStyle =
    canExpandOnHover && state === "collapsed" && (hoverExpanded || hoverAnimating)
      ? ({
          "--sidebar-animation-duration": hoverExpanded
            ? SIDEBAR_HOVER_OPEN_DURATION
            : SIDEBAR_HOVER_CLOSE_DURATION,
          "--sidebar-easing": SIDEBAR_HOVER_EASING,
        } as React.CSSProperties)
      : undefined;

  return (
    <SidebarHoverContext.Provider value={hoverContext}>
      <div
        className={sidebarRootClasses}
        data-state={state}
        data-collapsible={visualCollapsed ? collapsible : ""}
        data-hover-expanded={hoverExpanded ? "" : undefined}
        data-variant={variant}
        data-side={side}
        data-slot="sidebar"
        style={hoverMotionStyle}
      >
        {/* This is what handles the sidebar gap on desktop */}
        <div
          data-slot="sidebar-gap"
          className={cn(
            sidebarGapClasses,
            variant === "floating" || variant === "inset"
              ? sidebarGapIconPaddedClasses
              : sidebarGapIconClasses,
            canExpandOnHover &&
              (variant === "floating" || variant === "inset"
                ? "group-data-[hover-expanded]:w-[calc(var(--sidebar-width-icon)+(--spacing(4)))]"
                : "group-data-[hover-expanded]:w-(--sidebar-width-icon)"),
          )}
        />
        <div
          ref={setContainerRef}
          data-slot="sidebar-container"
          data-side={side}
          onPointerEnter={handlePointerEnter}
          onPointerLeave={handlePointerLeave}
          onFocusCapture={handleFocusCapture}
          onBlurCapture={handleBlurCapture}
          className={cn(
            sidebarContainerClasses,
            // Adjust the padding for floating and inset variants.
            variant === "floating" || variant === "inset"
              ? sidebarContainerPaddedClasses
              : sidebarContainerBorderedClasses,
            canExpandOnHover &&
              cn(
                "z-30 transition-[left,right,width,box-shadow] will-change-[width]",
                overlayShadowClass,
              ),
            className,
          )}
          {...props}
          onPointerOver={handlePointerOver}
          onPointerMove={handlePointerMove}
          onTransitionEnd={handleContainerTransitionEnd}
        >
          <div data-sidebar="sidebar" data-slot="sidebar-inner" className={sidebarInnerClasses}>
            {children}
          </div>
        </div>
      </div>
    </SidebarHoverContext.Provider>
  );
}

/** Toggles the sidebar. Pass an icon as `children` to replace the default. */
function SidebarTrigger({
  className,
  onClick,
  children,
  ...props
}: React.ComponentProps<typeof Button>) {
  const { toggleSidebar } = useSidebar();

  return (
    <Button
      data-sidebar="trigger"
      data-slot="sidebar-trigger"
      variant="ghost"
      size="icon"
      className={cn(className)}
      onClick={(event, details) => {
        onClick?.(event, details);
        toggleSidebar();
      }}
      {...props}
    >
      {children ?? <IconLayoutSidebar />}
      <span className="sr-only">Toggle Sidebar</span>
    </Button>
  );
}

/**
 * Edge handle. Click toggles the sidebar; drag resizes it (Kumo behaviour):
 * - expanded, drag inward: stops at the min width, then collapses once the pointer
 *   is near the screen edge
 * - collapsed, drag outward away from the edge → expands and keeps tracking
 * Arrow keys resize by 10px, Home collapses, End expands to the max width.
 */
function SidebarRail({
  className,
  onPointerDown,
  onKeyDown,
  ...props
}: React.ComponentProps<"button">) {
  const { toggleSidebar, open, setOpen, width, setWidth, isResizing, setIsResizing, isMobile } =
    useSidebar();

  React.useEffect(() => {
    return () => {
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, []);

  // Collapsed sidebars cannot be dragged; keep mounted only while finishing an active
  // inward drag so pointerup still cleans up cursor and resizing state.
  if (!open && !isResizing) {
    return null;
  }

  const handlePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    onPointerDown?.(event);
    if (event.defaultPrevented || event.button !== 0 || isMobile || !open) return;
    event.preventDefault();

    const rail = event.currentTarget;
    const side = rail.closest<HTMLElement>("[data-side]")?.dataset.side === "right" ? -1 : 1;
    const startX = event.clientX;
    const startWidth =
      rail
        .closest("[data-slot=sidebar]")
        ?.querySelector("[data-slot=sidebar-container]")
        ?.getBoundingClientRect().width ?? width;
    let collapsed = !open;
    let dragging = false;
    rail.setPointerCapture(event.pointerId);

    const handleMove = (move: PointerEvent) => {
      const delta = (move.clientX - startX) * side;
      if (!dragging) {
        if (Math.abs(delta) < SIDEBAR_DRAG_THRESHOLD_PX) return;
        dragging = true;
        setIsResizing(true);
        document.body.style.cursor = "col-resize";
        document.body.style.userSelect = "none";
      }
      const next = startWidth + delta;
      if (collapsed) {
        if (next >= SIDEBAR_DRAG_REOPEN_PX) {
          collapsed = false;
          setOpen(true);
          setWidth(next);
        }
        return;
      }
      if (next < SIDEBAR_DRAG_COLLAPSE_PX) {
        collapsed = true;
        setOpen(false);
        return;
      }
      // Between the edge mark and the min width, setWidth holds it at the min width.
      setWidth(next);
    };

    const handleUp = () => {
      rail.removeEventListener("pointermove", handleMove);
      rail.removeEventListener("pointerup", handleUp);
      rail.removeEventListener("pointercancel", handleUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      if (dragging) setIsResizing(false);
      else toggleSidebar();
    };

    rail.addEventListener("pointermove", handleMove);
    rail.addEventListener("pointerup", handleUp);
    rail.addEventListener("pointercancel", handleUp);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const right = event.currentTarget.closest<HTMLElement>("[data-side]")?.dataset.side === "right";
    const grow = right ? "ArrowLeft" : "ArrowRight";
    const shrink = right ? "ArrowRight" : "ArrowLeft";
    if (event.key === grow) {
      event.preventDefault();
      if (open) setWidth(width + SIDEBAR_RESIZE_KEYBOARD_STEP_PX);
      else setOpen(true);
    } else if (event.key === shrink) {
      event.preventDefault();
      if (width - SIDEBAR_RESIZE_KEYBOARD_STEP_PX < SIDEBAR_MIN_WIDTH_PX) setOpen(false);
      else setWidth(width - SIDEBAR_RESIZE_KEYBOARD_STEP_PX);
    } else if (event.key === "Home") {
      event.preventDefault();
      setOpen(false);
    } else if (event.key === "End") {
      event.preventDefault();
      setOpen(true);
      setWidth(SIDEBAR_MAX_WIDTH_PX);
    }
  };

  return (
    <button
      type="button"
      data-sidebar="rail"
      data-slot="sidebar-rail"
      aria-label="Resize sidebar"
      title="Drag to resize, click to toggle"
      onPointerDown={handlePointerDown}
      onKeyDown={handleKeyDown}
      className={cn(
        "absolute inset-y-0 z-20 hidden w-4 cursor-col-resize touch-none transition-all duration-(--sidebar-animation-duration) ease-(--sidebar-easing) outline-hidden will-change-transform motion-reduce:transition-none group-data-[side=left]:-right-4 group-data-[side=right]:left-0 after:absolute after:inset-y-0 after:start-1/2 after:w-[2px] hover:after:bg-sidebar-border focus-visible:after:bg-sidebar-ring in-data-resizing:after:bg-sidebar-border sm:flex ltr:-translate-x-1/2 rtl:-translate-x-1/2",
        "group-data-[collapsible=offcanvas]:translate-x-0 group-data-[collapsible=offcanvas]:after:left-full hover:group-data-[collapsible=offcanvas]:bg-sidebar",
        "[[data-side=left][data-collapsible=offcanvas]_&]:-right-2",
        "[[data-side=right][data-collapsible=offcanvas]_&]:-left-2",
        className,
      )}
      {...props}
    />
  );
}

function SidebarInset({ className, ...props }: React.ComponentProps<"main">) {
  return (
    <main data-slot="sidebar-inset" className={cn(sidebarInsetClasses, className)} {...props} />
  );
}

function SidebarInput({ className, ...props }: React.ComponentProps<typeof Input>) {
  return (
    <Input
      data-slot="sidebar-input"
      data-sidebar="input"
      className={cn("h-8 w-full border-input bg-muted/20 dark:bg-muted/30", className)}
      {...props}
    />
  );
}

function SidebarHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-header"
      data-sidebar="header"
      className={cn(sidebarHeaderClasses, className)}
      {...props}
    />
  );
}

function SidebarFooter({ className, children, ...props }: React.ComponentProps<"div">) {
  if (React.Children.toArray(children).length === 0) {
    return null;
  }

  return (
    <div
      data-slot="sidebar-footer"
      data-sidebar="footer"
      className={cn(sidebarFooterClasses, className)}
      {...props}
    >
      {children}
    </div>
  );
}

function SidebarSeparator({ className, ...props }: React.ComponentProps<typeof Separator>) {
  return (
    <Separator
      data-slot="sidebar-separator"
      data-sidebar="separator"
      className={cn("mx-2 w-auto bg-sidebar-border", className)}
      {...props}
    />
  );
}

function SidebarContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-content"
      data-sidebar="content"
      className={cn(sidebarContentClasses, className)}
      {...props}
    />
  );
}

function SidebarGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-group"
      data-sidebar="group"
      className={cn(sidebarGroupClasses, className)}
      {...props}
    />
  );
}

function SidebarGroupLabel({
  className,
  render,
  ...props
}: PartProps<"div"> & React.ComponentProps<"div">) {
  return renderElement(
    "div",
    mergeProps(
      {
        className: cn(
          // Kumo group label: 13px medium, muted (Text `secondary` `sm` `bold`).
          textVariants({ variant: "secondary", size: "sm" }),
          sidebarGroupLabelClasses,
          className,
        ),
      },
      props,
      { "data-slot": "sidebar-group-label", "data-sidebar": "group-label" },
    ),
    render,
  );
}

function SidebarGroupAction({
  className,
  render,
  ...props
}: PartProps<"button"> & React.ComponentProps<"button">) {
  return renderElement(
    "button",
    mergeProps(
      {
        className: cn(
          "absolute top-3.5 right-3 flex aspect-square w-5 items-center justify-center rounded-md p-0 text-sidebar-foreground ring-sidebar-ring outline-hidden transition-transform group-data-[collapsible=icon]:hidden after:absolute after:-inset-2 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 md:after:hidden [&>svg]:size-4 [&>svg]:shrink-0",
          className,
        ),
      },
      props,
      { "data-slot": "sidebar-group-action", "data-sidebar": "group-action" },
    ),
    render,
  );
}

function SidebarGroupContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-group-content"
      data-sidebar="group-content"
      className={cn(sidebarGroupContentClasses, className)}
      {...props}
    />
  );
}

function SidebarMenu({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="sidebar-menu"
      data-sidebar="menu"
      className={cn(sidebarMenuClasses, className)}
      {...props}
    />
  );
}

function SidebarMenuItem({ className, ...props }: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="sidebar-menu-item"
      data-sidebar="menu-item"
      className={cn(sidebarMenuItemClasses, className)}
      {...props}
    />
  );
}

function SidebarMenuButton({
  render,
  isActive = false,
  variant = "default",
  size = "default",
  tooltip,
  className,
  ...props
}: PartProps<"button"> &
  React.ComponentProps<"button"> & {
    isActive?: boolean;
    tooltip?: string | React.ComponentProps<typeof TooltipContent>;
  } & VariantProps<typeof sidebarMenuButtonVariants>) {
  const { isMobile, state } = useSidebar();
  const { expandOnHover, iconRail } = React.useContext(SidebarHoverContext);
  const showTooltip =
    Boolean(tooltip) && iconRail && state === "collapsed" && !isMobile && !expandOnHover;
  const comp = renderElement(
    "button",
    mergeProps(
      {
        className: cn(
          sidebarMenuButtonVariants({
            variant,
            size,
          }),
          className,
        ),
        "data-slot": "sidebar-menu-button",
        "data-sidebar": "menu-button",
        "data-size": size,
        "data-active": isActive ? "" : undefined,
      },
      props,
    ),
    !showTooltip ? render : <TooltipTrigger {...(render === undefined ? {} : { render })} />,
  );

  if (!showTooltip || !tooltip) {
    return comp;
  }

  const tooltipProps = typeof tooltip === "string" ? { children: tooltip } : tooltip;

  return (
    <Tooltip>
      {comp}
      <TooltipContent side="right" align="center" {...tooltipProps} />
    </Tooltip>
  );
}

/**
 * Trailing icon on a menu row (e.g. "…" for a menu). Looks like a bare icon,
 * no hover fill, but stays a native button so it is focusable and opens a
 * `DropdownMenuTrigger` on click, Enter or Space; the row keeps its highlight
 * while the menu is open.
 */
function SidebarMenuAction({
  className,
  render,
  showOnHover = false,
  ...props
}: PartProps<"button"> &
  React.ComponentProps<"button"> & {
    showOnHover?: boolean;
  }) {
  return renderElement(
    "button",
    mergeProps(
      {
        className: cn(
          "absolute top-1/2 right-1 flex size-7 cursor-default -translate-y-1/2 items-center justify-center rounded-sm p-0 text-muted-foreground ring-sidebar-ring outline-hidden transition-colors group-data-[collapsible=icon]:hidden after:absolute after:-inset-2 hover:text-sidebar-accent-foreground aria-expanded:text-sidebar-accent-foreground focus-visible:ring-2 md:after:hidden [&>svg]:size-4 [&>svg]:shrink-0",
          showOnHover &&
            "group-focus-within/menu-item:opacity-100 group-hover/menu-item:opacity-100 peer-data-active/menu-button:text-foreground aria-expanded:opacity-100 md:opacity-0",
          className,
        ),
      },
      props,
      { "data-slot": "sidebar-menu-action", "data-sidebar": "menu-action" },
    ),
    render,
  );
}

function SidebarMenuBadge({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-menu-badge"
      data-sidebar="menu-badge"
      className={cn(
        "pointer-events-none absolute right-1 flex h-5 min-w-5 items-center justify-center rounded-[calc(var(--radius-sm)-2px)] px-1 text-xs font-medium text-muted-foreground tabular-nums select-none group-data-[collapsible=icon]:hidden peer-hover/menu-button:text-sidebar-accent-foreground peer-data-[size=default]/menu-button:top-1.5 peer-data-[size=lg]/menu-button:top-2.5 peer-data-[size=sm]/menu-button:top-1.5 peer-data-active/menu-button:text-foreground",
        className,
      )}
      {...props}
    />
  );
}

function SidebarMenuSkeleton({
  className,
  showIcon = false,
  ...props
}: React.ComponentProps<"div"> & {
  showIcon?: boolean;
}) {
  // Random width between 50 to 90%.
  const [width] = React.useState(() => {
    return `${Math.floor(Math.random() * 40) + 50}%`;
  });

  return (
    <div
      data-slot="sidebar-menu-skeleton"
      data-sidebar="menu-skeleton"
      className={cn("flex h-8 items-center gap-2 rounded-md px-2", className)}
      {...props}
    >
      {showIcon && <Skeleton className="size-4 rounded-md" data-sidebar="menu-skeleton-icon" />}
      <Skeleton
        className="h-4 max-w-(--skeleton-width) flex-1"
        data-sidebar="menu-skeleton-text"
        style={
          {
            "--skeleton-width": width,
          } as React.CSSProperties
        }
      />
    </div>
  );
}

// Animates height auto → 0 (via `interpolate-size`) when the sidebar goes to
// icon mode, instead of a `display: none` jump. A 1fr → 0fr grid-row transition
// was tried and snaps to the padding on the first frame.
function SidebarMenuSub({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <div
      data-slot="sidebar-menu-sub-wrapper"
      className="overflow-hidden [interpolate-size:allow-keywords] transition-[height,opacity] duration-(--sidebar-animation-duration) ease-(--sidebar-easing) motion-reduce:transition-none group-data-[collapsible=icon]:h-0 group-data-[collapsible=icon]:opacity-0"
    >
      <ul
        data-slot="sidebar-menu-sub"
        data-sidebar="menu-sub"
        className={cn("relative flex min-w-0 flex-col gap-1 pt-1", className)}
        {...props}
      />
    </div>
  );
}

function SidebarMenuSubItem({ className, ...props }: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="sidebar-menu-sub-item"
      data-sidebar="menu-sub-item"
      className={cn("group/menu-sub-item relative ml-2", className)}
      {...props}
    />
  );
}

function SidebarMenuSubButton({
  render,
  size = "md",
  isActive = false,
  className,
  ...props
}: PartProps<"a"> &
  React.ComponentProps<"a"> & {
    size?: "sm" | "md";
    isActive?: boolean;
  }) {
  return renderElement(
    "a",
    mergeProps(
      {
        className: cn(
          "flex h-7.5 min-w-0 cursor-default items-center gap-1.5 overflow-hidden rounded-item py-0 pr-3 pl-3 font-medium text-foreground/65 ring-sidebar-ring outline-hidden hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-inset active:bg-sidebar-accent active:text-sidebar-accent-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-[size=md]:text-[13px] data-[size=sm]:text-xs data-active:bg-sidebar-primary/10 data-active:font-medium data-active:text-sidebar-primary data-active:hover:bg-sidebar-primary/15 data-active:hover:text-sidebar-primary [&>span:last-child]:truncate [&>svg]:size-4 [&>svg]:shrink-0",
          className,
        ),
      },
      props,
      {
        "data-slot": "sidebar-menu-sub-button",
        "data-sidebar": "menu-sub-button",
        "data-size": size,
        "data-active": isActive ? "" : undefined,
      },
    ),
    render,
  );
}

type SidebarMenuCollapsibleContextValue = {
  iconOnly: boolean;
  highlightTrigger: boolean;
  active: boolean;
  closeFlyout: () => void;
};

const SidebarMenuCollapsibleContext =
  React.createContext<SidebarMenuCollapsibleContextValue | null>(null);

function useSidebarMenuCollapsible(part: string) {
  const context = React.useContext(SidebarMenuCollapsibleContext);
  if (!context) {
    throw new Error(`${part} must be used within a SidebarMenuCollapsible.`);
  }
  return context;
}

const currentSubItemSelector = '[aria-current="page"], [data-active]';

// Brings the current sub-item into view as the list mounts: when the sidebar starts to
// expand (not once it has finished) and when the flyout opens, which on hover moves no focus.
function scrollCurrentSubItemIntoView(list: HTMLUListElement | null) {
  if (!list) {
    return;
  }
  const frame = requestAnimationFrame(() => {
    const current = list.querySelector<HTMLElement>(currentSubItemSelector);
    // `scrollIntoView` is missing in jsdom.
    current?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  });
  return () => cancelAnimationFrame(frame);
}

/**
 * A menu item with a sub-menu. While the sidebar shows labels, the sub-menu folds under
 * the item like a `Collapsible`, and `open`, `defaultOpen` and `onOpenChange` work as
 * there. Collapsed to icons, the sub-menu opens in a flyout beside the rail on hover,
 * click or keyboard, and the item is highlighted while `active`, which says one of its
 * sub-items is the current page.
 */
function SidebarMenuCollapsible({
  active = false,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof Collapsible>, "className" | "render" | "children"> & {
  active?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  const { state, isMobile } = useSidebar();
  const { expandOnHover, hoverExpanded, iconRail } = React.useContext(SidebarHoverContext);
  // The mobile sidebar is a sheet that always shows labels, whatever `state` says.
  // When `expandOnHover` is enabled, hovering expands the whole sidebar instead of a flyout.
  // An off-canvas sidebar keeps its full layout while hidden (and while shown over the page).
  const iconOnly = iconRail && state === "collapsed" && !isMobile && !expandOnHover;
  const highlightTrigger = iconRail && state === "collapsed" && !isMobile && !hoverExpanded;
  // Owned here so the fold survives a trip to icon mode and back.
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const [flyoutOpen, setFlyoutOpen] = React.useState(false);
  const closeFlyout = React.useCallback(() => setFlyoutOpen(false), []);
  const context = React.useMemo(
    () => ({ iconOnly, highlightTrigger, active, closeFlyout }),
    [iconOnly, highlightTrigger, active, closeFlyout],
  );

  return (
    <SidebarMenuCollapsibleContext.Provider value={context}>
      {iconOnly ? (
        <SidebarMenuItem className={className}>
          <Popover
            open={flyoutOpen}
            onOpenChange={setFlyoutOpen}
            openOnHover
            delay={80}
            closeDelay={150}
          >
            {children}
          </Popover>
        </SidebarMenuItem>
      ) : (
        <Collapsible
          {...props}
          open={openProp ?? uncontrolledOpen}
          onOpenChange={(next, details) => {
            setUncontrolledOpen(next);
            onOpenChange?.(next, details);
          }}
          className={cn("group/collapsible", className)}
          render={<SidebarMenuItem />}
        >
          {children}
        </Collapsible>
      )}
    </SidebarMenuCollapsibleContext.Provider>
  );
}

/**
 * The `SidebarMenuButton` of a `SidebarMenuCollapsible`: folds the sub-menu, or opens
 * the flyout in icon mode. The flyout names the item, so it takes no tooltip.
 */
function SidebarMenuCollapsibleTrigger({
  children,
  ...props
}: Omit<React.ComponentProps<typeof SidebarMenuButton>, "isActive" | "tooltip" | "render">) {
  const { iconOnly, highlightTrigger, active } = useSidebarMenuCollapsible(
    "SidebarMenuCollapsibleTrigger",
  );
  if (iconOnly) {
    return (
      <PopoverTrigger render={<SidebarMenuButton {...props} isActive={active} />}>
        {children}
      </PopoverTrigger>
    );
  }
  return (
    <CollapsibleTrigger
      render={<SidebarMenuButton {...props} isActive={highlightTrigger && active} />}
    >
      {children}
    </CollapsibleTrigger>
  );
}

/**
 * The sub-items of a `SidebarMenuCollapsible`, as `SidebarMenuSubItem`s. `label` names
 * the flyout and its navigation landmark in icon mode. Following a link closes the flyout.
 */
function SidebarMenuCollapsibleContent({
  label,
  className,
  children,
  onClick,
  ...props
}: React.ComponentProps<"ul"> & { label: string }) {
  const { iconOnly, closeFlyout } = useSidebarMenuCollapsible("SidebarMenuCollapsibleContent");
  const labelId = React.useId();
  const listRef = React.useRef<HTMLUListElement>(null);
  const setList = React.useCallback((list: HTMLUListElement | null) => {
    listRef.current = list;
    return scrollCurrentSubItemIntoView(list);
  }, []);

  if (!iconOnly) {
    return (
      <CollapsibleContent className="h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-(--sidebar-animation-duration) ease-(--sidebar-easing) data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none">
        <SidebarMenuSub {...props} ref={setList} onClick={onClick} className={className}>
          {children}
        </SidebarMenuSub>
      </CollapsibleContent>
    );
  }

  return (
    <PopoverContent
      side="right"
      align="start"
      sideOffset={10}
      initialFocus={() =>
        listRef.current?.querySelector<HTMLElement>(currentSubItemSelector) ??
        listRef.current?.querySelector<HTMLElement>("a, button")
      }
      className="max-h-(--available-height) w-auto min-w-48 gap-1 p-1"
    >
      <div
        id={labelId}
        className="shrink-0 px-2 pt-1 pb-0.5 text-xs font-medium text-muted-foreground"
      >
        {label}
      </div>
      <nav aria-labelledby={labelId} className="flex min-h-0 flex-col">
        <ul
          data-slot="sidebar-menu-sub"
          data-sidebar="menu-sub"
          {...props}
          ref={setList}
          onClick={(event) => {
            onClick?.(event);
            if (event.target instanceof Element && event.target.closest("a[href]")) {
              closeFlyout();
            }
          }}
          className={cn(
            "flex min-h-0 min-w-0 flex-col gap-0.5 overflow-y-auto [&>li]:ml-0",
            className,
          )}
        >
          {children}
        </ul>
      </nav>
    </PopoverContent>
  );
}

export {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuCollapsible,
  SidebarMenuCollapsibleContent,
  SidebarMenuCollapsibleTrigger,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
};
