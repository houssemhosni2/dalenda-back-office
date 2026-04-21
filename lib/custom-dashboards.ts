"use client";

import { useCallback, useSyncExternalStore } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface CustomDashboard {
  id: string;
  name: string;
  icon: string;   // lucide icon name (key from ICON_MAP in new-dashboard-modal)
  color: string;  // tailwind gradient class
  template: "empty" | "default";
  createdAt: string;
}

const LIST_KEY = "jaido-custom-dashboards";
const CHANGE_EVENT = "jaido-custom-dashboards-change";

// ─── Storage helpers ──────────────────────────────────────────────────────────

function readList(): CustomDashboard[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}

function writeList(list: CustomDashboard[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LIST_KEY, JSON.stringify(list));
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
  } catch {}
}

// ─── External store (useSyncExternalStore) ────────────────────────────────────
//
// getSnapshot MUST return a stable reference when the underlying data hasn't changed,
// otherwise React will infinite-loop. We cache the parsed list keyed by the raw JSON
// string read from localStorage.

const EMPTY: CustomDashboard[] = [];
let cachedRaw: string | null = null;
let cachedList: CustomDashboard[] = EMPTY;

function invalidateCache() {
  cachedRaw = null;
}

function subscribe(callback: () => void) {
  const handler = () => { invalidateCache(); callback(); };
  window.addEventListener(CHANGE_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(CHANGE_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}

function getSnapshot(): CustomDashboard[] {
  if (typeof window === "undefined") return EMPTY;
  const raw = localStorage.getItem(LIST_KEY);
  if (raw === cachedRaw) return cachedList;
  cachedRaw = raw;
  if (!raw) { cachedList = EMPTY; return cachedList; }
  try {
    const parsed = JSON.parse(raw);
    cachedList = Array.isArray(parsed) ? parsed : EMPTY;
  } catch { cachedList = EMPTY; }
  return cachedList;
}

function getServerSnapshot(): CustomDashboard[] {
  return EMPTY;
}

// ─── Public hook ──────────────────────────────────────────────────────────────

export function useCustomDashboards() {
  const list = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const create = useCallback((payload: Omit<CustomDashboard, "id" | "createdAt">) => {
    const id = `custom_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const next: CustomDashboard = { ...payload, id, createdAt: new Date().toISOString() };
    writeList([...readList(), next]);
    return next;
  }, []);

  const update = useCallback((id: string, patch: Partial<Omit<CustomDashboard, "id" | "createdAt">>) => {
    writeList(readList().map(d => d.id === id ? { ...d, ...patch } : d));
  }, []);

  const remove = useCallback((id: string) => {
    writeList(readList().filter(d => d.id !== id));
    // Also clean up its widget storage
    try { localStorage.removeItem(widgetStorageKey(id)); } catch {}
  }, []);

  const getById = useCallback((id: string) => {
    return readList().find(d => d.id === id);
  }, []);

  return { list, create, update, remove, getById };
}

// ─── Widget storage key convention ────────────────────────────────────────────

export function widgetStorageKey(dashboardId: string) {
  return `jaido-dashboard-widgets--${dashboardId}`;
}

