"use client";

import { useCallback, useEffect } from "react";
import { usePathname } from "next/navigation";

export const ScrollToTop = () => {
  const pathname = usePathname();

  const scrollToHashTarget = useCallback((hash: string) => {
    const id = decodeURIComponent(hash.replace("#", ""));
    if (!id) return false;

    const element = document.getElementById(id);
    if (!element) return false;

    element.scrollIntoView({ behavior: "smooth", block: "start" });

    return true;
  }, []);

  const clearHashFromUrl = useCallback(() => {
    globalThis.history.replaceState(
      null,
      "",
      `${globalThis.location.pathname}${globalThis.location.search}`,
    );
  }, []);

  useEffect(() => {
    const hash = globalThis.location.hash;

    if (hash) {
      globalThis.setTimeout(() => {
        if (!scrollToHashTarget(hash)) {
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }

        clearHashFromUrl();
      }, 0);
      return;
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [pathname, clearHashFromUrl, scrollToHashTarget]);

  useEffect(() => {
    const onHashChange = () => {
      const hash = globalThis.location.hash;
      if (!hash) return;

      if (!scrollToHashTarget(hash)) return;
      clearHashFromUrl();
    };

    globalThis.addEventListener("hashchange", onHashChange);
    return () => globalThis.removeEventListener("hashchange", onHashChange);
  }, [clearHashFromUrl, scrollToHashTarget]);

  useEffect(() => {
    const onAnchorClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;

      const url = new URL(anchor.href, globalThis.location.href);
      if (
        url.pathname !== globalThis.location.pathname ||
        url.search !== globalThis.location.search ||
        !url.hash
      ) {
        return;
      }

      if (url.hash !== globalThis.location.hash) return;

      event.preventDefault();
      scrollToHashTarget(url.hash);
    };

    document.addEventListener("click", onAnchorClick);
    return () => document.removeEventListener("click", onAnchorClick);
  }, [scrollToHashTarget]);

  return null;
};
