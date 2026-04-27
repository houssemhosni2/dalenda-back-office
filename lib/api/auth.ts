import { API_BASE } from "./roles";

// ─── Types ────────────────────────────────────────────────────────────────────

interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T;
}

export type ForgotPasswordError =
  | "rate_limited"    // 429 — too many requests
  | "network_error"   // fetch threw
  | "server_error";   // 5xx / unexpected envelope

export interface ForgotPasswordResult {
  ok: boolean;
  error?: ForgotPasswordError;
  message?: string;
}

export type ResetPasswordError =
  | "invalid_token"   // token expired / wrong / already used (400/404/410)
  | "weak_password"   // 400 with a password-related message
  | "rate_limited"    // 429
  | "network_error"   // fetch threw
  | "server_error";   // 5xx / unexpected envelope

export interface ResetPasswordResult {
  ok: boolean;
  error?: ResetPasswordError;
  message?: string;
}

// ─── Endpoints ────────────────────────────────────────────────────────────────

/**
 * Request a password reset email. **Always returns `ok: true` on any 2xx**,
 * even if the email doesn't exist on the backend — this is the intentional
 * "enumeration-safe" behaviour: the UI should say "if that email exists,
 * we sent you a link" so an attacker can't use this endpoint to discover
 * whether an address is registered.
 */
export async function forgotPassword(email: string): Promise<ForgotPasswordResult> {
  try {
    const res = await fetch(`${API_BASE}/auth/forgot-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "accept": "application/json" },
      body: JSON.stringify({ email }),
    });

    if (!res.ok) {
      // 404 "User not found" → masquer côté client et retourner ok:true.
      // Sinon un attaquant peut scanner des emails pour cartographier les
      // comptes valides (enumeration attack). Le backend documente ce 404,
      // c'est au front de le cacher.
      if (res.status === 404) return { ok: true };
      if (res.status === 429) return { ok: false, error: "rate_limited" };
      let msg = "";
      try { msg = (await res.json())?.message ?? ""; } catch { /* ignore */ }
      return { ok: false, error: "server_error", message: msg };
    }

    const json: ApiEnvelope<unknown> = await res.json();
    if (json.code !== 200) {
      return { ok: false, error: "server_error", message: json.message };
    }
    return { ok: true, message: json.message };
  } catch {
    return { ok: false, error: "network_error" };
  }
}

/**
 * Finalize a password reset using the token received by email. Tries to
 * distinguish between an expired/invalid token (the user must restart the
 * flow) and a weak password (the user can fix it and retry).
 */
export async function resetPassword(token: string, newPassword: string): Promise<ResetPasswordResult> {
  try {
    const res = await fetch(`${API_BASE}/auth/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "accept": "application/json" },
      body: JSON.stringify({ token, new_password: newPassword }),
    });

    if (!res.ok) {
      let msg = "";
      try { msg = (await res.json())?.message ?? ""; } catch { /* ignore */ }

      if (res.status === 400) {
        // 400 covers both "weak password" and "malformed token". We guess
        // based on the message; the UI can always fall back to showing `msg`.
        if (/password|mot\s*de\s*passe|strength/i.test(msg)) {
          return { ok: false, error: "weak_password", message: msg };
        }
        return { ok: false, error: "invalid_token", message: msg };
      }
      if (res.status === 404 || res.status === 410) return { ok: false, error: "invalid_token", message: msg };
      if (res.status === 429) return { ok: false, error: "rate_limited" };
      return { ok: false, error: "server_error", message: msg };
    }

    const json: ApiEnvelope<unknown> = await res.json();
    if (json.code !== 200) {
      return { ok: false, error: "server_error", message: json.message };
    }
    return { ok: true, message: json.message };
  } catch {
    return { ok: false, error: "network_error" };
  }
}
