import { authFetch } from "@/components/providers/auth-provider";

// ─── Config ───────────────────────────────────────────────────────────────────

/** Base URL for every API call. Read from env so we can point the same
 *  build at dev / staging / prod without touching the code.
 *  Set NEXT_PUBLIC_API_BASE_URL in .env.local (see .env.example). */
export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://dev-user.devysia.eu/api/v1";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ApiPermission {
  id: number;
  name: string;
  description: string;
  resource: string;
  action: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface ApiRole {
  id: number;
  name: string;
  description: string;
  is_system_role: boolean;
  is_default: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  permissions?: ApiPermission[];
}

interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T;
}

interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface CreateRolePayload {
  name: string;
  description?: string;
}

export interface UpdateRolePayload {
  name?: string;
  description?: string;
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

// ─── Roles CRUD ───────────────────────────────────────────────────────────────

export async function listRoles(params: { limit?: number; page?: number } = {}): Promise<ApiRole[]> {
  const { limit = 100, page = 1 } = params;
  const res = await authFetch(`${API_BASE}/roles?limit=${limit}&page=${page}`);
  const data = await handle<ApiRole[] | Paginated<ApiRole>>(res);
  return Array.isArray(data) ? data : data.items;
}

export async function getRole(id: number): Promise<ApiRole> {
  const res = await authFetch(`${API_BASE}/roles/${id}`);
  return handle<ApiRole>(res);
}

export async function createRole(payload: CreateRolePayload): Promise<ApiRole> {
  const res = await authFetch(`${API_BASE}/roles`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return handle<ApiRole>(res);
}

export async function updateRole(id: number, payload: UpdateRolePayload): Promise<ApiRole> {
  const res = await authFetch(`${API_BASE}/roles/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  return handle<ApiRole>(res);
}

export async function deleteRole(id: number): Promise<void> {
  const res = await authFetch(`${API_BASE}/roles/${id}`, { method: "DELETE" });
  await handle<unknown>(res);
}

export async function hardDeleteRole(id: number): Promise<void> {
  const res = await authFetch(`${API_BASE}/roles/${id}/hard-delete`, { method: "DELETE" });
  await handle<unknown>(res);
}

export async function restoreRole(id: number): Promise<ApiRole> {
  const res = await authFetch(`${API_BASE}/roles/${id}/restore`, { method: "POST" });
  return handle<ApiRole>(res);
}

export async function listDeletedRoles(): Promise<ApiRole[]> {
  const res = await authFetch(`${API_BASE}/roles/deleted`);
  const data = await handle<ApiRole[] | Paginated<ApiRole>>(res);
  return Array.isArray(data) ? data : data.items;
}

export async function searchRoles(query: string): Promise<ApiRole[]> {
  const res = await authFetch(`${API_BASE}/roles/search?q=${encodeURIComponent(query)}`);
  const data = await handle<ApiRole[] | Paginated<ApiRole>>(res);
  return Array.isArray(data) ? data : data.items;
}

// ─── Role ↔ Permissions ───────────────────────────────────────────────────────

export async function getRolePermissions(roleId: number): Promise<ApiPermission[]> {
  const res = await authFetch(`${API_BASE}/roles/${roleId}/permissions`);
  return handle<ApiPermission[]>(res);
}

export async function assignPermissions(roleId: number, permissionIds: number[]): Promise<void> {
  const res = await authFetch(`${API_BASE}/roles/${roleId}/permissions`, {
    method: "POST",
    body: JSON.stringify({ permission_ids: permissionIds }),
  });
  await handle<unknown>(res);
}

// ─── Permissions ──────────────────────────────────────────────────────────────

export async function listPermissions(limit = 50, page = 1): Promise<Paginated<ApiPermission>> {
  const res = await authFetch(`${API_BASE}/permissions?limit=${limit}&page=${page}`);
  return handle<Paginated<ApiPermission>>(res);
}

export async function listAllPermissions(): Promise<ApiPermission[]> {
  const all: ApiPermission[] = [];
  let page = 1;
  const limit = 50;
  while (true) {
    const pageData = await listPermissions(limit, page);
    all.push(...pageData.items);
    const effectiveLimit = pageData.limit || limit;
    if (all.length >= pageData.total || pageData.items.length < effectiveLimit) break;
    page++;
    if (page > 20) break; // safety guard
  }
  return all;
}

// ─── Permissions CRUD ─────────────────────────────────────────────────────────

export interface CreatePermissionPayload {
  resource: string;
  action: string;
  description?: string;
}

export interface UpdatePermissionPayload {
  resource?: string;
  action?: string;
  description?: string;
}

export async function createPermission(payload: CreatePermissionPayload): Promise<ApiPermission> {
  const res = await authFetch(`${API_BASE}/permissions`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return handle<ApiPermission>(res);
}

export async function updatePermission(id: number, payload: UpdatePermissionPayload): Promise<ApiPermission> {
  const res = await authFetch(`${API_BASE}/permissions/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  return handle<ApiPermission>(res);
}

export async function deletePermission(id: number): Promise<void> {
  const res = await authFetch(`${API_BASE}/permissions/${id}`, { method: "DELETE" });
  await handle<unknown>(res);
}

export async function hardDeletePermission(id: number): Promise<void> {
  const res = await authFetch(`${API_BASE}/permissions/${id}/hard-delete`, { method: "DELETE" });
  await handle<unknown>(res);
}

export async function restorePermission(id: number): Promise<ApiPermission> {
  const res = await authFetch(`${API_BASE}/permissions/${id}/restore`, { method: "POST" });
  return handle<ApiPermission>(res);
}
