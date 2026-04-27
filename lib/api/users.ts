import { authFetch } from "@/components/providers/auth-provider";
import { API_BASE } from "./roles";
import {
  deriveDisplayNameFromEmail,
  deriveInitialsFromName,
  deriveAvatarColorClass,
} from "@/lib/user-display";

// ─── Types ────────────────────────────────────────────────────────────────────

/** Shape of a user returned by the admin API (GET /users). */
export interface ApiUser {
  id: number;
  uuid: string;
  username: string;
  email: string;
  role_id: number;
  status: string;                       // "active" | "suspended" | "banned" | "muted" | …
  is_private: boolean;
  email_verified: boolean;
  auth_provider: string;                // "local" | "google" | "github" | …
  last_login: string | null;
  failed_login_attempts: number;
  locked_until: string | null;
  invited_by: number | null;
  profile_complete: boolean;
  profile_percentage: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface UsersPage {
  items: ApiUser[];
  total: number;
  page: number;
  limit: number;
}

export interface ListUsersQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  role_id?: number;
  sort?: string;
  order?: "asc" | "desc";
  include_deleted?: boolean;
}

export interface CreateUserPayload {
  email: string;
  role_id: number;
  first_name?: string;
  last_name?: string;
  /** Leave empty to have the backend auto-generate a strong password. When
   *  auto-generated, the password is returned once in CreateUserResult. */
  password?: string;
}

/** POST /users envelope: backend wraps the user and optionally surfaces the
 *  auto-generated password. The password is shown **once** — surface it in
 *  the UI so the admin can hand it to the user out-of-band. */
export interface CreateUserResult {
  user: ApiUser;
  generated_password?: string;
  note?: string;
}

export interface UpdateUserPayload {
  email?: string;
  role_id?: number;
  status?: string;
  first_name?: string;
  last_name?: string;
  email_verified?: boolean;
  is_private?: boolean;
}

interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function handle<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status}: ${text || res.statusText}`);
  }
  const json: ApiEnvelope<T> = await res.json();
  if (json.code !== 200 && json.code !== 201) {
    throw new Error(json.message || `API error (code ${json.code})`);
  }
  return json.data;
}

function buildQuery(params: Record<string, string | number | boolean | undefined | null>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue;
    qs.set(k, String(v));
  }
  return qs.toString();
}

// ─── List / Search / Filter / Get ─────────────────────────────────────────────

export async function listUsers(query: ListUsersQuery = {}): Promise<UsersPage> {
  const { page = 1, limit = 20, ...rest } = query;
  const qs = buildQuery({ page, limit, ...rest });
  const res = await authFetch(`${API_BASE}/users?${qs}`);
  return handle<UsersPage>(res);
}

export async function listDeletedUsers(query: ListUsersQuery = {}): Promise<UsersPage> {
  const { page = 1, limit = 20, ...rest } = query;
  const qs = buildQuery({ page, limit, ...rest });
  const res = await authFetch(`${API_BASE}/users/deleted?${qs}`);
  return handle<UsersPage>(res);
}

export async function searchUsers(q: string, limit = 20): Promise<ApiUser[]> {
  const qs = buildQuery({ q, limit });
  const res = await authFetch(`${API_BASE}/users/search?${qs}`);
  const data = await handle<ApiUser[] | UsersPage>(res);
  return Array.isArray(data) ? data : data.items;
}

export async function filterUsers(query: ListUsersQuery & Record<string, unknown>): Promise<UsersPage> {
  const qs = buildQuery(query as Record<string, string | number | boolean | undefined>);
  const res = await authFetch(`${API_BASE}/users/filter?${qs}`);
  return handle<UsersPage>(res);
}

export async function getUser(id: number): Promise<ApiUser> {
  const res = await authFetch(`${API_BASE}/users/${id}`);
  return handle<ApiUser>(res);
}

// ─── Create / Update / Delete / Restore ───────────────────────────────────────

export async function createUser(payload: CreateUserPayload): Promise<CreateUserResult> {
  const res = await authFetch(`${API_BASE}/users`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return handle<CreateUserResult>(res);
}

export async function updateUser(id: number, payload: UpdateUserPayload): Promise<ApiUser> {
  const res = await authFetch(`${API_BASE}/users/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  return handle<ApiUser>(res);
}

export async function deleteUser(id: number): Promise<void> {
  const res = await authFetch(`${API_BASE}/users/${id}`, { method: "DELETE" });
  await handle<unknown>(res);
}

export async function hardDeleteUser(id: number): Promise<void> {
  const res = await authFetch(`${API_BASE}/users/${id}/hard-delete`, { method: "DELETE" });
  await handle<unknown>(res);
}

export async function restoreUser(id: number): Promise<ApiUser> {
  const res = await authFetch(`${API_BASE}/users/${id}/restore`, { method: "POST" });
  return handle<ApiUser>(res);
}

// ─── Moderation actions ───────────────────────────────────────────────────────
// All moderation endpoints accept an optional `{ reason }` body, but the
// backend expects a JSON object even when no reason is supplied — sending
// no body at all triggers a "id is not iterable" error server-side because
// the framework iterates over an empty `request.json()` (None). We always
// send at least `{}`.
//
// IMPORTANT: these endpoints return a small *confirmation* envelope, NOT
// the updated ApiUser. The shape is roughly `{ reason, user_id }` for
// suspend/ban/mute and `{}` for the others. Don't try to render it as
// a user — instead, update local state with the new expected status, or
// call `getUser(id)` for a fresh snapshot.

function reasonBody(reason?: string): string {
  return JSON.stringify(reason && reason.trim() ? { reason: reason.trim() } : {});
}

export async function suspendUser(id: number, reason?: string): Promise<void> {
  const res = await authFetch(`${API_BASE}/users/${id}/suspend`, {
    method: "POST",
    body: reasonBody(reason),
  });
  await handle<unknown>(res);
}

export async function banUser(id: number, reason?: string): Promise<void> {
  const res = await authFetch(`${API_BASE}/users/${id}/ban`, {
    method: "POST",
    body: reasonBody(reason),
  });
  await handle<unknown>(res);
}

export async function unbanUser(id: number): Promise<void> {
  const res = await authFetch(`${API_BASE}/users/${id}/unban`, {
    method: "POST",
    body: JSON.stringify({}),
  });
  await handle<unknown>(res);
}

export async function muteUser(id: number, reason?: string): Promise<void> {
  const res = await authFetch(`${API_BASE}/users/${id}/mute`, {
    method: "POST",
    body: reasonBody(reason),
  });
  await handle<unknown>(res);
}

export async function reactivateUser(id: number): Promise<void> {
  const res = await authFetch(`${API_BASE}/users/${id}/reactivate`, {
    method: "POST",
    body: JSON.stringify({}),
  });
  await handle<unknown>(res);
}

/** Admin override: marks `email_verified=true` without sending a token to
 *  the user. No `reason`, but we still send `{}` so the backend's body
 *  parser doesn't choke on a null payload. */
export async function verifyUserEmail(id: number): Promise<void> {
  const res = await authFetch(`${API_BASE}/users/${id}/verify`, {
    method: "PATCH",
    body: JSON.stringify({}),
  });
  await handle<unknown>(res);
}

/** Generates a NEW random password server-side, invalidates the user's
 *  active sessions, and returns the plaintext password. The caller MUST
 *  display it to the admin (it's not stored anywhere recoverable). */
export async function resetUserPassword(id: number): Promise<{ password: string }> {
  const res = await authFetch(`${API_BASE}/users/${id}/reset-password`, {
    method: "POST",
    body: JSON.stringify({}),
  });
  const data = await handle<unknown>(res);
  // Backend returns either a plain string or an object — normalize.
  if (typeof data === "string") return { password: data };
  if (data && typeof data === "object" && "password" in data) {
    return { password: String((data as { password: unknown }).password) };
  }
  if (data && typeof data === "object" && "generated_password" in data) {
    return { password: String((data as { generated_password: unknown }).generated_password) };
  }
  throw new Error("Reset password response did not contain a password");
}

export async function changeUserPassword(id: number, newPassword: string): Promise<void> {
  const res = await authFetch(`${API_BASE}/users/${id}/password`, {
    method: "POST",
    body: JSON.stringify({ new_password: newPassword }),
  });
  await handle<unknown>(res);
}

// ─── UI helpers ───────────────────────────────────────────────────────────────
// Thin wrappers around the generic helpers in @/lib/user-display — they
// adapt the pure functions (which take strings) to the ApiUser shape used
// across the admin list.

/** Prefer explicit `username`; fall back to a readable name derived from the email. */
export function deriveDisplayName(user: ApiUser): string {
  if (user.username && user.username.trim().length > 0) return user.username;
  return deriveDisplayNameFromEmail(user.email);
}

/** 2-letter initials from the user's display name, with email as fallback. */
export function deriveInitials(user: ApiUser): string {
  return deriveInitialsFromName(deriveDisplayName(user), user.email);
}

/** Deterministic avatar color from a user's ID — same user always same color. */
export function deriveAvatarColor(user: ApiUser): string {
  return deriveAvatarColorClass(user.id);
}
