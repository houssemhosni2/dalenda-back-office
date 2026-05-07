"use client";

import { useSyncExternalStore } from "react";
import { settingsService, type Preferences } from "@/lib/services/settings-service";
import { setStoredTimeFormat } from "@/lib/time-format";

const EVENT_NAME = "jaido:preferences-change";

const DEFAULTS: Preferences = {
  date_format: "DD MMM YYYY",
  language: "fr",
  time_format: "24h",
  timezone: "UTC",
};

let cache: Preferences | null = null;
let inflight: Promise<void> | null = null;

function notify() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(EVENT_NAME));
  }
}

function ensureLoaded() {
  if (cache || inflight || typeof window === "undefined") return;
  inflight = (async () => {
    try {
      const res = await settingsService.getPreferences();
      if (res?.data) {
        cache = { ...DEFAULTS, ...res.data };
        if (cache.time_format === "12h" || cache.time_format === "24h") {
          setStoredTimeFormat(cache.time_format);
        }
        notify();
      }
    } catch (err) {
      console.error("Failed to fetch user preferences:", err);
    } finally {
      inflight = null;
    }
  })();
}

function subscribe(cb: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(EVENT_NAME, cb);
  return () => window.removeEventListener(EVENT_NAME, cb);
}

function getSnapshot(): Preferences {
  ensureLoaded();
  return cache ?? DEFAULTS;
}

function getServerSnapshot(): Preferences {
  return DEFAULTS;
}

const DATE_FNS_PATTERN: Record<string, string> = {
  "DD/MM/YYYY": "dd/MM/yyyy",
  "MM/DD/YYYY": "MM/dd/yyyy",
  "YYYY-MM-DD": "yyyy-MM-dd",
  "DD MMM YYYY": "dd MMM yyyy",
};

export function dateFnsDatePattern(apiFormat: string): string {
  return DATE_FNS_PATTERN[apiFormat] ?? "dd MMM yyyy";
}

export function usePreferences() {
  const prefs = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return {
    dateFormat: prefs.date_format,
    timeFormat: prefs.time_format,
    language: prefs.language,
    timezone: prefs.timezone,
    dateFnsDatePattern: dateFnsDatePattern(prefs.date_format),
  };
}

export function getCurrentPreferences() {
  ensureLoaded();
  const prefs = cache ?? DEFAULTS;
  return {
    dateFormat: prefs.date_format,
    timeFormat: prefs.time_format,
    language: prefs.language,
    timezone: prefs.timezone,
    dateFnsDatePattern: dateFnsDatePattern(prefs.date_format),
  };
}

export function refreshPreferences(next: Partial<Preferences>) {
  cache = { ...(cache ?? DEFAULTS), ...next };
  if (next.time_format === "12h" || next.time_format === "24h") {
    setStoredTimeFormat(next.time_format);
  }
  notify();
}
