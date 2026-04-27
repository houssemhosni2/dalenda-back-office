"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Track user inactivity and fire `onIdle` after `timeoutMs` of no activity.
 * Optionally surfaces a `warningCountdown` (seconds remaining) starting
 * `warnBeforeMs` ahead of the timeout — useful to display a "you'll be
 * logged out in 30s, click to stay" toast.
 *
 * Listens to mouse, keyboard, touch and scroll events on `document`.
 * Calls to `reset()` reset the timer manually (e.g. after the user clicks
 * "Stay logged in" in the warning toast).
 */
export function useIdleTimeout(opts: {
  timeoutMs: number;
  warnBeforeMs?: number;
  onIdle: () => void;
  /** Disable the hook (e.g. when the user is logged out). */
  enabled?: boolean;
}): {
  /** Seconds remaining before auto-logout, or null if not in warning window. */
  warningCountdown: number | null;
  /** Manually reset the inactivity timer. */
  reset: () => void;
} {
  const { timeoutMs, warnBeforeMs = 0, onIdle, enabled = true } = opts;

  const idleTimerRef = useRef<NodeJS.Timeout | null>(null);
  const warnTimerRef = useRef<NodeJS.Timeout | null>(null);
  const countdownTimerRef = useRef<NodeJS.Timeout | null>(null);
  const onIdleRef = useRef(onIdle);
  const [warningCountdown, setWarningCountdown] = useState<number | null>(null);

  // Keep the latest onIdle without re-binding listeners on every render
  useEffect(() => {
    onIdleRef.current = onIdle;
  }, [onIdle]);

  const clearAllTimers = useCallback(() => {
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    if (warnTimerRef.current) clearTimeout(warnTimerRef.current);
    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    idleTimerRef.current = null;
    warnTimerRef.current = null;
    countdownTimerRef.current = null;
  }, []);

  const startTimers = useCallback(() => {
    clearAllTimers();
    setWarningCountdown(null);

    if (warnBeforeMs > 0) {
      warnTimerRef.current = setTimeout(() => {
        let remaining = Math.ceil(warnBeforeMs / 1000);
        setWarningCountdown(remaining);
        countdownTimerRef.current = setInterval(() => {
          remaining -= 1;
          if (remaining <= 0) {
            if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
            countdownTimerRef.current = null;
            setWarningCountdown(0);
          } else {
            setWarningCountdown(remaining);
          }
        }, 1000);
      }, timeoutMs - warnBeforeMs);
    }

    idleTimerRef.current = setTimeout(() => {
      onIdleRef.current();
    }, timeoutMs);
  }, [timeoutMs, warnBeforeMs, clearAllTimers]);

  const reset = useCallback(() => {
    if (!enabled) return;
    startTimers();
  }, [enabled, startTimers]);

  useEffect(() => {
    if (!enabled) {
      clearAllTimers();
      setWarningCountdown(null);
      return;
    }
    // Activity events that count as "the user is still here". Scroll and
    // mousemove are the noisiest — listening on document with capture so
    // we catch them even when sub-trees stop propagation.
    const events: (keyof DocumentEventMap)[] = [
      "mousedown",
      "keydown",
      "touchstart",
      "scroll",
      "mousemove",
    ];
    const handleActivity = () => {
      // Don't reset if we're already in the warning window — that would
      // hide the warning the user is actively responding to.
      if (warningCountdown !== null) return;
      startTimers();
    };
    events.forEach(e => document.addEventListener(e, handleActivity, { passive: true, capture: true }));
    startTimers();

    return () => {
      events.forEach(e => document.removeEventListener(e, handleActivity, { capture: true }));
      clearAllTimers();
    };
  }, [enabled, startTimers, clearAllTimers, warningCountdown]);

  return { warningCountdown, reset };
}
