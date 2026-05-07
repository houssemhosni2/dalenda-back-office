"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState, ReactNode, useCallback } from "react";
import {
  AUTH_STORAGE_KEY,
  TOKEN_REFRESH_INTERVAL_MS,
  TOKEN_FRESHNESS_BUFFER_SECONDS,
} from "@/lib/constants";

// ─── Types ────────────────────────────────────────────────────────────────────

interface User {
  id: number;
  email: string;
  role_id: number;
  auth_provider: string;
  status: string;
}

interface AuthData {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  user: User;
}

export type LoginError =
  | "invalid_credentials"   // 401 — wrong email/password
  | "account_locked"        // 403 — suspended/banned/rate-limited by server
  | "rate_limited"          // 429 — too many attempts
  | "network_error"         // fetch threw (offline / DNS / CORS)
  | "server_error";         // 5xx / unexpected envelope

export interface LoginResult {
  ok: boolean;
  error?: LoginError;
  /** Raw server message if the backend provided one. */
  message?: string;
}

interface AuthContextValue {
  user: User | null;
  accessToken: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  permissions: string[];
  hasPermission: (perm: string) => boolean;
  login: (email: string, password: string) => Promise<LoginResult>;
  logout: () => Promise<void>;
  refreshNow: () => Promise<void>;
}

// ─── Config ───────────────────────────────────────────────────────────────────

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://dev-user.devysia.eu/api/v1";

// ─── Context ──────────────────────────────────────────────────────────────────

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function parseJwt<T = Record<string, unknown>>(token: string): T | null {
  try {
    const base64 = token.split(".")[1];
    const decoded = atob(base64.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(decoded);
  } catch { return null; }
}

function loadFromStorage(): AuthData | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function saveToStorage(data: AuthData) {
  if (typeof window === "undefined") return;
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(data));
}

function clearStorage() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(AUTH_STORAGE_KEY);
}

// ─── Provider ─────────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authData, setAuthData] = useState<AuthData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const refreshTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Login with email/password entered by the user. Returns a rich result
  // so the login page can show a specific error per HTTP status.
  const login = useCallback(async (email: string, password: string): Promise<LoginResult> => {
    try {
      // Derive context from the browser instead of hardcoding "FR"/"Paris"
      // so audit logs and security alerts reflect where the user ACTUALLY
      // connects from.
      const timezone = typeof Intl !== "undefined"
        ? Intl.DateTimeFormat().resolvedOptions().timeZone
        : "UTC";
      // navigator.language is something like "fr-FR" / "en-US" / "ar-TN";
      // the 2-letter region after the dash is the ISO country code.
      const lang = typeof navigator !== "undefined" ? navigator.language : "";
      const countryMatch = lang.match(/-([A-Z]{2})$/);
      const countryCode = countryMatch?.[1] ?? "XX";
      // The "location" is a human label; we derive a reasonable one from
      // the timezone ("Europe/Paris" → "Paris"). The backend gets the real
      // IP-level location from the request headers anyway.
      const city = timezone.split("/").pop()?.replace(/_/g, " ") ?? "Unknown";

      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "accept": "application/json" },
        body: JSON.stringify({
          email,
          password,
          country_code: countryCode,
          location: city,
          timezone,
        }),
      });

      if (!res.ok) {
        if (res.status === 401) return { ok: false, error: "invalid_credentials" };
        if (res.status === 403) return { ok: false, error: "account_locked" };
        if (res.status === 429) return { ok: false, error: "rate_limited" };
        let msg = "";
        try { msg = (await res.json())?.message ?? ""; } catch { /* ignore */ }
        return { ok: false, error: "server_error", message: msg };
      }

      const json = await res.json();
      if (json.code !== 200 || !json.data?.access_token) {
        return { ok: false, error: "server_error", message: json.message };
      }

      const data: AuthData = json.data;
      saveToStorage(data);
      setAuthData(data);
      return { ok: true };
    } catch {
      return { ok: false, error: "network_error" };
    }
  }, []);

  // Refresh token. Soft-fail behaviour: if anything goes wrong we return null
  // and let the caller decide — the auto-refresh interval will retry on its
  // next tick. Use console.warn (not error) for transient HTTP/network
  // failures so they don't trigger the Next.js dev error overlay; these are
  // expected when the backend is restarting or unreachable, not bugs.
  const refresh = useCallback(async (refreshToken: string): Promise<AuthData | null> => {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "accept": "application/json" },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
      if (!res.ok) {
        // 5xx = backend unhealthy → transient, will retry. 401/403 = the
        // refresh token itself is bad → user will be logged out on next call.
        console.warn(`Token refresh: HTTP ${res.status}`);
        return null;
      }
      const json = await res.json();
      if (json.code !== 200) { console.warn("Token refresh: server returned", json.message); return null; }
      // Preserve the user block — refresh endpoint only returns tokens, not user.
      // Fall back to storage in case React state was wiped but storage survived.
      const prevUser = authData?.user ?? loadFromStorage()?.user;
      if (!prevUser) {
        console.warn("Token refresh: no user context available — skipping");
        return null;
      }
      const data: AuthData = {
        access_token: json.data.access_token,
        refresh_token: json.data.refresh_token,
        expires_in: json.data.expires_in,
        user: prevUser,
      };
      saveToStorage(data);
      setAuthData(data);
      return data;
    } catch (e) {
      console.warn("Token refresh: network error", e);
      return null;
    }
  }, [authData]);

  // Refresh now (exposed method — used by DevTokenButton)
  const refreshNow = useCallback(async () => {
    if (!authData?.refresh_token) return;
    await refresh(authData.refresh_token);
  }, [authData, refresh]);

  // Logout — best-effort: tell the backend to invalidate the token, but
  // ALWAYS clear the local session even if the network call fails. The user
  // should never end up stuck in a "logged in" state because of a flaky API.
  const logout = useCallback(async () => {
    const token = authData?.access_token;
    if (token) {
      try {
        await fetch(`${API_BASE}/auth/logout`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "accept": "application/json",
            "Authorization": `Bearer ${token}`,
          },
        });
      } catch {
        /* swallow — local cleanup below is what matters */
      }
    }
    clearStorage();
    setAuthData(null);
    if (refreshTimerRef.current) { clearInterval(refreshTimerRef.current); refreshTimerRef.current = null; }
  }, [authData]);

  // Initial load: hydrate from storage, try refresh if expired. No more
  // auto-login fallback — if nothing is in storage, the user stays
  // unauthenticated and must provide a token manually (via a real login
  // form or by pasting into localStorage during dev).
  useEffect(() => {
    const init = async () => {
      const stored = loadFromStorage();
      if (stored?.access_token) {
        const payload = parseJwt<{ exp: number }>(stored.access_token);
        const now = Math.floor(Date.now() / 1000);
        if (payload?.exp && payload.exp > now + TOKEN_FRESHNESS_BUFFER_SECONDS) {
          setAuthData(stored);
          setIsLoading(false);
          return;
        }
        // Try refresh if expired
        if (stored.refresh_token) {
          await refresh(stored.refresh_token);
        }
      }
      setIsLoading(false);
    };
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Setup auto-refresh interval
  useEffect(() => {
    if (!authData?.refresh_token) return;
    if (refreshTimerRef.current) clearInterval(refreshTimerRef.current);

    refreshTimerRef.current = setInterval(() => {
      if (authData?.refresh_token) {
        refresh(authData.refresh_token);
      }
    }, TOKEN_REFRESH_INTERVAL_MS);

    return () => {
      if (refreshTimerRef.current) { clearInterval(refreshTimerRef.current); refreshTimerRef.current = null; }
    };
  }, [authData?.refresh_token, refresh]);

  // Extract permissions from JWT — memoized so a new array isn't created
  // on every render (which would force every `useCallback` depending on it
  // to reallocate, cascading re-renders through the app).
  const permissions = useMemo(() => {
    if (!authData?.access_token) return [] as string[];
    return parseJwt<{ permissions?: string[] }>(authData.access_token)?.permissions ?? [];
  }, [authData?.access_token]);

  const hasPermission = useCallback((perm: string) => permissions.includes(perm), [permissions]);

  const value: AuthContextValue = {
    user: authData?.user || null,
    accessToken: authData?.access_token || null,
    isLoading,
    isAuthenticated: !!authData?.access_token,
    permissions,
    hasPermission,
    login,
    logout,
    refreshNow,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ─── Authenticated fetch helper ──────────────────────────────────────────────

/** Single in-flight refresh promise shared across concurrent `authFetch` calls.
 *  When 10 requests hit 401 simultaneously, only ONE /auth/refresh goes out;
 *  the 9 others await the same promise. */
let refreshInFlight: Promise<string | null> | null = null;

/** Kick off a token refresh (or join the one already running). Returns the
 *  new access token on success, or null if the refresh_token itself is dead.
 *  Module-level — does not touch React state, only localStorage. React
 *  components re-read the token via `loadFromStorage()` through authFetch. */
async function refreshSharedToken(): Promise<string | null> {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    try {
      const stored = loadFromStorage();
      if (!stored?.refresh_token) return null;

      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "accept": "application/json" },
        body: JSON.stringify({ refresh_token: stored.refresh_token }),
      });
      if (!res.ok) return null;
      const json = await res.json();
      if (json.code !== 200) return null;

      // Preserve the user block (refresh endpoint doesn't return it)
      const latest = loadFromStorage();
      const merged: AuthData = {
        access_token: json.data.access_token,
        refresh_token: json.data.refresh_token,
        expires_in: json.data.expires_in,
        user: latest?.user ?? stored.user,
      };
      saveToStorage(merged);
      return merged.access_token;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

/** A body is re-usable for a retry if we can send the exact same bytes twice.
 *  Strings, Blobs, ArrayBuffers, URLSearchParams, FormData all qualify.
 *  ReadableStream (e.g. streaming uploads) does NOT — reading it once
 *  consumes it and we can't replay. */
function isBodyReusable(body: BodyInit | null | undefined): boolean {
  if (body == null) return true;
  if (typeof body === "string") return true;
  if (typeof Blob !== "undefined" && body instanceof Blob) return true;
  if (body instanceof ArrayBuffer) return true;
  if (typeof URLSearchParams !== "undefined" && body instanceof URLSearchParams) return true;
  if (typeof FormData !== "undefined" && body instanceof FormData) return true;
  return false;
}

/** Build a RequestInit with the given token injected. Extracted so the 1st
 *  attempt and the retry use identical header logic. */
function buildAuthedInit(init: RequestInit, token: string | undefined | null): RequestInit {
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (!headers.has("Content-Type") && init.body) headers.set("Content-Type", "application/json");
  headers.set("accept", "application/json");
  return { ...init, headers };
}

export async function authFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const stored = loadFromStorage();
  const token = stored?.access_token;

  // 1st attempt with the current token
  const firstRes = await fetch(input, buildAuthedInit(init, token));

  // Only retry on 401 — every other status (200, 400, 403, 500, …) bubbles up
  if (firstRes.status !== 401) return firstRes;

  // No original token → refreshing wouldn't help, return the 401 as-is
  if (!token) return firstRes;

  // Body not safely replayable (e.g. streaming upload) → don't risk a retry
  if (!isBodyReusable(init.body)) return firstRes;

  // Try to refresh (shared across concurrent 401s via refreshInFlight)
  const newToken = await refreshSharedToken();
  if (!newToken) return firstRes;

  // 2nd and FINAL attempt with the freshly-refreshed token. If this one
  // also returns 401, we let it bubble up — we never loop.
  return fetch(input, buildAuthedInit(init, newToken));
}
