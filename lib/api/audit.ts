import { authFetch } from "@/components/providers/auth-provider";
import { API_BASE } from "./roles";

// ─── Types ────────────────────────────────────────────────────────────────────

/**
 * Shape of an audit log entry returned by GET /audit-logs.
 *
 * The `details` field is a flexible JSON object whose keys vary by (action, status).
 * Examples:
 *   - action="user.login" + status="success": { browser, os, login_type, timezone }
 *   - action="user.login" + status="failure": { email, reason }
 */
export interface ApiAuditLog {
  id: number;
  user_id: number | null;
  action: string;              // e.g. "user.login", "role.created", "role.hard_deleted"
  resource: string;            // e.g. "user", "role"
  resource_id: number | null;
  ip_address: string | null;
  user_agent: string | null;
  status: "success" | "failure" | string;
  details: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface AuditLogsPage {
  items: ApiAuditLog[];
  total: number;
  page: number;
  limit: number;
}

export interface AuditLogsQuery {
  limit?: number;
  page?: number;
  action?: string;
  user_id?: number;
  from?: string;   // RFC3339 e.g. "2026-04-01T00:00:00Z"
  to?: string;
}

interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T;
}

// ─── Categories (for UI grouping & color coding) ──────────────────────────────

export type AuditCategory = "auth" | "user" | "role" | "permission" | "session" | "password" | "other";

export const AUDIT_CATEGORIES: Record<AuditCategory, { label: string; short: string }> = {
  auth: { label: "Connexions", short: "Connexion" },
  user: { label: "Utilisateurs", short: "Utilisateur" },
  role: { label: "Rôles", short: "Rôle" },
  permission: { label: "Permissions", short: "Permission" },
  session: { label: "Sessions", short: "Session" },
  password: { label: "Mots de passe", short: "Mot de passe" },
  other: { label: "Autres", short: "Autre" },
};

/** Maps an audit action to its high-level category (for filtering + coloring). */
export function categoryForAction(action: string): AuditCategory {
  if (action === "user.login" || action === "user.logout" || action === "user.register") return "auth";
  if (action.startsWith("user.")) return "user";
  if (action.startsWith("role.")) return "role";
  if (action.startsWith("permission.")) return "permission";
  if (action.startsWith("session.")) return "session";
  if (action.startsWith("password.")) return "password";
  return "other";
}

// ─── Fetch ────────────────────────────────────────────────────────────────────

async function fetchAuditPage(path: string, query: AuditLogsQuery): Promise<AuditLogsPage> {
  const qs = new URLSearchParams();
  qs.set("limit", String(query.limit ?? 20));
  qs.set("page", String(query.page ?? 1));
  if (query.action) qs.set("action", query.action);
  if (typeof query.user_id === "number") qs.set("user_id", String(query.user_id));
  if (query.from) qs.set("from", query.from);
  if (query.to) qs.set("to", query.to);

  const res = await authFetch(`${API_BASE}${path}?${qs.toString()}`);
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status}: ${text || res.statusText}`);
  }
  const json: ApiEnvelope<AuditLogsPage> = await res.json();
  if (json.code !== 200 && json.code !== 201) {
    throw new Error(json.message || `API error (code ${json.code})`);
  }
  return json.data;
}

/** Generic audit logs — returns every type of audit event (auth, role, permission, …). */
export async function listAuditLogs(query: AuditLogsQuery = {}): Promise<AuditLogsPage> {
  return fetchAuditPage("/audit-logs", query);
}

/** Role-only audit logs — returns events like role.created, role.updated, role.restored, role.permissions_assigned, etc. */
export async function listRoleAuditLogs(query: AuditLogsQuery = {}): Promise<AuditLogsPage> {
  return fetchAuditPage("/admin/audit/roles", query);
}

/** Permission-only audit logs — returns events like permission.created, permission.updated, permission.deleted. */
export async function listPermissionAuditLogs(query: AuditLogsQuery = {}): Promise<AuditLogsPage> {
  return fetchAuditPage("/admin/audit/permissions", query);
}

/** Audit logs tied to a specific user (actions they did OR actions done on them). */
export async function listUserAuditLogs(userId: number, query: AuditLogsQuery = {}): Promise<AuditLogsPage> {
  return fetchAuditPage(`/admin/audit/users/${userId}`, query);
}

// ─── Helpers for UI formatting ────────────────────────────────────────────────

/** Friendly French label for a known action. Falls back to a generic label. */
export function formatAuditAction(action: string): string {
  const map: Record<string, string> = {
    // Auth (login / logout / register)
    "user.login": "Connexion",
    "user.logout": "Déconnexion",
    "user.register": "Inscription",

    // User lifecycle
    "user.created": "Création utilisateur",
    "user.updated": "Modification utilisateur",
    "user.deleted": "Suppression utilisateur",
    "user.hard_deleted": "Suppression définitive utilisateur",
    "user.restored": "Restauration utilisateur",
    "user.suspended": "Suspension utilisateur",
    "user.banned": "Bannissement",
    "user.muted": "Mise en silence",
    "user.reactivated": "Réactivation utilisateur",
    "user.verified": "Vérification utilisateur",

    // Roles
    "role.created": "Création de rôle",
    "role.updated": "Modification de rôle",
    "role.deleted": "Archivage de rôle",
    "role.hard_deleted": "Suppression définitive de rôle",
    "role.restored": "Restauration de rôle",
    "role.permissions_assigned": "Permissions assignées",

    // Permissions
    "permission.created": "Création de permission",
    "permission.updated": "Modification de permission",
    "permission.deleted": "Archivage de permission",
    "permission.hard_deleted": "Suppression définitive de permission",
    "permission.restored": "Restauration de permission",
    "permission.assigned": "Permissions assignées",
    "permission.revoked": "Permissions retirées",

    // Sessions
    "session.created": "Session créée",
    "session.terminated": "Session terminée",
    "session.expired": "Session expirée",

    // Password
    "password.changed": "Mot de passe modifié",
    "password.reset_requested": "Reset de mot de passe demandé",
    "password.reset_completed": "Mot de passe réinitialisé",
  };
  if (map[action]) return map[action];

  // Fallback: "role.hard_deleted" → "Rôle · hard deleted"
  const [cat, ...rest] = action.split(".");
  const verb = rest.join(".").replace(/_/g, " ");
  const catLabel = AUDIT_CATEGORIES[categoryForAction(action)].short;
  return `${catLabel} · ${verb}`;
}

/** Short human-friendly relative time like "il y a 3 min" / "il y a 2 j". */
export function formatRelativeTime(iso: string): string {
  const d = new Date(iso);
  const diff = Date.now() - d.getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60) return `il y a ${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `il y a ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `il y a ${h} h`;
  const days = Math.floor(h / 24);
  if (days < 7) return `il y a ${days} j`;
  return d.toLocaleDateString("fr-FR");
}

/**
 * Day bucket label ("Aujourd'hui", "Hier", "lundi 15 avril 2026").
 * Used to group logs in the UI.
 */
export function formatDayBucket(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const logDay = new Date(d);
  logDay.setHours(0, 0, 0, 0);

  if (logDay.getTime() === today.getTime()) return "Aujourd'hui";
  if (logDay.getTime() === yesterday.getTime()) return "Hier";
  return d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}
