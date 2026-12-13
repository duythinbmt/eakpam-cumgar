"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { ElephantDribble } from "@/components/brand/elephant-dribble";

/** Fast (prefetched) navigations finish before this, so nothing flashes. */
const SHOW_AFTER_MS = 150;
/** Never leave the overlay up if a navigation is cancelled or fails silently. */
const GIVE_UP_AFTER_MS = 15_000;

const START_EVENT = "app:navigation-start";

/**
 * Show the loader for a navigation started from code (router.push / replace),
 * which no link click announces. Not for router.refresh: the URL stays the
 * same, so the loader would only go away after its time-out.
 */
export function startNavigationLoader() {
  window.dispatchEvent(new Event(START_EVENT));
}

/** The URL an in-app link click will navigate to, or null when it is not a page change. */
function navigationTarget(event: MouseEvent): URL | null {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  const anchor = (event.target as Element | null)?.closest?.("a[href]");
  if (!(anchor instanceof HTMLAnchorElement)) return null;
  if (anchor.hasAttribute("download")) return null;
  if (anchor.target && anchor.target !== "_self") return null;

  const url = new URL(anchor.href, window.location.href);
  if (url.origin !== window.location.origin) return null;
  // Same page (or only the #hash changes): no navigation to wait for.
  if (url.pathname === window.location.pathname && url.search === window.location.search) return null;
  return url;
}

/**
 * After tapping a link, shows the elephant dribbling a ball until the new page
 * is on screen. Public pages have no loading.js (it delayed their first paint),
 * so without this a slow tap looked like nothing happened.
 */
export function NavigationLoader() {
  const t = useTranslations("brand");
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const here = search ? `${pathname}?${search}` : pathname;
  const hereRef = useRef(here);
  // The page the tap was made on; the navigation is over once we are elsewhere.
  const [leaving, setLeaving] = useState<{ from: string; at: number } | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    hereRef.current = here;
  }, [here]);

  // Listen in the capture phase: <Link> cancels the native click to navigate itself.
  useEffect(() => {
    function start() {
      setVisible(false);
      setLeaving({ from: hereRef.current, at: Date.now() });
    }
    function onClick(event: MouseEvent) {
      if (navigationTarget(event)) start();
    }
    document.addEventListener("click", onClick, true);
    window.addEventListener(START_EVENT, start);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener(START_EVENT, start);
    };
  }, []);

  useEffect(() => {
    if (!leaving) return;
    const show = window.setTimeout(() => setVisible(true), SHOW_AFTER_MS);
    const giveUp = window.setTimeout(() => setLeaving(null), GIVE_UP_AFTER_MS);
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(giveUp);
    };
  }, [leaving]);

  if (!visible || !leaving || leaving.from !== here) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fade-in pointer-events-none fixed inset-0 z-[60] flex items-center justify-center bg-background/55 backdrop-blur-[2px] animate-in duration-200"
    >
      <div className="flex flex-col items-center gap-2 rounded-3xl border-2 border-espresso bg-card px-6 pt-5 pb-4 shadow-[4px_4px_0_var(--color-espresso)] dark:border-crema/40 dark:shadow-none">
        <ElephantDribble className="w-44" />
        <p className="font-display text-base font-extrabold text-ink">
          <span className="dribble-dots">{t("dribbling")}</span>
        </p>
      </div>
    </div>
  );
}
