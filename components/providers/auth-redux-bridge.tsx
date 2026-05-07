"use client";

import { useEffect } from "react";
import { useAppDispatch } from "@/store/hooks";
import { setAuthUser, clearAuth, type AuthProfile } from "@/store/slices/authSlice";
import { setUser, setWorkspaceId } from "@/store/slices/userWorkspaceSlice";
import { useAuth } from "@/components/providers/auth-provider";

/**
 * Mirrors the back-office's `AuthProvider` (Context, localStorage) into the
 * Redux slices used by modules imported from Achref's app (ai-chat, …).
 *
 * Two reasons for this bridge:
 *   1. Achref's modules call `useAppSelector(selectUserId)` etc., so Redux
 *      MUST hold the user's ids. Our context doesn't reach them otherwise.
 *   2. The brain proxy at /api/brain reads the access_token from a cookie
 *      (server-side). Our AuthProvider stores it in localStorage. We mirror
 *      it into a same-origin cookie here so the proxy can read it.
 */
export function AuthReduxBridge() {
  const { user, accessToken, isAuthenticated, isLoading } = useAuth();
  const dispatch = useAppDispatch();

  // ─── Mirror auth state into Redux ─────────────────────────────────────
  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated || !user) {
      dispatch(clearAuth());
      dispatch(setUser({ userId: 0, tenantId: 0 }));
      dispatch(setWorkspaceId(null));
      return;
    }
    // Minimal profile — Achref's slices expect richer data, but ai-chat
    // mostly uses the user's id. We fill the rest with safe defaults.
    const profile: AuthProfile = {
      first_name: "",
      last_name: "",
      display_name: user.email,
      phone_number: "",
      avatar_url: "",
      bio: "",
      company: "",
      job_title: "",
      timezone: typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "UTC",
      language: typeof navigator !== "undefined" ? navigator.language.split("-")[0] : "en",
    };
    dispatch(setAuthUser({ user, profile }));
    // The AAA backend doesn't expose tenant_id directly on the user object —
    // we default to 0. Update later when the field becomes available.
    dispatch(setUser({ userId: user.id, tenantId: 0 }));
    dispatch(setWorkspaceId(null));
  }, [user, isAuthenticated, isLoading, dispatch]);

  // ─── Sync access_token to a cookie (for /api/brain server-side proxy) ─
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (accessToken) {
      // 15 min — matches the JWT lifetime; refresh by AuthProvider keeps it
      // in sync. SameSite=Lax so it travels on internal fetches but not on
      // cross-site requests.
      document.cookie = `access_token=${accessToken}; path=/; max-age=900; SameSite=Lax`;
    } else {
      document.cookie = "access_token=; path=/; max-age=0; SameSite=Lax";
    }
  }, [accessToken]);

  return null;
}
