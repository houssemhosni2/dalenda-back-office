"use client";

/**
 * Admin Tutoriels — typed client for the tutorials FastAPI microservice
 * (`https://dev-filemanagement.devysia.eu/api/v1`, proxied via `/api/tutorials`).
 *
 * Field names and enums match the service's OpenAPI 3.1 spec exactly (see
 * /openapi.json on the service). Most responses come back as the raw schema,
 * but the running deployment wraps a few in `{ code, message, data }`; the
 * `request()` helper handles both forms so callers always see the inner type.
 */

import { AUTH_STORAGE_KEY } from "@/lib/constants";

const BASE = "/api/tutorials";

// ─── Envelope (optional — present on some endpoints, absent on others) ──────

export interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T;
}

// ─── Backend enums (verbatim from OpenAPI) ──────────────────────────────────

/**
 * Backend category slugs. Distinct from the frontend's display ids — see the
 * mapping table in `adapt-tutorial.ts`.
 */
export type TutorialCategoryBackend =
  | "dashboard"
  | "ai_chat"
  | "agents"
  | "automation"
  | "file_manager"
  | "images"
  | "email"
  | "speech_to_text"
  | "notes"
  | "kanban"
  | "calendar"
  | "community"
  | "ideabox";

export type TutorialLevelBackend = "beginner" | "intermediate" | "advanced";
export type TutorialKind = "video" | "article";

// ─── Tutorial DTOs ──────────────────────────────────────────────────────────

/** GET /tutorials/{uuid} response. Mirrors the `TutorialResponse` schema. */
export interface TutorialDTO {
  /** UUID — primary key, used in path params as `{uuid}`. */
  id: string;
  title: string;
  description: string;
  category: TutorialCategoryBackend;
  level: TutorialLevelBackend;
  kind: TutorialKind;
  /** Duration in minutes (integer). */
  durationMinutes: number;
  featured: boolean;
  /** Video URL (YouTube/Vimeo/external) or backend media path. */
  url: string | null;
  /** Article body (plain text with line breaks). */
  content: string | null;
  /** Cover image — backend media path or external URL. */
  thumbnail_url: string | null;
  gradient_from: string | null;
  gradient_to: string | null;
  /** Position in the guided tour (0-indexed). */
  position: number;
  /** Auto-assigned display number. */
  tutorial_number: number;
  /** Per-user completion flag — populated from the caller's JWT. */
  completed_by_me: boolean;
  created_at: string;
  updated_at: string;
}

export interface TutorialCreateInput {
  title: string;
  description: string;
  category: TutorialCategoryBackend;
  level: TutorialLevelBackend;
  kind: TutorialKind;
  durationMinutes: number;
  featured?: boolean;
  url?: string | null;
  content?: string | null;
  thumbnail_url?: string | null;
  gradient_from?: string | null;
  gradient_to?: string | null;
}

/** PUT /tutorials/{uuid} — all fields optional, accepts the same shape. */
export type TutorialUpdateInput = Partial<TutorialCreateInput> & {
  position?: number;
};

export interface TutorialListResponse {
  items: TutorialDTO[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

export interface CategoryItem {
  /** Backend category slug, e.g. "ai_chat". */
  slug: TutorialCategoryBackend;
  /** Human label provided by the backend (already localized server-side). */
  label: string;
  count: number;
}

export interface ReorderRequest {
  position: number;
}

// ─── Auth ────────────────────────────────────────────────────────────────────

/**
 * POST /auth/token body. This is a dev-mint endpoint — the backend signs a
 * JWT for the given user_uuid + role without checking credentials. Useful
 * for issuing the TUTORIALS_DEV_TOKEN value used by the proxy.
 */
export interface TokenRequest {
  user_uuid: string;
  role: "user" | "admin";
  user_id?: number | null;
}

export interface TokenResponse {
  access_token: string;
  /** Always "bearer" per OpenAPI const. */
  token_type: "bearer";
}

// /auth/me returns an untyped object in the spec — caller treats it as loose.
export type MeResponse = Record<string, unknown>;

// ─── Completions ────────────────────────────────────────────────────────────

export interface CompletionStatusResponse {
  completed: boolean;
  completed_at: string | null;
}

// ─── Progress ───────────────────────────────────────────────────────────────

/** GET /progress/me + /progress/users/{user_uuid}. */
export interface ProgressResponse {
  completed: number;
  total: number;
  /** 0..100. */
  percentage: number;
}

export interface CategoryProgressResponse {
  category: TutorialCategoryBackend;
  label: string;
  completed: number;
  total: number;
  percentage: number;
}

export interface TopCompletedTutorial {
  uuid: string;
  title: string;
  completion_count: number;
}

export interface GlobalStatsResponse {
  total_tutorials: number;
  total_completions: number;
  total_unique_users: number;
  top_completed: TopCompletedTutorial[];
}

// ─── Media ──────────────────────────────────────────────────────────────────

export interface MediaUploadResponse {
  /** Backend path — pass through `toProxiedMediaUrl` for browser use. */
  url: string;
  /** Either "video" or "image". */
  type: "video" | "image";
}

// ─── HTTP helper ─────────────────────────────────────────────────────────────

function buildQuery(params?: Record<string, string | number | boolean | undefined | null>): string {
  if (!params) return "";
  const entries = Object.entries(params).flatMap(([k, v]) =>
    v === undefined || v === null || v === "" ? [] : [[k, String(v)]],
  ) as [string, string][];
  if (entries.length === 0) return "";
  return "?" + new URLSearchParams(entries).toString();
}

async function request<T>(
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  body?: unknown,
  init?: RequestInit,
): Promise<T> {
  const url = `${BASE}${path}`;
  const headers: HeadersInit = {
    Accept: "application/json",
    ...(init?.headers || {}),
  };
  if (body !== undefined && !(body instanceof FormData)) {
    (headers as Record<string, string>)["Content-Type"] = "application/json";
  }

  const res = await fetch(url, {
    method,
    headers,
    body:
      body === undefined
        ? undefined
        : body instanceof FormData
          ? body
          : JSON.stringify(body),
    credentials: "include",
    ...init,
  });

  const text = await res.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
  }

  if (!res.ok) {
    // Same error-fallback ladder as the ideas-box service: try envelope
    // field-level validation, FastAPI string detail, FastAPI pydantic array,
    // then bare envelope message.
    let msg = `${method} ${path} failed (${res.status})`;
    if (parsed && typeof parsed === "object") {
      const obj = parsed as Record<string, unknown>;
      if (Array.isArray(obj.data) && obj.data.length > 0) {
        const joined = obj.data
          .map((d) => {
            if (d && typeof d === "object") {
              const e = d as { field?: string; message?: string };
              if (e.field && e.message) {
                const field = e.field.replace(/^body\./, "");
                return `${field}: ${e.message}`;
              }
              return e.message ?? "";
            }
            return String(d);
          })
          .filter(Boolean)
          .join(" · ");
        if (joined) msg = joined;
      } else if (typeof obj.detail === "string") {
        msg = obj.detail;
      } else if (Array.isArray(obj.detail)) {
        msg = obj.detail
          .map((d) => {
            if (d && typeof d === "object") {
              const e = d as { loc?: unknown[]; msg?: string };
              const field = Array.isArray(e.loc) ? e.loc.slice(1).join(".") : "";
              return field ? `${field}: ${e.msg ?? ""}` : e.msg ?? "";
            }
            return String(d);
          })
          .filter(Boolean)
          .join(" · ") || msg;
      } else if (typeof obj.message === "string") {
        msg = obj.message;
      }
    }
    throw new Error(msg);
  }

  // Some endpoints wrap the payload in `{ code, message, data }`; others return
  // the schema directly. Unwrap when both envelope keys are present.
  if (
    parsed &&
    typeof parsed === "object" &&
    "data" in parsed &&
    "code" in parsed &&
    "message" in parsed
  ) {
    return (parsed as ApiEnvelope<T>).data;
  }
  return parsed as T;
}

// ─── Media URL helpers ──────────────────────────────────────────────────────

/**
 * Rewrite a backend media URL to a path the browser can fetch through our
 * authenticated proxy at `/api/tutorials/media/<id>`. Handles every shape
 * the backend has been observed to emit:
 *
 *   - "/api/v1/media/<id>"                   → standard backend-relative path
 *   - "/media/<id>"                          → trimmed backend path
 *   - "https://host/api/v1/media/<id>"       → absolute URL to our backend
 *   - "https://minio.devysia.eu/bucket/<id>" → absolute MinIO URL (extract id)
 *   - "<uuid-or-filename>"                   → bare file id from POST response
 *   - "/api/tutorials/media/<id>"            → already proxied (passthrough)
 *   - "https://images.unsplash.com/..."      → external image (passthrough)
 *
 * External URLs (Unsplash, YouTube, etc.) pass through unchanged so the form
 * still accepts pasted public URLs without re-uploading.
 */
export function toProxiedMediaUrl(backendUrl: string | null | undefined): string {
  if (!backendUrl) return "";
  const url = backendUrl.trim();
  if (!url) return "";

  // Already proxied — leave as is.
  if (url.startsWith("/api/tutorials/")) return url;

  // Standard backend-relative path.
  if (url.startsWith("/api/v1/")) {
    return "/api/tutorials/" + url.slice("/api/v1/".length);
  }

  // Backend path without the /api/v1 prefix (sometimes the response strips it).
  if (url.startsWith("/media/")) {
    return "/api/tutorials" + url;
  }

  // Absolute URL — try to extract the /api/v1/media/<id> segment or fall back
  // to extracting the file id at the end of the path for known media hosts.
  if (url.startsWith("http://") || url.startsWith("https://")) {
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return url;
    }
    const apiIdx = parsed.pathname.indexOf("/api/v1/");
    if (apiIdx >= 0) {
      return "/api/tutorials/" + parsed.pathname.slice(apiIdx + "/api/v1/".length);
    }
    // MinIO / S3 direct URL — pull the last segment as the file id and route
    // through our authenticated proxy.
    const lastSeg = parsed.pathname.replace(/\/+$/, "").split("/").pop();
    if (lastSeg && /^[a-zA-Z0-9_.-]{8,}$/.test(lastSeg)) {
      return `/api/tutorials/media/${lastSeg}`;
    }
    // Treat as external image (Unsplash, etc.).
    return url;
  }

  // Bare identifier — UUID, filename, or short id. Proxy via /media/<id>.
  if (
    /^[a-f0-9-]{8,}$/i.test(url) ||
    /^[a-zA-Z0-9_.-]+\.(jpg|jpeg|png|gif|webp|mp4|webm|mov)$/i.test(url)
  ) {
    return `/api/tutorials/media/${url}`;
  }

  return url;
}

export function fileIdFromMediaUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const parts = url.replace(/\/+$/, "").split("/");
  const last = parts[parts.length - 1];
  return last || null;
}

/**
 * Decode the JWT `sub` claim to get the current user's UUID — used by
 * endpoints that want the caller's id as a path/query param (e.g.
 * `/progress/users/{user_uuid}`).
 */
export function getCurrentUserUuid(): string | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
  if (!raw) return null;
  try {
    const session = JSON.parse(raw) as { access_token?: string };
    const token = session.access_token;
    if (!token) return null;
    const base64 = token.split(".")[1];
    if (!base64) return null;
    const decoded = atob(base64.replace(/-/g, "+").replace(/_/g, "/"));
    const payload = JSON.parse(decoded) as { sub?: string };
    return payload.sub ?? null;
  } catch {
    return null;
  }
}

// ─── Service ─────────────────────────────────────────────────────────────────

export const adminTutorialsService = {
  // ── Auth ────────────────────────────────────────────────────────────────
  // POST /auth/token — dev-mint a JWT. NOT a credential-checked login: the
  // service signs whatever user_uuid + role you pass. Use it to refresh
  // TUTORIALS_DEV_TOKEN in .env.local, not as a runtime auth flow.
  mintToken(payload: TokenRequest): Promise<TokenResponse> {
    return request("POST", "/auth/token", payload);
  },
  me(): Promise<MeResponse> {
    return request("GET", "/auth/me");
  },

  // ── Tutorials: read ─────────────────────────────────────────────────────
  listTutorials(params?: {
    page?: number;
    size?: number;
    category?: TutorialCategoryBackend;
    level?: TutorialLevelBackend;
    kind?: TutorialKind;
    q?: string;
  }): Promise<TutorialListResponse> {
    return request("GET", `/tutorials${buildQuery({ page: 1, size: 50, ...params })}`);
  },
  getTutorial(uuid: string): Promise<TutorialDTO> {
    return request("GET", `/tutorials/${uuid}`);
  },
  searchTutorials(q: string, params?: { page?: number; size?: number }): Promise<TutorialListResponse> {
    return request("GET", `/tutorials/search${buildQuery({ q, page: 1, size: 20, ...params })}`);
  },
  listFeatured(): Promise<TutorialDTO[]> {
    return request("GET", "/tutorials/featured");
  },
  listCategories(): Promise<CategoryItem[]> {
    return request("GET", "/tutorials/categories");
  },
  getTour(): Promise<TutorialDTO[]> {
    return request("GET", "/tutorials/tour");
  },
  listByCategory(category: TutorialCategoryBackend): Promise<TutorialDTO[]> {
    return request("GET", `/tutorials/category/${category}`);
  },
  listByLevel(level: TutorialLevelBackend): Promise<TutorialDTO[]> {
    return request("GET", `/tutorials/level/${level}`);
  },
  listByKind(kind: TutorialKind): Promise<TutorialDTO[]> {
    return request("GET", `/tutorials/kind/${kind}`);
  },
  // Note: backend returns a bare array here, NOT a TutorialListResponse.
  listDeleted(params?: { page?: number; size?: number }): Promise<TutorialDTO[]> {
    return request("GET", `/tutorials/deleted${buildQuery({ page: 1, size: 50, ...params })}`);
  },

  // ── Tutorials: write (admin) ────────────────────────────────────────────
  createTutorial(payload: TutorialCreateInput): Promise<TutorialDTO> {
    return request("POST", "/tutorials", payload);
  },
  updateTutorial(uuid: string, payload: TutorialUpdateInput): Promise<TutorialDTO> {
    return request("PUT", `/tutorials/${uuid}`, payload);
  },
  // Soft-delete. Returns the now-archived tutorial.
  archiveTutorial(uuid: string): Promise<TutorialDTO> {
    return request("DELETE", `/tutorials/${uuid}`);
  },
  // Hard-delete. Returns 200 with an empty object per OpenAPI.
  hardDeleteTutorial(uuid: string): Promise<unknown> {
    return request("DELETE", `/tutorials/${uuid}/permanent`);
  },
  restoreTutorial(uuid: string): Promise<TutorialDTO> {
    return request("POST", `/tutorials/${uuid}/restore`);
  },
  // Pure toggle — no request body. Backend flips `featured` and handles the
  // single-featured invariant by demoting whichever was featured before.
  toggleFeatured(uuid: string): Promise<TutorialDTO> {
    return request("POST", `/tutorials/${uuid}/feature`);
  },
  reorderTutorial(uuid: string, position: number): Promise<TutorialDTO> {
    const body: ReorderRequest = { position };
    return request("POST", `/tutorials/${uuid}/reorder`, body);
  },

  // ── Completions (per-user, mostly for the client app) ──────────────────
  markComplete(uuid: string): Promise<CompletionStatusResponse> {
    return request("POST", `/tutorials/${uuid}/complete`);
  },
  unmarkComplete(uuid: string): Promise<CompletionStatusResponse> {
    return request("POST", `/tutorials/${uuid}/uncomplete`);
  },
  getCompletion(uuid: string): Promise<CompletionStatusResponse> {
    return request("GET", `/tutorials/${uuid}/completion`);
  },
  // Returns a paginated list of tutorials, not raw completion records.
  listMyCompletions(params?: { page?: number; size?: number }): Promise<TutorialListResponse> {
    return request("GET", `/completions/me${buildQuery({ page: 1, size: 50, ...params })}`);
  },

  // ── Progress ────────────────────────────────────────────────────────────
  getMyProgress(): Promise<ProgressResponse> {
    return request("GET", "/progress/me");
  },
  getMyProgressByCategory(): Promise<CategoryProgressResponse[]> {
    return request("GET", "/progress/me/by-category");
  },
  // Admin-only.
  getPlatformStats(): Promise<GlobalStatsResponse> {
    return request("GET", "/progress/stats");
  },
  getUserProgress(userUuid: string): Promise<ProgressResponse> {
    return request("GET", `/progress/users/${userUuid}`);
  },

  // ── Media (GridFS-backed) ───────────────────────────────────────────────
  // POST /media/video — multipart upload, field name `file` (confirmed in
  // OpenAPI `Body_upload_video_*`). Response is `{ url, type }`.
  uploadVideo(file: File): Promise<MediaUploadResponse> {
    const fd = new FormData();
    fd.append("file", file);
    return request("POST", "/media/video", fd);
  },
  uploadThumbnail(file: File): Promise<MediaUploadResponse> {
    const fd = new FormData();
    fd.append("file", file);
    return request("POST", "/media/thumbnail", fd);
  },
  deleteMedia(fileId: string): Promise<unknown> {
    return request("DELETE", `/media/${fileId}`);
  },
};
