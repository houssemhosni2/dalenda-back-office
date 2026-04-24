import { authFetch } from "@/components/providers/auth-provider";
import { API_BASE } from "./roles";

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

export async function suspendUser(id: number, reason: string): Promise<ApiUser> {
  const res = await authFetch(`${API_BASE}/users/${id}/suspend`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
  return handle<ApiUser>(res);
}

export async function banUser(id: number, reason: string): Promise<ApiUser> {
  const res = await authFetch(`${API_BASE}/users/${id}/ban`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
  return handle<ApiUser>(res);
}

export async function unbanUser(id: number): Promise<ApiUser> {
  const res = await authFetch(`${API_BASE}/users/${id}/unban`, { method: "POST" });
  return handle<ApiUser>(res);
}

export async function muteUser(id: number, reason: string, durationDays?: number): Promise<ApiUser> {
  const res = await authFetch(`${API_BASE}/users/${id}/mute`, {
    method: "POST",
    body: JSON.stringify({ reason, duration_days: durationDays ?? 30 }),
  });
  return handle<ApiUser>(res);
}

export async function reactivateUser(id: number, note?: string): Promise<ApiUser> {
  const res = await authFetch(`${API_BASE}/users/${id}/reactivate`, {
    method: "POST",
    body: JSON.stringify(note ? { note } : {}),
  });
  return handle<ApiUser>(res);
}

export async function verifyUserEmail(id: number, verified = true): Promise<ApiUser> {
  const res = await authFetch(`${API_BASE}/users/${id}/verify`, {
    method: "PATCH",
    body: JSON.stringify({ verified }),
  });
  return handle<ApiUser>(res);
}

export async function resetUserPassword(id: number): Promise<void> {
  const res = await authFetch(`${API_BASE}/users/${id}/reset-password`, { method: "POST" });
  await handle<unknown>(res);
}

export async function changeUserPassword(id: number, newPassword: string): Promise<void> {
  const res = await authFetch(`${API_BASE}/users/${id}/password`, {
    method: "POST",
    body: JSON.stringify({ new_password: newPassword }),
  });
  await handle<unknown>(res);
}

// ─── UI helpers ───────────────────────────────────────────────────────────────

/**
 * Derive a display name from an ApiUser (since `username` is often empty).
 * Fallback order: username → local part of email, capitalized → "User #id".
 */
export function deriveDisplayName(user: ApiUser): string {
  if (user.username && user.username.trim().length > 0) return user.username;
  const local = user.email.split("@")[0] ?? "";
  if (!local) return `User #${user.id}`;
  // "mootaz.b" → "Mootaz B" / "houssem.h" → "Houssem H"
  return local
    .split(/[._-]/)
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

/** 2-letter initials from display name, falling back to email. */
export function deriveInitials(user: ApiUser): string {
  const name = deriveDisplayName(user);
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  if (parts.length === 1 && parts[0].length >= 2) return parts[0].slice(0, 2).toUpperCase();
  return user.email.slice(0, 2).toUpperCase();
}

/** Deterministic avatar color from a user's ID (always same color per user). */
const AVATAR_COLORS = [
  "bg-violet-500", "bg-blue-500", "bg-emerald-500", "bg-amber-500",
  "bg-rose-500", "bg-cyan-500", "bg-orange-500", "bg-indigo-500",
  "bg-teal-500", "bg-pink-500",
];
export function deriveAvatarColor(user: ApiUser): string {
  return AVATAR_COLORS[user.id % AVATAR_COLORS.length];
}
