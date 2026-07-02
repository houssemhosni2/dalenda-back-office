// Adapter: TutorialDTO (backend schema from OpenAPI) ↔ the local Tutorial
// view-model used by every UI component.
//
// The frontend was authored before the backend existed and uses its own
// French enum values + a few fields the backend doesn't have. Mapping at
// this boundary keeps the JSX untouched and isolates schema drift here.

import type {
  TutorialDTO,
  TutorialCreateInput,
  TutorialUpdateInput,
  TutorialCategoryBackend,
  TutorialLevelBackend,
} from "@/lib/services/admin-tutorials-service";
import { toProxiedMediaUrl } from "@/lib/services/admin-tutorials-service";
import type { Tutorial, TutorialCategoryId } from "./tutorials-data";
import { slugify } from "./tutorials-store";

// ─── Enum mapping tables ────────────────────────────────────────────────────

// The frontend uses French/legacy category slugs; the backend has its own
// canonical set. These are 1:1 — keep both maps in sync.
const CATEGORY_FE_TO_BE: Record<TutorialCategoryId, TutorialCategoryBackend> = {
  dashboard: "dashboard",
  "chat-ia": "ai_chat",
  agents: "agents",
  automation: "automation",
  files: "file_manager",
  images: "images",
  email: "email",
  audio: "speech_to_text",
  notes: "notes",
  kanban: "kanban",
  agenda: "calendar",
  community: "community",
  ideas: "ideabox",
};

const CATEGORY_BE_TO_FE: Record<TutorialCategoryBackend, TutorialCategoryId> = {
  dashboard: "dashboard",
  ai_chat: "chat-ia",
  agents: "agents",
  automation: "automation",
  file_manager: "files",
  images: "images",
  email: "email",
  speech_to_text: "audio",
  notes: "notes",
  kanban: "kanban",
  calendar: "agenda",
  community: "community",
  ideabox: "ideas",
};

const LEVEL_FE_TO_BE: Record<Tutorial["level"], TutorialLevelBackend> = {
  debutant: "beginner",
  intermediaire: "intermediate",
  avance: "advanced",
};

const LEVEL_BE_TO_FE: Record<TutorialLevelBackend, Tutorial["level"]> = {
  beginner: "debutant",
  intermediate: "intermediaire",
  advanced: "avance",
};

// ─── Duration parse/format ──────────────────────────────────────────────────

/** "5 min" / "5min" / "5" → 5. Falls back to 5 if nothing parseable. */
export function parseDurationMinutes(raw: string): number {
  const m = raw.match(/(\d+)/);
  const n = m ? parseInt(m[1], 10) : NaN;
  return Number.isFinite(n) && n > 0 ? n : 5;
}

export function formatDurationMinutes(minutes: number): string {
  return `${minutes} min`;
}

// ─── isNew heuristic ────────────────────────────────────────────────────────

const NEW_WINDOW_MS = 14 * 24 * 60 * 60 * 1000;
function isRecentlyCreated(createdAt: string | undefined): boolean {
  if (!createdAt) return false;
  const t = Date.parse(createdAt);
  if (!Number.isFinite(t)) return false;
  return Date.now() - t < NEW_WINDOW_MS;
}

// ─── DTO → view-model ──────────────────────────────────────────────────────

/**
 * Map a backend tutorial to the local view-model.
 *
 * @param dto the API payload
 * @param source which endpoint returned it — drives the local `status` field
 *   ("archived" for `/tutorials/deleted`, otherwise "published"). The backend
 *   doesn't carry an explicit status column.
 */
export function adaptTutorial(
  dto: TutorialDTO,
  source: "published" | "deleted" = "published",
): Tutorial {
  return {
    id: dto.id,
    slug: slugify(dto.title) || dto.id,
    title: dto.title,
    description: dto.description,
    // The backend doesn't expose steps yet — leaving empty until it does.
    steps: [],
    category: CATEGORY_BE_TO_FE[dto.category] ?? "dashboard",
    type: dto.kind,
    duration: formatDurationMinutes(dto.durationMinutes),
    level: LEVEL_BE_TO_FE[dto.level] ?? "debutant",
    // No audiences column on the backend — left undefined. Filter chips
    // will still work for tutorials that happen to have it set client-side.
    audiences: undefined,
    status: source === "deleted" ? "archived" : "published",
    archivedAt: source === "deleted" ? dto.updated_at : undefined,
    isFeatured: dto.featured || undefined,
    isNew: isRecentlyCreated(dto.created_at) || undefined,
    videoUrl: dto.kind === "video" && dto.url ? toProxiedMediaUrl(dto.url) : undefined,
    articleBody: dto.kind === "article" && dto.content ? dto.content : undefined,
    coverImage: dto.thumbnail_url ? toProxiedMediaUrl(dto.thumbnail_url) : undefined,
    gradientFrom: dto.gradient_from ?? undefined,
    gradientTo: dto.gradient_to ?? undefined,
    position: typeof dto.position === "number" ? dto.position : undefined,
    tutorialNumber: typeof dto.tutorial_number === "number" ? dto.tutorial_number : undefined,
    completedByMe: dto.completed_by_me === true,
  };
}

// ─── View-model → DTO inputs ───────────────────────────────────────────────

export function tutorialToCreateInput(t: Tutorial): TutorialCreateInput {
  return {
    title: t.title,
    description: t.description,
    category: CATEGORY_FE_TO_BE[t.category] ?? "dashboard",
    level: LEVEL_FE_TO_BE[t.level] ?? "beginner",
    kind: t.type,
    durationMinutes: parseDurationMinutes(t.duration),
    featured: !!t.isFeatured,
    url: t.type === "video" ? t.videoUrl ?? null : null,
    content: t.type === "article" ? t.articleBody ?? null : null,
    thumbnail_url: t.coverImage ?? null,
    gradient_from: t.gradientFrom ?? null,
    gradient_to: t.gradientTo ?? null,
  };
}

export function tutorialToUpdateInput(t: Tutorial): TutorialUpdateInput {
  return {
    title: t.title,
    description: t.description,
    category: CATEGORY_FE_TO_BE[t.category] ?? "dashboard",
    level: LEVEL_FE_TO_BE[t.level] ?? "beginner",
    kind: t.type,
    durationMinutes: parseDurationMinutes(t.duration),
    featured: !!t.isFeatured,
    url: t.type === "video" ? t.videoUrl ?? null : null,
    content: t.type === "article" ? t.articleBody ?? null : null,
    thumbnail_url: t.coverImage ?? null,
    gradient_from: t.gradientFrom ?? null,
    gradient_to: t.gradientTo ?? null,
  };
}
