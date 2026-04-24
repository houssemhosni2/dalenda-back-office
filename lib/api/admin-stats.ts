import { authFetch } from "@/components/providers/auth-provider";
import { API_BASE } from "./roles";

// ─── Types ────────────────────────────────────────────────────────────────────

/** Comprehensive user statistics (GET /admin/stats/users). */
export interface ApiUserStats {
  total: number;
  by_status: Record<string, number>;           // e.g. { active: 9, suspended: 0, banned: 0 }
  by_auth_provider: Record<string, number>;    // e.g. { local: 9, google: 0 }
  by_role: Record<string, number>;             // e.g. { admin: 1, user: 8 }
  email_verified: number;
  email_not_verified: number;
  registered_today: number;
  registered_this_week: number;
  registered_this_month: number;
  registered_this_year: number;
  active_last_24h: number;
  active_last_7_days: number;
  active_last_30_days: number;
  never_logged_in: number;
  two_fa_enabled: number;
  locked_accounts: number;
  total_failed_login_attempts: number;
  average_profile_percentage: number;
  completed_profiles: number;
  private_profiles: number;
}

/** One inactive user returned by GET /admin/stats/inactive-users. */
export interface ApiInactiveUser {
  id: number;
  uuid: string;
  username: string;
  email: string;
  role_id: number;
  status: string;
  is_private: boolean;
  email_verified: boolean;
  auth_provider: string;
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

export interface InactiveUsersPage {
  days: number;
  items: ApiInactiveUser[];
  total: number;
  page: number;
  limit: number;
}

/** Daily registration count bucket. */
export interface ApiRegistrationDay {
  date: string;  // "YYYY-MM-DD"
  count: number;
}

export interface RegistrationsByDay {
  days: number;
  data: ApiRegistrationDay[];
}

/** Monthly registration count bucket. */
export interface ApiRegistrationMonth {
  month: string; // "YYYY-MM"
  count: number;
}

export interface RegistrationsByMonth {
  months: number;
  data: ApiRegistrationMonth[];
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

// ─── Endpoints ────────────────────────────────────────────────────────────────

/** Full user analytics — one big object used to populate KPI cards + charts. */
export async function getUserStats(): Promise<ApiUserStats> {
  const res = await authFetch(`${API_BASE}/admin/stats/users`);
  return handle<ApiUserStats>(res);
}

/** Users whose last login exceeds the threshold (or who never logged in). */
export async function listInactiveUsers(params: { days?: number; limit?: number; page?: number } = {}): Promise<InactiveUsersPage> {
  const { days = 30, limit = 20, page = 1 } = params;
  const qs = `days=${days}&limit=${limit}&page=${page}`;
  const res = await authFetch(`${API_BASE}/admin/stats/inactive-users?${qs}`);
  return handle<InactiveUsersPage>(res);
}

/** Daily registration count over the last `days` days (default 30). */
export async function getRegistrationsByDay(days = 30): Promise<RegistrationsByDay> {
  const res = await authFetch(`${API_BASE}/admin/stats/registrations?days=${days}`);
  return handle<RegistrationsByDay>(res);
}

/** Monthly registration count over the last `months` months (default 12). */
export async function getRegistrationsByMonth(months = 12): Promise<RegistrationsByMonth> {
  const res = await authFetch(`${API_BASE}/admin/stats/registrations/monthly?months=${months}`);
  return handle<RegistrationsByMonth>(res);
}
