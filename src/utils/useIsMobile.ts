import { useEffect, useState } from "react";
import { BREAKPOINTS } from "@/utils/commonHelper";

export function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mdBreakpoint =
      typeof BREAKPOINTS?.md === "number" ? BREAKPOINTS.md : 768;
    const onResize = () => setIsMobile(window.innerWidth < mdBreakpoint);
    window.addEventListener("resize", onResize);
    onResize();
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return isMobile;
}
export function useIsTab() {
  const [isTab, setIsTab] = useState(false);

  useEffect(() => {
    const onResize = () =>
      setIsTab(
        window.innerWidth >= BREAKPOINTS.ml &&
          window.innerWidth < BREAKPOINTS.lg,
      );
    window.addEventListener("resize", onResize);
    onResize();
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return isTab;
}
