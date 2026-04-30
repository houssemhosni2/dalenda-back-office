"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import {
  GraduationCapIcon,
  SearchIcon,
  PlayCircleIcon,
  FileTextIcon,
  CheckCircle2Icon,
  CircleIcon,
  ClockIcon,
  SparklesIcon,
  XIcon,
  ArrowRightIcon,
  TrophyIcon,
  ListChecksIcon,
  RocketIcon,
  TargetIcon,
  StarIcon,
  ExternalLinkIcon,
  BookOpenIcon,
  PlusIcon,
  PencilIcon,
  TrashIcon,
  ShieldCheckIcon,
  RotateCcwIcon,
  DownloadIcon,
  UploadIcon,
  AlertTriangleIcon,
  Settings2Icon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  TUTORIAL_CATEGORIES,
  type Tutorial,
  type TutorialCategoryId,
} from "./tutorials-data";
import { useTutorialsStore } from "./tutorials-store";
import { TutorialFormModal } from "./tutorial-form-modal";

// ─── localStorage key for completion tracking ──────────────────────────────────
const STORAGE_KEY = "jaido.admin.tutorials.completed.v1";

function loadCompleted(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as string[];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

function saveCompleted(slugs: Set<string>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(slugs)));
  } catch {
    // ignore quota errors
  }
}

// ─── Tone palette (kept inline so Tailwind picks up every class) ──────────────
type Tone = "blue" | "violet" | "rose" | "amber" | "emerald" | "cyan" | "purple" | "pink" | "slate" | "yellow";

const TONE_BG: Record<Tone, string> = {
  blue: "bg-blue-500/10",
  violet: "bg-violet-500/10",
  rose: "bg-rose-500/10",
  amber: "bg-amber-500/10",
  emerald: "bg-emerald-500/10",
  cyan: "bg-cyan-500/10",
  purple: "bg-purple-500/10",
  pink: "bg-pink-500/10",
  slate: "bg-slate-500/10",
  yellow: "bg-yellow-500/10",
};

const TONE_TEXT: Record<Tone, string> = {
  blue: "text-blue-500",
  violet: "text-violet-500",
  rose: "text-rose-500",
  amber: "text-amber-500",
  emerald: "text-emerald-500",
  cyan: "text-cyan-500",
  purple: "text-purple-500",
  pink: "text-pink-500",
  slate: "text-slate-500",
  yellow: "text-yellow-500",
};

const TONE_GRADIENT: Record<Tone, string> = {
  blue: "from-blue-500 to-cyan-500",
  violet: "from-violet-500 to-purple-600",
  rose: "from-rose-500 to-pink-500",
  amber: "from-amber-500 to-orange-500",
  emerald: "from-emerald-500 to-teal-500",
  cyan: "from-cyan-500 to-blue-500",
  purple: "from-purple-500 to-fuchsia-500",
  pink: "from-pink-500 to-rose-500",
  slate: "from-slate-500 to-slate-600",
  yellow: "from-yellow-500 to-amber-500",
};

// Soft pastel border per tone — used for the inactive category pill outline.
const TONE_BORDER_SOFT: Record<Tone, string> = {
  blue: "border-blue-200 dark:border-blue-500/30",
  violet: "border-violet-200 dark:border-violet-500/30",
  rose: "border-rose-200 dark:border-rose-500/30",
  amber: "border-amber-200 dark:border-amber-500/30",
  emerald: "border-emerald-200 dark:border-emerald-500/30",
  cyan: "border-cyan-200 dark:border-cyan-500/30",
  purple: "border-purple-200 dark:border-purple-500/30",
  pink: "border-pink-200 dark:border-pink-500/30",
  slate: "border-slate-200 dark:border-slate-500/30",
  yellow: "border-yellow-200 dark:border-yellow-500/30",
};

const LEVEL_LABEL: Record<Tutorial["level"], string> = {
  debutant: "Débutant",
  intermediaire: "Intermédiaire",
  avance: "Avancé",
};

const LEVEL_DOTS: Record<Tutorial["level"], number> = {
  debutant: 1,
  intermediaire: 2,
  avance: 3,
};

function getCategoryTone(id: TutorialCategoryId): Tone {
  return TUTORIAL_CATEGORIES.find(c => c.id === id)?.tone ?? "slate";
}

function getCategoryLabel(id: TutorialCategoryId): string {
  return TUTORIAL_CATEGORIES.find(c => c.id === id)?.label ?? id;
}

// ─── Hero (gradient banner with progress) ─────────────────────────────────────

function HeroBanner({
  completed,
  total,
  onStartTour,
  onExplore,
}: {
  completed: number;
  total: number;
  onStartTour: () => void;
  onExplore: () => void;
}) {
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="relative overflow-hidden rounded-2xl p-6 sm:p-8"
      style={{
        background:
          "linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #a855f7 100%)",
      }}
    >
      {/* Decorative blobs */}
      <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute -bottom-20 -left-12 h-56 w-56 rounded-full bg-white/10 blur-3xl" aria-hidden />

      <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-3 max-w-2xl">
          <Badge className="gap-1.5 border-white/30 bg-white/15 text-white hover:bg-white/20">
            <SparklesIcon className="h-3 w-3" />
            Centre d'apprentissage Admin
          </Badge>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Maîtrisez votre <span className="bg-white/30 px-2 rounded">back-office Jaido</span> à votre rythme
          </h1>
          <p className="text-sm text-white/80">
            Vidéos courtes et guides pratiques pour exploiter chaque module — de la modération à la facturation, en passant par l'IA et l'audit.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              onClick={onStartTour}
              className="gap-2 bg-white text-violet-600 hover:bg-white/90"
            >
              <PlayCircleIcon className="h-4 w-4" />
              Commencer le tour
            </Button>
            <Button
              onClick={onExplore}
              variant="outline"
              className="gap-2 border-white/40 bg-white/10 text-white hover:bg-white/20"
            >
              <BookOpenIcon className="h-4 w-4" />
              Explorer
            </Button>
          </div>
        </div>

        {/* Progress badge */}
        <motion.div
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
          className="relative shrink-0"
        >
          <div className="flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-full bg-white/15 backdrop-blur-sm border border-white/20">
            <div className="text-center">
              <p className="text-3xl sm:text-4xl font-bold tracking-tight text-white">{percentage}%</p>
              <p className="text-[10px] text-white/70 uppercase tracking-wider">
                {completed}/{total} terminés
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}

// ─── Stats strip ──────────────────────────────────────────────────────────────

function StatsStrip({
  total,
  completed,
  totalMinutes,
  byLevel,
}: {
  total: number;
  completed: number;
  totalMinutes: number;
  byLevel: Record<Tutorial["level"], number>;
}) {
  const stats = [
    { label: "Tutoriels", value: total, icon: ListChecksIcon, tone: "blue" as Tone },
    { label: "Terminés", value: completed, icon: TrophyIcon, tone: "emerald" as Tone },
    { label: "Durée totale", value: `${totalMinutes} min`, icon: ClockIcon, tone: "violet" as Tone },
    { label: "Niveaux", value: `${byLevel.debutant} · ${byLevel.intermediaire} · ${byLevel.avance}`, icon: TargetIcon, tone: "amber" as Tone },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stats.map((s, i) => (
        <motion.div
          key={s.label}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 + i * 0.05 }}
        >
          <Card className="border-border/60">
            <CardContent className="flex items-center gap-3 p-4">
              <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl", TONE_BG[s.tone])}>
                <s.icon className={cn("h-5 w-5", TONE_TEXT[s.tone])} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{s.label}</p>
                <p className="text-lg font-bold tracking-tight">{s.value}</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}

// ─── Category pills ───────────────────────────────────────────────────────────

function CategoryPills({
  selected,
  onChange,
}: {
  selected: TutorialCategoryId | "all";
  onChange: (id: TutorialCategoryId | "all") => void;
}) {
  const all: { id: TutorialCategoryId | "all"; label: string; tone: Tone; icon?: React.ElementType }[] = [
    { id: "all", label: "Toutes", tone: "slate" },
    ...TUTORIAL_CATEGORIES.map(c => ({ id: c.id, label: c.label, tone: c.tone, icon: c.icon })),
  ];

  return (
    <div className="flex flex-wrap gap-2">
      {all.map(c => {
        const Icon = c.id === "all" ? SparklesIcon : c.icon;
        const isActive = selected === c.id;
        return (
          <button
            key={c.id}
            onClick={() => onChange(c.id)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all",
              isActive
                ? "border-transparent bg-gradient-to-r from-slate-700 to-slate-900 text-white shadow-sm"
                : cn(
                    "bg-background hover:bg-muted/30 hover:shadow-sm",
                    TONE_BORDER_SOFT[c.tone],
                    TONE_TEXT[c.tone],
                  ),
            )}
          >
            {Icon && <Icon className="h-3.5 w-3.5" />}
            <span>{c.label}</span>
          </button>
        );
      })}
    </div>
  );
}

// ─── Featured tutorial (hero card) ────────────────────────────────────────────

function FeaturedCard({
  tutorial,
  isCompleted,
  onOpen,
  editMode,
  onEdit,
  onDelete,
}: {
  tutorial: Tutorial;
  isCompleted: boolean;
  onOpen: (t: Tutorial) => void;
  editMode: boolean;
  onEdit: (t: Tutorial) => void;
  onDelete: (t: Tutorial) => void;
}) {
  const tone = getCategoryTone(tutorial.category);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1, duration: 0.4 }}
    >
      <Card className="group relative overflow-hidden border-border/60 transition-all hover:shadow-xl">
        <div className={cn("absolute inset-x-0 top-0 h-1 bg-gradient-to-r", TONE_GRADIENT[tone])} />

        {/* Admin floating actions (top-right) */}
        {editMode && (
          <div className="absolute right-3 top-3 z-10 flex gap-1.5">
            <button
              onClick={(e) => { e.stopPropagation(); onEdit(tutorial); }}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-background/95 backdrop-blur-sm border shadow-sm hover:bg-violet-500/10 hover:text-violet-600 transition-colors"
              title="Modifier"
              aria-label="Modifier le tutoriel"
            >
              <PencilIcon className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); onDelete(tutorial); }}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-background/95 backdrop-blur-sm border shadow-sm hover:bg-rose-500/10 hover:text-rose-600 transition-colors"
              title="Supprimer"
              aria-label="Supprimer le tutoriel"
            >
              <TrashIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <CardContent className="relative p-0">
          <div className="grid items-stretch gap-0 md:grid-cols-[1fr_320px]">
            {/* Left: text */}
            <div className="p-6 sm:p-8">
              <div className="flex items-center gap-2">
                <Badge className="gap-1 bg-amber-500/10 text-amber-600 border-amber-500/20 hover:bg-amber-500/20">
                  <StarIcon className="h-3 w-3 fill-current" />
                  À LA UNE
                </Badge>
                <Badge variant="outline" className={cn("gap-1 border-border/60", TONE_BG[tone], TONE_TEXT[tone])}>
                  {getCategoryLabel(tutorial.category)}
                </Badge>
                <span className="text-[11px] text-muted-foreground inline-flex items-center gap-1">
                  <ClockIcon className="h-3 w-3" />
                  {tutorial.duration}
                </span>
                <LevelBadge level={tutorial.level} />
              </div>

              <h2 className="mt-4 text-xl sm:text-2xl font-bold tracking-tight">{tutorial.title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{tutorial.description}</p>

              <div className="mt-5 flex items-center gap-2">
                <Button
                  onClick={() => onOpen(tutorial)}
                  className={cn("gap-2 bg-gradient-to-r text-white", TONE_GRADIENT[tone])}
                >
                  {tutorial.type === "video" ? <PlayCircleIcon className="h-4 w-4" /> : <BookOpenIcon className="h-4 w-4" />}
                  {tutorial.type === "video" ? "Regarder" : "Lire"}
                </Button>
                {isCompleted && (
                  <Badge className="gap-1 bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                    <CheckCircle2Icon className="h-3 w-3" />
                    Terminé
                  </Badge>
                )}
              </div>
            </div>

            {/* Right: visual */}
            <div className={cn("relative hidden md:flex items-center justify-center bg-gradient-to-br p-6", TONE_GRADIENT[tone])}>
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_30%,rgba(255,255,255,0.25),transparent_55%)]" />
              <PlayCircleIcon className="relative h-20 w-20 text-white drop-shadow-lg" />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ─── Level badge (dots) ───────────────────────────────────────────────────────

function LevelBadge({ level }: { level: Tutorial["level"] }) {
  const dots = LEVEL_DOTS[level];
  return (
    <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
      <span className="inline-flex gap-0.5">
        {[1, 2, 3].map(i => (
          <span
            key={i}
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              i <= dots ? "bg-foreground/70" : "bg-muted-foreground/25",
            )}
          />
        ))}
      </span>
      <span>{LEVEL_LABEL[level]}</span>
    </span>
  );
}

// ─── Tutorial card ────────────────────────────────────────────────────────────

function TutorialCard({
  tutorial,
  isCompleted,
  onOpen,
  onToggleComplete,
  index,
  editMode,
  onEdit,
  onDelete,
}: {
  tutorial: Tutorial;
  isCompleted: boolean;
  onOpen: (t: Tutorial) => void;
  onToggleComplete: (slug: string) => void;
  index: number;
  editMode: boolean;
  onEdit: (t: Tutorial) => void;
  onDelete: (t: Tutorial) => void;
}) {
  const tone = getCategoryTone(tutorial.category);
  const TypeIcon = tutorial.type === "video" ? PlayCircleIcon : FileTextIcon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.04 * (index % 6), duration: 0.3 }}
    >
      <Card
        className={cn(
          "group relative h-full overflow-hidden border-border/60 transition-all hover:shadow-md hover:-translate-y-0.5",
          isCompleted && "ring-1 ring-emerald-500/30",
        )}
      >
        {/* Admin floating actions (always-visible on hover when in edit mode) */}
        {editMode && (
          <div className="absolute right-3 top-3 z-20 flex gap-1.5 opacity-0 transition-opacity group-hover:opacity-100">
            <button
              onClick={(e) => { e.stopPropagation(); onEdit(tutorial); }}
              className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-background/95 backdrop-blur-sm border shadow-sm hover:bg-violet-500/20 hover:text-violet-600 transition-colors"
              title="Modifier"
              aria-label="Modifier le tutoriel"
            >
              <PencilIcon className="h-3 w-3" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); onDelete(tutorial); }}
              className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-background/95 backdrop-blur-sm border shadow-sm hover:bg-rose-500/20 hover:text-rose-600 transition-colors"
              title="Supprimer"
              aria-label="Supprimer le tutoriel"
            >
              <TrashIcon className="h-3 w-3" />
            </button>
          </div>
        )}

        {/* Top visual */}
        <div className={cn("relative flex h-28 items-center justify-center bg-gradient-to-br", TONE_GRADIENT[tone])}>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_40%,rgba(255,255,255,0.25),transparent_55%)]" />
          <TypeIcon className="relative h-12 w-12 text-white drop-shadow-md" />

          {/* Top-left type chip */}
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold uppercase text-foreground shadow-sm">
            <TypeIcon className="h-2.5 w-2.5" />
            {tutorial.type === "video" ? "Vidéo" : "Article"}
          </span>

          {/* Top-right duration chip (hidden in edit mode to leave room for actions) */}
          {!editMode && (
            <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/30 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
              <ClockIcon className="h-2.5 w-2.5" />
              {tutorial.duration}
            </span>
          )}

          {/* New badge */}
          {tutorial.isNew && (
            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-600 shadow-sm">
              <SparklesIcon className="h-2.5 w-2.5" />
              Nouveau
            </span>
          )}
        </div>

        <CardContent className="space-y-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <Badge variant="outline" className={cn("gap-1 border-border/60 text-[10px]", TONE_BG[tone], TONE_TEXT[tone])}>
              {getCategoryLabel(tutorial.category)}
            </Badge>
            <LevelBadge level={tutorial.level} />
          </div>

          <div>
            <h3 className="font-semibold tracking-tight line-clamp-1">{tutorial.title}</h3>
            <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{tutorial.description}</p>
          </div>

          <div className="flex items-center justify-between gap-2 border-t pt-3">
            <button
              onClick={() => onOpen(tutorial)}
              className="inline-flex items-center gap-1 text-xs font-medium text-foreground/80 hover:text-foreground"
            >
              {tutorial.type === "video" ? "Regarder" : "Lire"}
              <ArrowRightIcon className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
            </button>

            <button
              onClick={() => onToggleComplete(tutorial.slug)}
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-medium transition-colors",
                isCompleted
                  ? "bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20"
                  : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {isCompleted ? (
                <>
                  <CheckCircle2Icon className="h-3 w-3" />
                  Terminé
                </>
              ) : (
                <>
                  <CircleIcon className="h-3 w-3" />
                  Marquer terminé
                </>
              )}
            </button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ─── Detail drawer (right-side) ───────────────────────────────────────────────

function TutorialDetailDrawer({
  tutorial,
  isCompleted,
  onClose,
  onToggleComplete,
}: {
  tutorial: Tutorial | null;
  isCompleted: boolean;
  onClose: () => void;
  onToggleComplete: (slug: string) => void;
}) {
  const router = useRouter();
  if (!tutorial) return null;

  const tone = getCategoryTone(tutorial.category);
  const TypeIcon = tutorial.type === "video" ? PlayCircleIcon : FileTextIcon;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.aside
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 280 }}
        onClick={e => e.stopPropagation()}
        className="absolute right-0 top-0 flex h-full w-full max-w-xl flex-col overflow-hidden bg-background shadow-2xl"
      >
        {/* Hero visual */}
        <div className={cn("relative flex h-44 shrink-0 items-center justify-center bg-gradient-to-br", TONE_GRADIENT[tone])}>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,0.25),transparent_55%)]" />
          <TypeIcon className="relative h-16 w-16 text-white drop-shadow-xl" />
          <button
            onClick={onClose}
            className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/30 text-white backdrop-blur-sm transition-colors hover:bg-black/50"
            aria-label="Fermer"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Meta */}
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className={cn("gap-1 border-border/60", TONE_BG[tone], TONE_TEXT[tone])}>
              {getCategoryLabel(tutorial.category)}
            </Badge>
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <ClockIcon className="h-3 w-3" />
              {tutorial.duration}
            </span>
            <LevelBadge level={tutorial.level} />
            {isCompleted && (
              <Badge className="gap-1 bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                <CheckCircle2Icon className="h-3 w-3" />
                Terminé
              </Badge>
            )}
          </div>

          <div>
            <h2 className="text-2xl font-bold tracking-tight">{tutorial.title}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{tutorial.description}</p>
          </div>

          {/* Steps */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Ce que tu vas apprendre
            </h3>
            <ol className="space-y-2">
              {tutorial.steps.map((step, i) => (
                <li
                  key={i}
                  className="group flex items-start gap-3 rounded-lg border border-border/60 bg-muted/20 p-3 transition-colors hover:bg-muted/40"
                >
                  <span className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white shadow-sm bg-gradient-to-br",
                    TONE_GRADIENT[tone],
                  )}>
                    {i + 1}
                  </span>
                  <p className="text-sm leading-relaxed">{step}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Footer actions */}
        <div className="border-t bg-background/95 backdrop-blur-sm p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              onClick={() => onToggleComplete(tutorial.slug)}
              variant={isCompleted ? "outline" : "default"}
              className={cn(
                "gap-2",
                isCompleted ? "" : "bg-gradient-to-r text-white",
                isCompleted ? "" : TONE_GRADIENT[tone],
              )}
            >
              {isCompleted ? (
                <>
                  <CircleIcon className="h-4 w-4" />
                  Marquer non terminé
                </>
              ) : (
                <>
                  <CheckCircle2Icon className="h-4 w-4" />
                  Marquer comme terminé
                </>
              )}
            </Button>

            {tutorial.deepLink && (
              <Button
                variant="outline"
                onClick={() => {
                  router.push(tutorial.deepLink!);
                  onClose();
                }}
                className="gap-2"
              >
                <ExternalLinkIcon className="h-4 w-4" />
                Ouvrir le module
              </Button>
            )}
          </div>
        </div>
      </motion.aside>
    </motion.div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export function AdminTutorialsPage() {
  const {
    tutorials,
    addTutorial,
    updateTutorial,
    deleteTutorial,
    resetToDefaults,
    exportCatalog,
    importCatalog,
  } = useTutorialsStore();

  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<TutorialCategoryId | "all">("all");
  const [activeLevel, setActiveLevel] = useState<Tutorial["level"] | "all">("all");
  const [activeType, setActiveType] = useState<Tutorial["type"] | "all">("all");
  const [openTutorial, setOpenTutorial] = useState<Tutorial | null>(null);
  const [hideCompleted, setHideCompleted] = useState(false);

  // Admin-mode state
  const [editMode, setEditMode] = useState(false);
  const [formModal, setFormModal] = useState<{ open: boolean; tutorial?: Tutorial }>({ open: false });
  const [deleteModal, setDeleteModal] = useState<Tutorial | null>(null);
  const [resetModal, setResetModal] = useState(false);
  const [adminMenuOpen, setAdminMenuOpen] = useState(false);

  // Hydrate completion state from localStorage on mount.
  useEffect(() => {
    setCompleted(loadCompleted());
  }, []);

  const featured = useMemo(() => tutorials.find(t => t.isFeatured), [tutorials]);

  const totalMinutes = useMemo(() => {
    return tutorials.reduce((acc, t) => {
      const m = parseInt(t.duration, 10);
      return acc + (Number.isNaN(m) ? 0 : m);
    }, 0);
  }, [tutorials]);

  const byLevel = useMemo(() => {
    const out = { debutant: 0, intermediaire: 0, avance: 0 } as Record<Tutorial["level"], number>;
    for (const t of tutorials) out[t.level]++;
    return out;
  }, [tutorials]);

  // Filtered list (excluding the featured card which is shown at the top).
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tutorials.filter(t => !t.isFeatured).filter(t => {
      if (activeCategory !== "all" && t.category !== activeCategory) return false;
      if (activeLevel !== "all" && t.level !== activeLevel) return false;
      if (activeType !== "all" && t.type !== activeType) return false;
      if (hideCompleted && completed.has(t.slug)) return false;
      if (q) {
        const haystack =
          `${t.title} ${t.description} ${t.steps.join(" ")} ${getCategoryLabel(t.category)}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [tutorials, search, activeCategory, activeLevel, activeType, hideCompleted, completed]);

  const toggleComplete = (slug: string) => {
    setCompleted(prev => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      saveCompleted(next);
      return next;
    });
  };

  const completedCount = completed.size;

  // Smart "Continue learning" — first non-completed, sorted to put debutant first.
  const nextRecommended = useMemo(() => {
    const order: Tutorial["level"][] = ["debutant", "intermediaire", "avance"];
    return tutorials.filter(t => !t.isFeatured && !completed.has(t.slug))
      .sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level))[0];
  }, [tutorials, completed]);

  // ─── Admin handlers ─────────────────────────────────────────────────────────
  const handleSaveTutorial = (next: Tutorial) => {
    const isEdit = !!formModal.tutorial;
    if (isEdit) {
      updateTutorial(next.slug, next);
      toast.success("Tutoriel mis à jour", { description: next.title });
    } else {
      addTutorial(next);
      toast.success("Tutoriel créé", { description: next.title });
    }
    setFormModal({ open: false });
  };

  const handleDeleteFromForm = (slug: string) => {
    const t = tutorials.find(x => x.slug === slug);
    if (!t) return;
    setFormModal({ open: false });
    setDeleteModal(t);
  };

  const handleConfirmDelete = () => {
    if (!deleteModal) return;
    deleteTutorial(deleteModal.slug);
    toast.success("Tutoriel supprimé", { description: deleteModal.title });
    setDeleteModal(null);
  };

  const handleResetCatalog = () => {
    resetToDefaults();
    toast.success("Catalogue réinitialisé", {
      description: "Le catalogue par défaut a été restauré.",
    });
    setResetModal(false);
  };

  const handleExport = () => {
    const json = exportCatalog();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `jaido-tutorials-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast.success("Catalogue exporté");
    setAdminMenuOpen(false);
  };

  const handleImportClick = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json,.json";
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const text = await file.text();
      const ok = importCatalog(text);
      if (ok) toast.success("Catalogue importé");
      else toast.error("Fichier invalide", { description: "JSON malformé ou shape incorrect" });
    };
    input.click();
    setAdminMenuOpen(false);
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-md">
            <GraduationCapIcon className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Tutoriels Admin</h1>
            <p className="text-sm text-muted-foreground">
              Centre d'apprentissage du back-office Jaido — toutes les fonctionnalités, expliquées simplement.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="gap-1.5 border-violet-500/30 bg-violet-500/5 text-violet-600">
            <SparklesIcon className="h-3 w-3" />
            {tutorials.length} tutoriels
          </Badge>

          {/* Edit-mode toggle */}
          <button
            onClick={() => setEditMode(v => !v)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all",
              editMode
                ? "border-violet-500/40 bg-violet-500/10 text-violet-600 shadow-sm"
                : "bg-background hover:bg-muted/40",
            )}
            aria-pressed={editMode}
          >
            <ShieldCheckIcon className="h-3.5 w-3.5" />
            Mode édition {editMode && <span className="ml-0.5 inline-block h-1.5 w-1.5 rounded-full bg-violet-500 animate-pulse" />}
          </button>

          {editMode && (
            <>
              <Button
                onClick={() => setFormModal({ open: true })}
                size="sm"
                className="gap-1.5 bg-gradient-to-r from-violet-500 to-purple-600 text-white hover:opacity-90"
              >
                <PlusIcon className="h-3.5 w-3.5" />
                Nouveau tutoriel
              </Button>

              <Popover open={adminMenuOpen} onOpenChange={setAdminMenuOpen}>
                <PopoverTrigger asChild>
                  <button
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border bg-background hover:bg-muted/40 transition-colors"
                    aria-label="Plus d'actions admin"
                  >
                    <Settings2Icon className="h-3.5 w-3.5" />
                  </button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-56 p-1.5">
                  <button
                    onClick={handleExport}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium hover:bg-muted text-left transition-colors"
                  >
                    <DownloadIcon className="h-3.5 w-3.5 text-muted-foreground" />
                    Exporter le catalogue (JSON)
                  </button>
                  <button
                    onClick={handleImportClick}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium hover:bg-muted text-left transition-colors"
                  >
                    <UploadIcon className="h-3.5 w-3.5 text-muted-foreground" />
                    Importer un catalogue
                  </button>
                  <div className="my-1 h-px bg-border/60" />
                  <button
                    onClick={() => { setAdminMenuOpen(false); setResetModal(true); }}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium hover:bg-amber-500/10 hover:text-amber-600 text-left transition-colors"
                  >
                    <RotateCcwIcon className="h-3.5 w-3.5" />
                    Réinitialiser au catalogue par défaut
                  </button>
                </PopoverContent>
              </Popover>
            </>
          )}
        </div>
      </div>

      {/* Edit-mode banner */}
      {editMode && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-lg border border-violet-500/30 bg-violet-500/5 px-3 py-2 flex items-center gap-2"
        >
          <ShieldCheckIcon className="h-4 w-4 text-violet-500 shrink-0" />
          <p className="text-xs text-violet-700 dark:text-violet-300">
            <strong>Mode édition activé.</strong> Survole une carte pour la modifier ou la supprimer. Les changements sont sauvegardés localement.
          </p>
        </motion.div>
      )}

      {/* Hero */}
      <HeroBanner
        completed={completedCount}
        total={tutorials.length}
        onStartTour={() => featured && setOpenTutorial(featured)}
        onExplore={() => {
          const el = document.getElementById("tutorials-grid");
          el?.scrollIntoView({ behavior: "smooth", block: "start" });
        }}
      />

      {/* Stats strip */}
      <StatsStrip total={tutorials.length} completed={completedCount} totalMinutes={totalMinutes} byLevel={byLevel} />

      {/* Continue learning */}
      {nextRecommended && completedCount > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card className="border-border/60 bg-gradient-to-r from-violet-500/5 via-background to-purple-500/5">
            <CardContent className="flex flex-wrap items-center gap-3 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-md shrink-0">
                <RocketIcon className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Continuer ton apprentissage</p>
                <p className="text-sm font-semibold truncate">{nextRecommended.title}</p>
              </div>
              <Button onClick={() => setOpenTutorial(nextRecommended)} size="sm" className="gap-2">
                <PlayCircleIcon className="h-3.5 w-3.5" />
                Reprendre
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Featured */}
      {featured && (
        <FeaturedCard
          tutorial={featured}
          isCompleted={completed.has(featured.slug)}
          onOpen={setOpenTutorial}
          editMode={editMode}
          onEdit={(t) => setFormModal({ open: true, tutorial: t })}
          onDelete={(t) => setDeleteModal(t)}
        />
      )}

      {/* Search + secondary filters */}
      <div className="space-y-3" id="tutorials-grid">
        <div className="relative max-w-xl">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher un tutoriel..."
            className="pl-9"
          />
        </div>

        <CategoryPills selected={activeCategory} onChange={setActiveCategory} />

        {/* Type + level + hide-completed */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border bg-muted/30 p-0.5">
            {[
              { id: "all" as const, label: "Tous types" },
              { id: "video" as const, label: "Vidéos", icon: PlayCircleIcon },
              { id: "article" as const, label: "Articles", icon: FileTextIcon },
            ].map(opt => (
              <button
                key={opt.id}
                onClick={() => setActiveType(opt.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all",
                  activeType === opt.id
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {opt.icon && <opt.icon className="h-3 w-3" />}
                {opt.label}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-lg border bg-muted/30 p-0.5">
            {[
              { id: "all" as const, label: "Tous niveaux" },
              { id: "debutant" as const, label: "Débutant" },
              { id: "intermediaire" as const, label: "Intermédiaire" },
              { id: "avance" as const, label: "Avancé" },
            ].map(opt => (
              <button
                key={opt.id}
                onClick={() => setActiveLevel(opt.id)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-xs font-medium transition-all",
                  activeLevel === opt.id
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => setHideCompleted(v => !v)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-all",
              hideCompleted
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600"
                : "bg-background hover:bg-muted/40",
            )}
          >
            {hideCompleted ? <CheckCircle2Icon className="h-3 w-3" /> : <CircleIcon className="h-3 w-3" />}
            Masquer terminés
          </button>

          <span className="ml-auto text-[11px] text-muted-foreground">
            {filtered.length} résultat{filtered.length > 1 ? "s" : ""}
          </span>
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center gap-2 py-16 text-center">
            <SearchIcon className="h-10 w-10 text-muted-foreground/30" />
            <p className="text-sm font-medium text-muted-foreground">Aucun tutoriel ne correspond</p>
            <p className="text-[11px] text-muted-foreground/70">
              Essaie un autre filtre ou efface ta recherche
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearch("");
                setActiveCategory("all");
                setActiveLevel("all");
                setActiveType("all");
                setHideCompleted(false);
              }}
              className="mt-2"
            >
              Réinitialiser les filtres
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((t, i) => (
            <TutorialCard
              key={t.slug}
              tutorial={t}
              isCompleted={completed.has(t.slug)}
              onOpen={setOpenTutorial}
              onToggleComplete={toggleComplete}
              index={i}
              editMode={editMode}
              onEdit={(t) => setFormModal({ open: true, tutorial: t })}
              onDelete={(t) => setDeleteModal(t)}
            />
          ))}
        </div>
      )}

      {/* Detail drawer */}
      <AnimatePresence>
        {openTutorial && (
          <TutorialDetailDrawer
            tutorial={openTutorial}
            isCompleted={completed.has(openTutorial.slug)}
            onClose={() => setOpenTutorial(null)}
            onToggleComplete={toggleComplete}
          />
        )}
      </AnimatePresence>

      {/* Create / Edit modal */}
      <AnimatePresence>
        {formModal.open && (
          <TutorialFormModal
            tutorial={formModal.tutorial}
            existingTutorials={tutorials}
            onSave={handleSaveTutorial}
            onDelete={formModal.tutorial ? handleDeleteFromForm : undefined}
            onClose={() => setFormModal({ open: false })}
          />
        )}
      </AnimatePresence>

      {/* Delete confirmation modal */}
      <AnimatePresence>
        {deleteModal && (
          <ConfirmModal
            icon={<TrashIcon className="h-5 w-5" />}
            tone="rose"
            title="Supprimer ce tutoriel ?"
            body={
              <>
                Le tutoriel <strong>&quot;{deleteModal.title}&quot;</strong> va être supprimé définitivement du catalogue.
                <br />
                <span className="text-[11px] text-muted-foreground">
                  Cette action est irréversible. Pense à exporter avant si besoin.
                </span>
              </>
            }
            confirmLabel="Supprimer"
            onConfirm={handleConfirmDelete}
            onClose={() => setDeleteModal(null)}
          />
        )}
      </AnimatePresence>

      {/* Reset confirmation modal */}
      <AnimatePresence>
        {resetModal && (
          <ConfirmModal
            icon={<RotateCcwIcon className="h-5 w-5" />}
            tone="amber"
            title="Réinitialiser le catalogue ?"
            body={
              <>
                Tous tes ajouts et modifications vont être <strong>écrasés</strong>. Le catalogue par défaut sera restauré.
                <br />
                <span className="text-[11px] text-muted-foreground">
                  La progression de complétion n'est pas affectée.
                </span>
              </>
            }
            confirmLabel="Réinitialiser"
            onConfirm={handleResetCatalog}
            onClose={() => setResetModal(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Generic confirm modal (used for delete + reset) ──────────────────────────

function ConfirmModal({
  icon,
  tone,
  title,
  body,
  confirmLabel,
  onConfirm,
  onClose,
}: {
  icon: React.ReactNode;
  tone: "rose" | "amber";
  title: string;
  body: React.ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const accent =
    tone === "rose"
      ? { bg: "bg-rose-500/10", text: "text-rose-600", btn: "bg-rose-500 hover:bg-rose-600" }
      : { bg: "bg-amber-500/10", text: "text-amber-600", btn: "bg-amber-500 hover:bg-amber-600" };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        onClick={e => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border bg-background p-6 shadow-2xl"
      >
        <div className="flex items-start gap-4">
          <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", accent.bg, accent.text)}>
            <AlertTriangleIcon className="h-5 w-5" />
            <span className="sr-only">{icon}</span>
          </div>
          <div className="flex-1 space-y-1.5">
            <h3 className="font-bold tracking-tight">{title}</h3>
            <div className="text-sm text-muted-foreground leading-relaxed">{body}</div>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>Annuler</Button>
          <Button onClick={onConfirm} className={cn("text-white", accent.btn)}>
            {confirmLabel}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}
