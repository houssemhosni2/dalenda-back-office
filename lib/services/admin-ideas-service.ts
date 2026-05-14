"use client";

/**
 * Admin Boîte à Idées — typed client for the ideas-box FastAPI service.
 *
 * All endpoints go through the Next.js proxy at `/api/ideas/*` which injects
 * the Bearer token from the access-token cookie before forwarding to the
 * real backend (`IDEAS_API_URL`, default `http://51.210.11.219:8006/api/v1`).
 *
 * The backend wraps every payload in an `ApiEnvelope<T>` (`{ code, message,
 * data }`); the `request()` helper unwraps `data` so each method's return
 * type is the inner shape only.
 */

import { AUTH_STORAGE_KEY } from "@/lib/constants";

const BASE = "/api/ideas";

// ─── Envelope ────────────────────────────────────────────────────────────────

export interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T;
}

// ─── Shared types ────────────────────────────────────────────────────────────

export type IdeaStatus = "nouvelle" | "en_cours" | "planifiee" | "realisee" | "rejetee";
export type IdeaTarget = "b2c" | "b2b" | "b2b2c" | "internal";

export interface KpiMetric {
  total: number;
  percentage_change: number;
}

export interface AdminOverview {
  total_ideas: KpiMetric;
  total_votes: KpiMetric;
  done_count: KpiMetric;
  pending_count: KpiMetric;
}

export interface ModerationSummary {
  unanswered_by_admin: number;
  unassigned: number;
  featured: number;
  flagged: number;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

export interface DistributionItem {
  /** Status or category key (depends on endpoint). */
  key?: string;
  status?: IdeaStatus;
  category?: string;
  count: number;
  percentage?: number;
}

// `AdminIdeaDTO` is the union of fields the various admin/ideas endpoints
// return (listings, top-voted, recent, detail). Both legacy + new field
// names are kept as optional so we can read mixed payloads — the adapter
// at `./adapt-idea.ts` projects this onto the mock `AdminIdea` shape used
// by the rendering components.
export interface AdminIdeaDTO {
  id: string;
  title: string;
  summary?: string;
  content?: string;
  full_content?: string;
  // ── Legacy listing fields (kept for backwards-compat with mock-driven UI) ──
  author?: string;
  author_email?: string;
  author_initials?: string;
  category?: string | string[];
  categories?: string[];
  tags?: string[];
  status: IdeaStatus | string;
  votes?: number;
  comments?: number;
  views?: number;
  created_at?: string;
  updated_at?: string;
  publish_date?: string;
  admin_response?: string;
  admin_note?: string;
  assigned_to?: string | null;
  featured?: boolean;
  flagged?: boolean;
  target?: IdeaTarget;
  countries?: string[];
  country?: string[];
  created_by_admin?: boolean;
  // ── New listing fields (matches `GET /admin/ideas` actual payload) ──
  idea_number?: number;
  idea_code?: string;
  author_id?: string;
  is_featured?: boolean | string;
  likes_count?: number;
  comments_count?: number;
  views_count?: number;
  media_url?: string | null;
  media_type?: MediaType;
  images?: string[];
}

// ─── Full idea DTO (POST /ideas response shape) ─────────────────────────────
// The public/admin write endpoint at /ideas returns a richer document than
// the listing endpoints under /admin/*. Field names use snake_case and
// arrays for category/tags/country/images. Keep this separate from
// AdminIdeaDTO so we can iterate the listing shape without breaking writes.

export type MediaType = "image" | "video" | "none" | string;

// Response shape of POST /ideas/media (envelope already unwrapped).
// `url` is a backend-relative path like "/api/v1/ideas/media/<file_id>" —
// pass it through `toProxiedMediaUrl` before using it as an <img src>.
export interface MediaUploadResponse {
  url: string;
  media_type: MediaType;
}

export interface IdeaDTO {
  id: string;
  idea_number?: number;
  idea_code?: string;
  title: string;
  summary?: string;
  full_content?: string;
  author_id?: string;
  category: string[];
  tags: string[];
  country?: string[];
  target?: IdeaTarget;
  status?: string;
  media_url?: string | null;
  media_type?: MediaType;
  images?: string[];
  before_time?: string | null;
  after_time?: string | null;
  ai_summary?: string | null;
  likes_count?: number;
  comments_count?: number;
  views_count?: number;
  translations?: unknown | null;
  // Backend sometimes returns "false"/"true" as a string for this field.
  is_featured?: boolean | string;
  assigned_to?: string | null;
  admin_note?: string | null;
  liked_by_me?: boolean;
  saved_by_me?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface IdeaCreateInput {
  title: string;
  summary: string;
  // Required by the backend even though Swagger shows it as a plain "string"
  // example. A 422 with `body.full_content: "Field required"` confirmed it.
  full_content: string;
  category: string[];
  tags?: string[];
  country?: string[];
  target?: IdeaTarget;
  images?: string[];
  media_type?: MediaType;
  before_time?: string;
  after_time?: string;
}

// PUT /ideas/{idea_id} accepts the same body as create with two differences:
// every field is optional (partial update), and `status` becomes editable.
// `translations` is also in the schema but skipped here — it's an i18n
// editor surface we don't expose yet.
export interface IdeaUpdateInput {
  title?: string;
  summary?: string;
  full_content?: string;
  category?: string[];
  tags?: string[];
  country?: string[];
  target?: IdeaTarget;
  status?: string;
  images?: string[];
  media_type?: MediaType;
  before_time?: string;
  after_time?: string;
}

export interface CategoryDTO {
  id: string;
  name: string;
  slug: string;
  description?: string;
  idea_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface CategoryCreateInput {
  name: string;
  slug: string;
  description?: string;
}

export type CategoryUpdateInput = Partial<CategoryCreateInput>;

export interface TagDTO {
  id: string;
  name: string;
  idea_count?: number;
  created_at?: string;
  updated_at?: string;
}

// `/admin/tags/popular` and `/admin/tags/cloud` return a different (lighter)
// shape — just the name and the usage count, no id/timestamps. We keep this
// distinct so consumers can't accidentally treat one as the other.
export interface TagCountDTO {
  name: string;
  count: number;
}

// Shape of a comment as returned by GET /ideas/{idea_id}/comments and
// the per-comment POST/DELETE endpoints. `replies` is only populated on
// the listing endpoint, where the backend returns nested children.
export interface CommentDTO {
  id: string;
  idea_id: string;
  author_id: string;
  parent_id?: string | null;
  text: string;
  created_at: string;
  updated_at: string;
  /** Present on listing responses only; undefined on POST/DELETE returns. */
  replies?: CommentDTO[];
  /** Some backends include this on soft-deleted records returned via DELETE. */
  deleted_at?: string | null;
}

export interface ModerationReportDTO {
  id: string;
  idea_id: string;
  reason: string;
  reporter?: string;
  status: "pending" | "resolved" | "dismissed";
  created_at: string;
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
    // The backend can return errors in several shapes. We try each so the
    // toast surfaces something actionable instead of a generic "failed (422)":
    //   1. Envelope with field-level validation:
    //      { code, message: "Validation error", data: [{ field, message }] }
    //   2. Envelope with a single human message: { code, message, data }
    //   3. FastAPI default with string detail:  { detail: "Some message" }
    //   4. FastAPI default with pydantic array: { detail: [{ loc, msg, type }] }
    let msg = `${method} ${path} failed (${res.status})`;
    if (parsed && typeof parsed === "object") {
      const obj = parsed as Record<string, unknown>;
      // (1) Envelope-style field validation array
      if (Array.isArray(obj.data) && obj.data.length > 0) {
        const joined = obj.data
          .map((d) => {
            if (d && typeof d === "object") {
              const e = d as { field?: string; message?: string };
              if (e.field && e.message) {
                // Strip the "body." prefix the backend prepends — admins
                // shouldn't have to know it's a request-body field.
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
        // Last fallback: the bare envelope message (e.g. "Validation error"
        // without details — better than nothing).
        msg = obj.message;
      }
    }
    throw new Error(msg);
  }

  // Unwrap the API envelope: every successful payload is `{ code, message, data }`.
  // Fall back to the raw value if a future endpoint returns something flat.
  if (
    parsed &&
    typeof parsed === "object" &&
    "data" in parsed &&
    "code" in parsed
  ) {
    return (parsed as ApiEnvelope<T>).data;
  }
  return parsed as T;
}

// ─── Auth helper ────────────────────────────────────────────────────────────
// Several admin endpoints want the *caller's* UUID as a query/body parameter
// (e.g. `reporter_id` on POST /admin/ideas/{id}/report). That UUID lives in
// the JWT `sub` claim — we decode it client-side rather than threading it
// through every component. Returns null if the token is missing/malformed.
// Backend returns media URLs like "/api/v1/ideas/media/<id>" — the browser
// can't load them directly (CORS + missing Bearer). Rewrite them to our
// Next.js proxy path "/api/ideas/ideas/media/<id>" so the same proxy that
// injects the access-token cookie serves the binary.
export function toProxiedMediaUrl(backendUrl: string | null | undefined): string {
  if (!backendUrl) return "";
  if (backendUrl.startsWith("/api/v1/")) {
    return "/api/ideas/" + backendUrl.slice("/api/v1/".length);
  }
  // Already proxied or a full external URL — pass through.
  return backendUrl;
}

// Extract the file_id (last path segment) from a backend media URL.
// Used to call DELETE /ideas/media/{file_id} when the admin removes a media.
export function fileIdFromMediaUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const parts = url.replace(/\/+$/, "").split("/");
  const last = parts[parts.length - 1];
  return last || null;
}

export function getCurrentAdminUuid(): string | null {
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

export const adminIdeasService = {
  // ── Media (upload / serve / delete) ───────────────────────────────────
  // POST /ideas/media — multipart upload. Field name is `file` (confirmed
  // via Swagger Try-it-out). The 201 response wraps `{ url, media_type }`
  // where `url` is a **backend** path like "/api/v1/ideas/media/<file_id>".
  // To display it in the browser we must rewrite it to the Next.js proxy
  // path via `toProxiedMediaUrl` (so the Bearer token gets injected).
  uploadMedia(file: File): Promise<MediaUploadResponse> {
    const fd = new FormData();
    fd.append("file", file);
    return request("POST", "/ideas/media", fd);
  },
  // DELETE /ideas/media/{file_id} — 204 No Content. `file_id` is the last
  // path segment of the `url` returned by `uploadMedia` (see `fileIdFromMediaUrl`).
  deleteMedia(fileId: string): Promise<void> {
    return request("DELETE", `/ideas/media/${fileId}`);
  },

  // ── Idea write (public/admin shared endpoint) ──────────────────────────
  // Note: POST goes to `/ideas`, NOT `/admin/ideas`. The admin token is
  // accepted there as the author (the response `author_id` matches the
  // JWT `sub` claim).
  createIdea(payload: IdeaCreateInput): Promise<IdeaDTO> {
    return request("POST", "/ideas", payload);
  },

  // Partial update — only fields present in `payload` are changed.
  updateIdea(ideaId: string, payload: IdeaUpdateInput): Promise<IdeaDTO> {
    return request("PUT", `/ideas/${ideaId}`, payload);
  },

  // GET /ideas/{id} — full single-idea fetch (includes media_url, admin_note,
  // assigned_to, translations…). The listing endpoint /admin/ideas omits
  // some of these, so the detail view always re-fetches via this route.
  getIdea(ideaId: string): Promise<IdeaDTO> {
    return request("GET", `/ideas/${ideaId}`);
  },

  // POST /ideas/{id}/summarize — trigger backend AI summary generation.
  // Returns the updated idea with `ai_summary` populated. May be slow
  // (LLM call) — caller should show a loading state during the request.
  summarizeIdea(ideaId: string): Promise<IdeaDTO> {
    return request("POST", `/ideas/${ideaId}/summarize`);
  },

  // GET /ideas/search?q=…&page=…&size=… — full-text search across the
  // public ideas catalog. Returns a paginated `IdeaDTO[]`. We use this in
  // the admin table for server-side search so the user isn't limited to
  // filtering the current page.
  searchIdeas(q: string, params?: { page?: number; size?: number }): Promise<Paginated<IdeaDTO>> {
    return request("GET", `/ideas/search${buildQuery({ q, page: 1, size: 20, ...params })}`);
  },

  // Soft delete — the idea is hidden from listings but remains restorable
  // via /ideas/deleted + /ideas/{id}/restore. Returns the deleted idea.
  deleteIdea(ideaId: string): Promise<IdeaDTO> {
    return request("DELETE", `/ideas/${ideaId}`);
  },

  // Hard delete — irreversible. Backend returns 204 No Content.
  hardDeleteIdea(ideaId: string): Promise<void> {
    return request("DELETE", `/ideas/${ideaId}/permanent`);
  },

  // Restore a previously soft-deleted idea.
  restoreIdea(ideaId: string): Promise<IdeaDTO> {
    return request("POST", `/ideas/${ideaId}/restore`);
  },

  // List soft-deleted ideas (admin recycle-bin view).
  listDeletedIdeas(params?: { page?: number; size?: number }): Promise<Paginated<AdminIdeaDTO>> {
    return request("GET", `/ideas/deleted${buildQuery({ page: 1, size: 20, ...params })}`);
  },

  // ── Listings ────────────────────────────────────────────────────────────
  listAdminIdeas(params?: {
    sort_by?: "most_voted" | "most_recent" | "most_commented";
    status?: IdeaStatus;
    category?: string;
    search?: string;
    page?: number;
    size?: number;
  }): Promise<Paginated<AdminIdeaDTO>> {
    return request("GET", `/admin/ideas${buildQuery(params)}`);
  },

  // ── Dashboard KPIs / charts ────────────────────────────────────────────
  getOverview(): Promise<AdminOverview> {
    return request("GET", "/admin/overview");
  },
  getTopVoted(limit = 3): Promise<AdminIdeaDTO[]> {
    return request("GET", `/admin/top-voted${buildQuery({ limit })}`);
  },
  getStatusDistribution(): Promise<DistributionItem[]> {
    return request("GET", "/admin/status-distribution");
  },
  getCategoryDistribution(): Promise<DistributionItem[]> {
    return request("GET", "/admin/category-distribution");
  },
  getRecent(limit = 10): Promise<AdminIdeaDTO[]> {
    return request("GET", `/admin/recent${buildQuery({ limit })}`);
  },

  // ── Moderation ─────────────────────────────────────────────────────────
  getModerationSummary(): Promise<ModerationSummary> {
    return request("GET", "/admin/moderation/summary");
  },
  getFlagged(params?: { skip?: number; limit?: number }): Promise<AdminIdeaDTO[]> {
    return request("GET", `/admin/moderation/flagged${buildQuery({ skip: 0, limit: 20, ...params })}`);
  },
  // POST /admin/ideas/{idea_id}/report?reporter_id={uuid}
  // The backend takes `reporter_id` as a REQUIRED query param (UUID) — the
  // admin's own JWT `sub` if they're filing on their own behalf — and a JSON
  // body `{ reason, description }`. Returns the created ModerationReport (201).
  reportIdea(
    ideaId: string,
    reporterId: string,
    payload: { reason: string; description?: string },
  ): Promise<ModerationReportDTO> {
    return request(
      "POST",
      `/admin/ideas/${ideaId}/report${buildQuery({ reporter_id: reporterId })}`,
      payload,
    );
  },

  // PUT /admin/moderation/reports/{report_id}?status={reviewed|dismissed}
  // Status passed as query param, no body. NOTE: listing reports to obtain
  // `reportId` isn't exposed by the API yet — only flagged ideas via
  // `getFlagged` — so this is currently only callable when you already hold
  // a report_id from elsewhere.
  resolveReport(reportId: string, status: "reviewed" | "dismissed"): Promise<ModerationReportDTO> {
    return request("PUT", `/admin/moderation/reports/${reportId}${buildQuery({ status })}`);
  },

  // ── Idea lifecycle (per-idea writes) ───────────────────────────────────
  updateIdeaStatus(ideaId: string, status: IdeaStatus): Promise<AdminIdeaDTO> {
    return request("PUT", `/admin/ideas/${ideaId}/status`, { status });
  },
  // PUT /admin/ideas/{idea_id}/assign — body `{ assigned_to: uuid }`.
  // Passing an empty string un-assigns (backend accepts null/empty as "clear").
  assignIdea(ideaId: string, assignedTo: string | null): Promise<IdeaDTO> {
    return request("PUT", `/admin/ideas/${ideaId}/assign`, { assigned_to: assignedTo });
  },
  toggleFeatured(ideaId: string, featured?: boolean): Promise<AdminIdeaDTO> {
    return request("POST", `/admin/ideas/${ideaId}/feature`, featured === undefined ? {} : { featured });
  },
  // PUT /admin/ideas/{idea_id}/note — body `{ admin_note: string }`.
  addAdminNote(ideaId: string, note: string): Promise<IdeaDTO> {
    return request("PUT", `/admin/ideas/${ideaId}/note`, { admin_note: note });
  },

  // ── Categories ─────────────────────────────────────────────────────────
  listCategories(): Promise<CategoryDTO[]> {
    return request("GET", "/admin/categories");
  },
  createCategory(payload: CategoryCreateInput): Promise<CategoryDTO> {
    return request("POST", "/admin/categories", payload);
  },
  updateCategory(categoryId: string, patch: CategoryUpdateInput): Promise<CategoryDTO> {
    return request("PUT", `/admin/categories/${categoryId}`, patch);
  },
  // Backend returns 204 No Content on success, so we type the return as `void`.
  deleteCategory(categoryId: string): Promise<void> {
    return request("DELETE", `/admin/categories/${categoryId}`);
  },

  // ── Tags ───────────────────────────────────────────────────────────────
  listTags(): Promise<TagDTO[]> {
    return request("GET", "/admin/tags");
  },
  createTag(payload: { name: string }): Promise<TagDTO> {
    return request("POST", "/admin/tags", payload);
  },
  deleteTag(tagId: string): Promise<void> {
    return request("DELETE", `/admin/tags/${tagId}`);
  },
  // Top N tags by usage. Response is the lighter `{name, count}` shape —
  // no id/timestamps, so this isn't suitable for deletion (use `listTags`
  // for that). Default limit matches the swagger default.
  getPopularTags(limit = 10): Promise<TagCountDTO[]> {
    return request("GET", `/admin/tags/popular${buildQuery({ limit })}`);
  },
  // All tags with their usage count — same shape as popular but unbounded.
  // Suitable for a weighted "tag cloud" visualization.
  getTagCloud(): Promise<TagCountDTO[]> {
    return request("GET", "/admin/tags/cloud");
  },

  // ── Comments ───────────────────────────────────────────────────────────
  // GET /ideas/{idea_id}/comments — paginated with `skip` + `limit` query
  // params (defaults: 0 / 50). Returns a tree where each top-level comment
  // may have a `replies` array of nested comments.
  listComments(ideaId: string, params?: { skip?: number; limit?: number }): Promise<CommentDTO[]> {
    return request("GET", `/ideas/${ideaId}/comments${buildQuery({ skip: 0, limit: 50, ...params })}`);
  },
  // POST /ideas/{idea_id}/comments — body `{ text, parent_id? }`. Pass
  // `parent_id` to reply to an existing comment, omit for a top-level reply.
  createComment(ideaId: string, payload: { text: string; parent_id?: string }): Promise<CommentDTO> {
    return request("POST", `/ideas/${ideaId}/comments`, payload);
  },
  // DELETE /ideas/{idea_id}/comments/{comment_id} — soft delete (restorable).
  // The 200 response echoes back the deleted comment.
  softDeleteComment(ideaId: string, commentId: string): Promise<CommentDTO> {
    return request("DELETE", `/ideas/${ideaId}/comments/${commentId}`);
  },
  // DELETE /ideas/{idea_id}/comments/{comment_id}/permanent — irreversible (204).
  hardDeleteComment(ideaId: string, commentId: string): Promise<void> {
    return request("DELETE", `/ideas/${ideaId}/comments/${commentId}/permanent`);
  },
  // POST /ideas/{idea_id}/comments/{comment_id}/restore — undo a soft delete.
  restoreComment(ideaId: string, commentId: string): Promise<CommentDTO> {
    return request("POST", `/ideas/${ideaId}/comments/${commentId}/restore`);
  },
};
