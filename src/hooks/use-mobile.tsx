import * as React from "react";

const MOBILE_BREAKPOINT = 768;

export function useIsMobile() {
  // CTO NOTE: Default to false (Desktop-first) to match standard SSR patterns.
  // If your app is Mobile-first, change to true.
  const [isMobile, setIsMobile] = React.useState<boolean>(false);

  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);

    const onChange = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    };

    // Trigger once on mount to sync
    onChange();

    // Modern API uses addEventListener, fallback for older Safari handled if needed
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  return isMobile;
}
