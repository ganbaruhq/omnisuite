import * as React from "react";
import {
  sidebarMobileBreakpointPx as MOBILE_BREAKPOINT,
  sidebarMobileQuery,
} from "@omnisuite/ui/lib/sidebar-breakpoint";

export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(undefined);

  React.useEffect(() => {
    const mql = window.matchMedia(sidebarMobileQuery);
    const onChange = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    };
    mql.addEventListener("change", onChange);
    setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  return !!isMobile;
}
