// Shared data and types for admin ideas
import type { LucideIcon } from "lucide-react";

export type IdeaStatus = "nouvelle" | "en_cours" | "planifiee" | "realisee" | "rejetee";
export type IdeaCategory = "ia" | "automatisation" | "ux" | "integration" | "analytics" | "securite";

// Matches the backend enum at POST /ideas (`target` field). The UI mostly
// surfaces b2c / b2b / b2b2c; "internal" is admin-only and rarely chosen via
// the form, but we keep it in the union so we don't crash if the backend
// returns it on read endpoints.
export type IdeaTarget = "b2c" | "b2b" | "b2b2c" | "internal";

export interface AdminIdea {
  id: string;
  title: string;
  summary: string;
  author: string;
  authorEmail: string;
  authorInitials: string;
  category: IdeaCategory;
  tags: string[];
  status: IdeaStatus;
  votes: number;
  comments: number;
  views: number;
  createdAt: string;
  updatedAt: string;
  adminResponse: string | null;
  assignedTo: string | null;
  featured: boolean;
  flagged: boolean;
  target?: IdeaTarget;
  publishDate?: string;
  createdByAdmin?: boolean;
  countries?: string[];
  content?: string;
  categories?: IdeaCategory[];
  mediaFiles?: { name: string; type: "image" | "video" }[];
}

export const targetConfig: Record<IdeaTarget, { label: string; color: string; bg: string }> = {
  b2b: { label: "B2B", color: "text-indigo-600", bg: "bg-indigo-500/10" },
  b2c: { label: "B2C", color: "text-pink-600", bg: "bg-pink-500/10" },
  b2b2c: { label: "B2B & B2C", color: "text-violet-600", bg: "bg-violet-500/10" },
  internal: { label: "Interne", color: "text-slate-600", bg: "bg-slate-500/10" },
};

export const statusConfig: Record<IdeaStatus, { label: string; color: string; bg: string; dot: string; next: IdeaStatus | null }> = {
  nouvelle: { label: "Nouvelle", color: "text-blue-600", bg: "bg-blue-50 dark:bg-blue-900/30", dot: "bg-blue-500", next: "en_cours" },
  en_cours: { label: "En cours", color: "text-amber-600", bg: "bg-amber-50 dark:bg-amber-900/30", dot: "bg-amber-500", next: "planifiee" },
  planifiee: { label: "Planifiée", color: "text-purple-600", bg: "bg-purple-50 dark:bg-purple-900/30", dot: "bg-purple-500", next: "realisee" },
  realisee: { label: "Réalisée", color: "text-emerald-600", bg: "bg-emerald-50 dark:bg-emerald-900/30", dot: "bg-emerald-500", next: null },
  rejetee: { label: "Rejetée", color: "text-red-600", bg: "bg-red-50 dark:bg-red-900/30", dot: "bg-red-500", next: null }
};

export const statusFlow: IdeaStatus[] = ["nouvelle", "en_cours", "planifiee", "realisee"];

export const categoryConfig: Record<IdeaCategory, { label: string; color: string; bg: string }> = {
  ia: { label: "Intelligence Artificielle", color: "text-violet-600", bg: "bg-violet-500/10" },
  automatisation: { label: "Automatisation", color: "text-amber-600", bg: "bg-amber-500/10" },
  ux: { label: "Expérience utilisateur", color: "text-rose-600", bg: "bg-rose-500/10" },
  integration: { label: "Intégrations", color: "text-blue-600", bg: "bg-blue-500/10" },
  analytics: { label: "Analytics", color: "text-emerald-600", bg: "bg-emerald-500/10" },
  securite: { label: "Sécurité", color: "text-teal-600", bg: "bg-teal-500/10" }
};
