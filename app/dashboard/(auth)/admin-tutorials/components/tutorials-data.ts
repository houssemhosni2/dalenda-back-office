import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboardIcon,
  MessageSquareIcon,
  BotIcon,
  ZapIcon,
  FolderIcon,
  ImageIcon,
  MailIcon,
  MicIcon,
  StickyNoteIcon,
  KanbanIcon,
  CalendarIcon,
  Users2Icon,
  LightbulbIcon,
} from "lucide-react";

/**
 * One tutorial entry. `slug` is used as a stable key for completion tracking
 * in localStorage so we don't lose progress if a card's title is renamed.
 *
 * This catalog mirrors the CLIENT-facing learning center (Dalenda app side).
 * The admin manages it from this page; the client app just reads it.
 */
export type TutorialAudience = "b2b" | "b2c";

/** Lifecycle status on the admin side.
 *  - "published" : visible to clients in the app
 *  - "archived"  : hidden from clients but kept for republish or hard delete
 *  Defaults to "published" everywhere for backward compat with seed entries.
 */
export type TutorialStatus = "published" | "archived";

export interface Tutorial {
  /** Backend UUID (the `id` field on TutorialDTO). Primary key for every
   *  write/delete API call and the React key in the grid. Undefined only
   *  during the brief in-memory create flow before POST /tutorials returns. */
  id?: string;
  /** Cosmetic, derived from title — kept for display in the form modal
   *  header. Not used as a key anywhere. */
  slug: string;
  title: string;
  description: string;
  /** Short, scannable bullets that surface in the detail drawer. */
  steps: string[];
  category: TutorialCategoryId;
  type: "video" | "article";
  duration: string;
  /** beginner / intermediate / advanced — drives the chip color. */
  level: "debutant" | "intermediaire" | "avance";
  /** Target audiences — at least one of "b2b" / "b2c". A tutorial can target
   *  either segment alone or both. Empty/undefined means "not set yet". */
  audiences?: TutorialAudience[];
  /** Publication state. Undefined is treated as "published". */
  status?: TutorialStatus;
  /** ISO timestamp set when the tutorial was archived; cleared on republish. */
  archivedAt?: string;
  /** Featured at the top of the page in a hero card. Only one should be true. */
  isFeatured?: boolean;
  /** Light "NOUVEAU" badge for things shipped in the last week or two. */
  isNew?: boolean;

  // ─── Type-specific media ────────────────────────────────────────────────────
  /** Video tutorials only — YouTube, Vimeo or direct MP4/WebM URL. */
  videoUrl?: string;
  /** Article tutorials only — full body rendered in the detail drawer.
   *  Plain text with line-breaks preserved (no markdown rendering yet). */
  articleBody?: string;
  /** Optional cover image URL displayed at the top of video/article. */
  coverImage?: string;

  // ─── Optional cover gradient (backend `gradient_from`/`gradient_to`) ────────
  /** Hex/tailwind start color for the cover gradient when no image is set. */
  gradientFrom?: string | null;
  /** Hex/tailwind end color for the cover gradient when no image is set. */
  gradientTo?: string | null;

  // ─── Ordering / numbering (backend `position`, `tutorial_number`) ──────────
  /** Position in the guided tour (0-indexed). Drives drag-drop reorder. */
  position?: number;
  /** Auto-assigned display number from the backend (e.g. "#42"). */
  tutorialNumber?: number;

  // ─── Per-user completion (admin can see own progress) ──────────────────────
  /** True when the currently-authenticated user has marked this tutorial done. */
  completedByMe?: boolean;
}

export interface TutorialCategory {
  id: TutorialCategoryId;
  label: string;
  icon: LucideIcon;
  /** Tailwind tone for the category chip + gradient strip. */
  tone: "blue" | "violet" | "rose" | "amber" | "emerald" | "cyan" | "purple" | "pink" | "slate" | "yellow";
}

export type TutorialCategoryId =
  | "dashboard"
  | "chat-ia"
  | "agents"
  | "automation"
  | "files"
  | "images"
  | "email"
  | "audio"
  | "notes"
  | "kanban"
  | "agenda"
  | "community"
  | "ideas";

export const TUTORIAL_CATEGORIES: TutorialCategory[] = [
  { id: "dashboard", label: "Tableau de bord", icon: LayoutDashboardIcon, tone: "blue" },
  { id: "chat-ia", label: "Chat IA", icon: MessageSquareIcon, tone: "emerald" },
  { id: "agents", label: "Agents", icon: BotIcon, tone: "amber" },
  { id: "automation", label: "Automatisation", icon: ZapIcon, tone: "violet" },
  { id: "files", label: "Gestionnaire de fichiers", icon: FolderIcon, tone: "rose" },
  { id: "images", label: "Images", icon: ImageIcon, tone: "pink" },
  { id: "email", label: "Email", icon: MailIcon, tone: "cyan" },
  { id: "audio", label: "Transcription audio", icon: MicIcon, tone: "purple" },
  { id: "notes", label: "Notes", icon: StickyNoteIcon, tone: "yellow" },
  { id: "kanban", label: "Kanban", icon: KanbanIcon, tone: "emerald" },
  { id: "agenda", label: "Agenda", icon: CalendarIcon, tone: "blue" },
  { id: "community", label: "Communauté", icon: Users2Icon, tone: "rose" },
  { id: "ideas", label: "Boîte à idées", icon: LightbulbIcon, tone: "amber" },
];

