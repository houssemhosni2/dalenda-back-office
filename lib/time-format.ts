"use client";

import { useSyncExternalStore } from "react";
import { format as dfFormat, getMinutes, type Locale } from "date-fns";

export type TimeFormat = "12h" | "24h";

const STORAGE_KEY = "jaido:time_format";
const CHANGE_EVENT = "jaido:time_format-change";

export function getStoredTimeFormat(): TimeFormat {
  if (typeof window === "undefined") return "24h";
  const v = window.localStorage.getItem(STORAGE_KEY);
  return v === "12h" ? "12h" : "24h";
}

export function setStoredTimeFormat(value: TimeFormat) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, value);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(cb: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", cb);
  window.addEventListener(CHANGE_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(CHANGE_EVENT, cb);
  };
}

export function useTimeFormat(): TimeFormat {
  return useSyncExternalStore(subscribe, getStoredTimeFormat, () => "24h");
}

export function timePattern(fmt: TimeFormat, withSeconds = false): string {
  if (fmt === "12h") return withSeconds ? "h:mm:ss a" : "h:mm a";
  return withSeconds ? "HH:mm:ss" : "HH:mm";
}

export function formatTimeOfDay(
  date: Date | number,
  fmt: TimeFormat,
  opts?: { seconds?: boolean; locale?: Locale }
): string {
  return dfFormat(date, timePattern(fmt, opts?.seconds), { locale: opts?.locale });
}

export function formatCompactEventTime(date: Date, fmt: TimeFormat): string {
  const hasMinutes = getMinutes(date) !== 0;
  if (fmt === "12h") {
    return dfFormat(date, hasMinutes ? "h:mma" : "ha").toLowerCase();
  }
  return dfFormat(date, hasMinutes ? "H:mm" : "H");
}

export function formatHourLabel(hour: Date, fmt: TimeFormat): string {
  return dfFormat(hour, fmt === "12h" ? "h a" : "HH:00");
}
