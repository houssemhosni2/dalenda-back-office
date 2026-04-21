"use client";

import { createContext, useContext, useEffect, useRef, useState, ReactNode, useCallback } from "react";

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

interface AuthContextValue {
  user: User | null;
  accessToken: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  permissions: string[];
  hasPermission: (perm: string) => boolean;
  logout: () => void;
  refreshNow: () => Promise<void>;
}

// ─── Config ───────────────────────────────────────────────────────────────────

const API_BASE = "https://dev-user.devysia.eu/api/v1";
const STORAGE_KEY = "jaido-auth";
const REFRESH_INTERVAL_MS = 14 * 60 * 1000; // 14 min (before 15 min token expiration)

// Static user credentials
const STATIC_CREDENTIALS = {
  country_code: "FR",
  email: "mootaz.b@jaido.ia",
  location: "Paris, France",
  password: "Admin@2025!",
  timezone: "Europe/Paris",
};

// ─── Context ──────────────────────────────────────────────────────────────────

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function parseJwt<T = any>(token: string): T | null {
  try {
    const base64 = token.split(".")[1];
    const decoded = atob(base64.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(decoded);
  } catch { return null; }
}

function loadFromStorage(): AuthData | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function saveToStorage(data: AuthData) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function clearStorage() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
}

// ─── Provider ─────────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authData, setAuthData] = useState<AuthData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const refreshTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Login with static credentials
  const login = useCallback(async (): Promise<AuthData | null> => {
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "accept": "application/json" },
        body: JSON.stringify(STATIC_CREDENTIALS),
      });
      if (!res.ok) { console.error("Login failed:", res.status); return null; }
      const json = await res.json();
      if (json.code !== 200) { console.error("Login error:", json.message); return null; }
      const data: AuthData = json.data;
      saveToStorage(data);
      setAuthData(data);
      return data;
    } catch (e) {
      console.error("Login exception:", e);
      return null;
    }
  }, []);

  // Refresh token
  const refresh = useCallback(async (refreshToken: string): Promise<AuthData | null> => {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "accept": "application/json" },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
      if (!res.ok) { console.error("Refresh failed:", res.status); return null; }
      const json = await res.json();
      if (json.code !== 200) { console.error("Refresh error:", json.message); return null; }
      const prevUser = authData?.user;
      const data: AuthData = {
        access_token: json.data.access_token,
        refresh_token: json.data.refresh_token,
        expires_in: json.data.expires_in,
        user: prevUser || {
          id: 2, email: "mootaz.b@jaido.ia", role_id: 9, auth_provider: "local", status: "active",
        },
      };
      saveToStorage(data);
      setAuthData(data);
      return data;
    } catch (e) {
      console.error("Refresh exception:", e);
      return null;
    }
  }, [authData]);

  // Refresh now (exposed method)
  const refreshNow = useCallback(async () => {
    if (!authData?.refresh_token) { await login(); return; }
    const refreshed = await refresh(authData.refresh_token);
    if (!refreshed) { await login(); }
  }, [authData, refresh, login]);

  // Logout
  const logout = useCallback(() => {
    clearStorage();
    setAuthData(null);
    if (refreshTimerRef.current) { clearInterval(refreshTimerRef.current); refreshTimerRef.current = null; }
  }, []);

  // Initial load: try storage → else login
  useEffect(() => {
    const init = async () => {
      const stored = loadFromStorage();
      if (stored?.access_token) {
        // Check if token is still valid
        const payload = parseJwt<{ exp: number }>(stored.access_token);
        const now = Math.floor(Date.now() / 1000);
        if (payload?.exp && payload.exp > now + 60) {
          setAuthData(stored);
          setIsLoading(false);
          return;
        }
        // Try refresh if expired
        if (stored.refresh_token) {
          const refreshed = await refresh(stored.refresh_token);
          if (refreshed) { setIsLoading(false); return; }
        }
      }
      // Fallback: login with static credentials
      await login();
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
    }, REFRESH_INTERVAL_MS);

    return () => {
      if (refreshTimerRef.current) { clearInterval(refreshTimerRef.current); refreshTimerRef.current = null; }
    };
  }, [authData?.refresh_token, refresh]);

  // Extract permissions from JWT
  const permissions = authData?.access_token
    ? (parseJwt<{ permissions?: string[] }>(authData.access_token)?.permissions || [])
    : [];

  const hasPermission = useCallback((perm: string) => permissions.includes(perm), [permissions]);

  const value: AuthContextValue = {
    user: authData?.user || null,
    accessToken: authData?.access_token || null,
    isLoading,
    isAuthenticated: !!authData?.access_token,
    permissions,
    hasPermission,
    logout,
    refreshNow,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ─── Authenticated fetch helper ──────────────────────────────────────────────

export async function authFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const stored = loadFromStorage();
  const token = stored?.access_token;
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (!headers.has("Content-Type") && init.body) headers.set("Content-Type", "application/json");
  headers.set("accept", "application/json");
  return fetch(input, { ...init, headers });
}
