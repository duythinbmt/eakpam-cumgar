"use client";

import { useEffect } from "react";
import type { DraftEnvelope, SheetState } from "./state";

/** Save the sheet to localStorage 500ms after the last change. */
export function useDraftAutosave(key: string, state: SheetState, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const timer = setTimeout(() => {
      try {
        const envelope: DraftEnvelope = { savedAt: Date.now(), state };
        window.localStorage.setItem(key, JSON.stringify(envelope));
      } catch {
        // Storage full or disabled (private mode): drafts are best effort.
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [key, state, enabled]);
}
