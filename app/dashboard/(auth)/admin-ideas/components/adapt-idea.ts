// Adapter: AdminIdeaDTO (any shape returned by /admin/* endpoints) → the
// flat `AdminIdea` view-model the existing components were written against.
//
// The backend returns several variants depending on the endpoint:
//   - Listing (`GET /admin/ideas`):       likes_count / comments_count / views_count,
//                                          category: string[], is_featured: "false"
//   - Top-voted / Recent:                  same general shape as listing
//   - Mock fallback (when API empty/down): legacy `votes` / `comments` / `views`
//
// We project all of them onto the same denormalized shape so the JSX doesn't
// need to know which endpoint produced the data. Unknown enum values (e.g.
// status "pending", category "test2") fall back to known defaults rather
// than crashing on `statusConfig[idea.status].label`.

import type { AdminIdeaDTO, IdeaDTO } from "@/lib/services/admin-ideas-service";
import { categoryConfig, statusConfig, type IdeaCategory, type IdeaStatus } from "./ideas-shared-data";

const KNOWN_STATUSES = Object.keys(statusConfig) as IdeaStatus[];
const KNOWN_CATEGORIES = Object.keys(categoryConfig) as IdeaCategory[];

// Map ideas-box service statuses onto our local IdeaStatus union. The backend
// has shown `"pending"` for newly-created ideas — we treat that as "nouvelle".
function normalizeStatus(raw: string | undefined): IdeaStatus {
  if (!raw) return "nouvelle";
  if (KNOWN_STATUSES.includes(raw as IdeaStatus)) return raw as IdeaStatus;
  switch (raw) {
    case "pending":
    case "new":
      return "nouvelle";
    case "in_progress":
    case "doing":
      return "en_cours";
    case "planned":
    case "scheduled":
      return "planifiee";
    case "done":
    case "completed":
    case "implemented":
      return "realisee";
    case "rejected":
    case "declined":
      return "rejetee";
    default:
      return "nouvelle";
  }
}

// Pick the first known IdeaCategory slug from whatever the API returns.
// Unknown slugs (e.g. admin-created "test2") fall back to "ia" so the
// rendering code that does `categoryConfig[idea.category].label` doesn't
// crash. Future work: extend categoryConfig to be a live merge of the
// /admin/categories listing.
function normalizeCategory(raw: string | string[] | undefined): IdeaCategory {
  if (!raw) return "ia";
  const candidates = Array.isArray(raw) ? raw : [raw];
  for (const c of candidates) {
    if (KNOWN_CATEGORIES.includes(c as IdeaCategory)) return c as IdeaCategory;
  }
  return "ia";
}

// Parse `is_featured` permissively — the API may return boolean `true`/`false`
// OR the literal strings `"true"` / `"false"`.
function parseBool(v: unknown): boolean {
  if (typeof v === "boolean") return v;
  if (typeof v === "string") return v.toLowerCase() === "true";
  return false;
}

// Build readable initials from either:
//   - a full author display name ("Sofia Martin" → "SM")
//   - a UUID author_id (just show "??" since we don't have a directory lookup)
function deriveInitials(dto: AdminIdeaDTO): string {
  if (dto.author_initials) return dto.author_initials;
  if (dto.author) {
    return dto.author
      .split(" ")
      .map((p) => p[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
  }
  return "??";
}

// Adapter return type — the subset of AdminIdea that the views actually read.
// Kept loose (vs importing the full AdminIdea type) because the legacy mock
// type has fields the API doesn't populate (e.g. `mediaFiles`). Each field
// is filled with safe defaults so the JSX never has to defensively check.
export interface AdaptedIdea {
  id: string;
  title: string;
  summary: string;
  content?: string;
  status: IdeaStatus;
  /** Best-matched known category (falls back to "ia" when the API slug isn't in our config). */
  category: IdeaCategory;
  /**
   * Additional known IdeaCategory slugs beyond the primary one — already
   * filtered to keys present in `categoryConfig` so consumers can safely do
   * `categoryConfig[c]` without a guard.
   */
  categories?: IdeaCategory[];
  /** Raw category strings from the API, unfiltered. Display only. */
  rawCategories: string[];
  tags: string[];
  votes: number;
  comments: number;
  views: number;
  author: string;
  authorInitials: string;
  authorEmail?: string;
  createdAt: string;
  updatedAt?: string;
  flagged: boolean;
  featured: boolean;
  adminResponse?: string | null;
  /** Modern admin note (PUT /admin/ideas/{id}/note). Distinct from the legacy `adminResponse`. */
  adminNote?: string | null;
  assignedTo?: string | null;
  target?: "b2c" | "b2b" | "b2b2c" | "internal";
  countries?: string[];
  /** Primary media URL (backend path, e.g. `/api/v1/ideas/media/<file_id>`). Wrap in `toProxiedMediaUrl` for browser use. */
  mediaUrl?: string | null;
  mediaType?: "image" | "video" | "none" | string;
  // Backend-specific metadata kept for display only.
  ideaCode?: string;
  ideaNumber?: number;
}

// Accepts either DTO shape — they share enough fields that the adapter
// can treat them interchangeably. `getIdea` (single-idea endpoint) returns
// IdeaDTO; listing endpoints return AdminIdeaDTO. Both project to the same
// AdaptedIdea view-model. Internally we widen to AdminIdeaDTO since it has
// the legacy fields (`votes`, `author`, etc.) as optional — IdeaDTO simply
// omits them and our `??` chains handle the absence at runtime.
export function adaptIdea(input: AdminIdeaDTO | IdeaDTO): AdaptedIdea {
  const dto = input as AdminIdeaDTO;
  const status = normalizeStatus(dto.status);
  const category = normalizeCategory(dto.category);
  const rawCategoryList: string[] = Array.isArray(dto.category)
    ? dto.category
    : dto.category
      ? [dto.category]
      : dto.categories ?? [];

  const knownCategories = rawCategoryList.filter((c): c is IdeaCategory =>
    KNOWN_CATEGORIES.includes(c as IdeaCategory),
  );

  const author =
    dto.author ||
    (dto.author_id ? `Utilisateur ${dto.author_id.slice(0, 8)}` : "Anonyme");

  return {
    id: dto.id,
    title: dto.title,
    summary: dto.summary ?? dto.content ?? dto.full_content ?? "",
    content: dto.content ?? dto.full_content,
    status,
    category,
    categories: knownCategories.length > 0 ? knownCategories : undefined,
    rawCategories: rawCategoryList,
    tags: dto.tags ?? [],
    votes: dto.votes ?? dto.likes_count ?? 0,
    comments: dto.comments ?? dto.comments_count ?? 0,
    views: dto.views ?? dto.views_count ?? 0,
    author,
    authorInitials: deriveInitials(dto),
    authorEmail: dto.author_email,
    createdAt: dto.created_at ?? "",
    updatedAt: dto.updated_at,
    flagged: dto.flagged ?? false,
    featured: parseBool(dto.is_featured ?? dto.featured),
    adminResponse: dto.admin_response,
    adminNote: dto.admin_note,
    assignedTo: dto.assigned_to,
    target: dto.target,
    countries: dto.countries ?? dto.country,
    mediaUrl: dto.media_url,
    mediaType: dto.media_type,
    ideaCode: dto.idea_code,
    ideaNumber: dto.idea_number,
  };
}
