"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence, useScroll, useSpring, useMotionValue, animate, useInView } from "motion/react";
import {
  GraduationCapIcon,
  SearchIcon,
  PlayCircleIcon,
  FileTextIcon,
  CheckCircle2Icon,
  ClockIcon,
  SparklesIcon,
  XIcon,
  ArrowRightIcon,
  ListChecksIcon,
  TargetIcon,
  StarIcon,
  BookOpenIcon,
  PlusIcon,
  PencilIcon,
  TrashIcon,
  RotateCcwIcon,
  ArchiveIcon,
  ArchiveRestoreIcon,
  EyeOffIcon,
  DownloadIcon,
  AlertTriangleIcon,
  Settings2Icon,
  ArrowUpIcon,
  Building2Icon,
  Users2Icon,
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
  type TutorialAudience,
  type TutorialCategoryId,
} from "./tutorials-data";
import { useTutorialsStore } from "./tutorials-store";
import { TutorialFormModal, VideoEmbed } from "./tutorial-form-modal";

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

// ─── Audience metadata + badge ────────────────────────────────────────────────

const AUDIENCE_META: Record<TutorialAudience, { label: string; icon: typeof Building2Icon; chipClass: string }> = {
  b2b: {
    label: "B2B",
    icon: Building2Icon,
    chipClass: "border-blue-500/30 bg-blue-500/10 text-blue-600",
  },
  b2c: {
    label: "B2C",
    icon: Users2Icon,
    chipClass: "border-rose-500/30 bg-rose-500/10 text-rose-600",
  },
};

/**
 * Renders one chip per selected audience. Empty/undefined renders a neutral
 * "non spécifié" pill so admins notice the gap and fix it.
 */
function AudienceBadges({
  audiences,
  size = "sm",
}: {
  audiences: TutorialAudience[] | undefined;
  size?: "xs" | "sm";
}) {
  if (!audiences || audiences.length === 0) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full border border-dashed border-muted-foreground/40 bg-muted/30 font-semibold text-muted-foreground",
          size === "xs" ? "px-1.5 py-0 text-[9px] uppercase" : "px-2 py-0.5 text-[10px] uppercase",
        )}
        title="Aucun public cible défini"
      >
        Public ?
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1">
      {audiences.map(a => {
        const meta = AUDIENCE_META[a];
        const Icon = meta.icon;
        return (
          <span
            key={a}
            className={cn(
              "inline-flex items-center gap-1 rounded-full border font-semibold",
              meta.chipClass,
              size === "xs" ? "px-1.5 py-0 text-[9px] uppercase" : "px-2 py-0.5 text-[10px] uppercase",
            )}
            title={`Public cible : ${meta.label}`}
          >
            <Icon className={size === "xs" ? "h-2.5 w-2.5" : "h-3 w-3"} />
            {meta.label}
          </span>
        );
      })}
    </span>
  );
}

// ─── Animated number counter (counts up from 0 on mount) ─────────────────────

function AnimatedCount({
  to,
  duration = 1.4,
  suffix = "",
  className,
}: {
  to: number;
  duration?: number;
  suffix?: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const motionValue = useMotionValue(0);

  useEffect(() => {
    const controls = animate(motionValue, to, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        if (ref.current) ref.current.textContent = `${Math.round(latest).toLocaleString("fr-FR")}${suffix}`;
      },
    });
    return () => controls.stop();
  }, [to, duration, suffix, motionValue]);

  return <span ref={ref} className={className}>0{suffix}</span>;
}

// ─── Scroll-linked top progress bar ───────────────────────────────────────────

function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 30, restDelta: 0.001 });
  return (
    <motion.div
      style={{ scaleX, transformOrigin: "left" }}
      className="fixed inset-x-0 top-0 z-[60] h-0.5 bg-gradient-to-r from-violet-500 via-purple-500 to-pink-500"
      aria-hidden
    />
  );
}

// ─── Floating "back to top" button (shows after scroll) ──────────────────────

function BackToTop() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 400);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          initial={{ opacity: 0, scale: 0.8, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.8, y: 10 }}
          transition={{ type: "spring", stiffness: 300, damping: 25 }}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="fixed bottom-6 right-6 z-40 inline-flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-2xl shadow-purple-500/30 hover:shadow-purple-500/50 transition-shadow"
          aria-label="Retour en haut"
        >
          <ArrowUpIcon className="h-5 w-5" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}

// ─── Hero floating sparkles (decorative, non-interactive) ────────────────────

function HeroParticles({ count = 10 }: { count?: number }) {
  // Deterministic positions so the layout doesn't reshuffle on each render —
  // a tiny LCG seeded with the index keeps things stable.
  const particles = useMemo(() => {
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      left: ((i * 37) % 100),
      top: ((i * 71) % 100),
      delay: (i * 0.3) % 4,
      duration: 4 + ((i * 13) % 5),
      size: 6 + ((i * 7) % 8),
    }));
  }, [count]);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {particles.map((p) => (
        <motion.span
          key={p.id}
          initial={{ y: 0, opacity: 0 }}
          animate={{ y: -30, opacity: [0, 0.7, 0] }}
          transition={{ duration: p.duration, repeat: Infinity, delay: p.delay, ease: "easeOut" }}
          className="absolute text-white/70"
          style={{ left: `${p.left}%`, top: `${p.top}%`, fontSize: `${p.size}px` }}
        >
          ✦
        </motion.span>
      ))}
    </div>
  );
}

// ─── Reveal-on-scroll wrapper ────────────────────────────────────────────────

function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-50px" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 16 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// ─── Hero (gradient banner with catalog status) ──────────────────────────────

function HeroBanner({
  publishedCount,
  archivedCount,
  onCreate,
  onExplore,
}: {
  publishedCount: number;
  archivedCount: number;
  onCreate: () => void;
  onExplore: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="relative overflow-hidden rounded-2xl p-6 sm:p-8"
      style={{
        background:
          "linear-gradient(135deg, #0d9488 0%, #14b8a6 50%, #2dd4bf 100%)",
      }}
    >
      {/* Decorative blobs — slowly float to add life */}
      <motion.div
        animate={{ x: [0, 12, 0], y: [0, -8, 0] }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-3xl"
        aria-hidden
      />
      <motion.div
        animate={{ x: [0, -10, 0], y: [0, 10, 0] }}
        transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -bottom-20 -left-12 h-56 w-56 rounded-full bg-white/10 blur-3xl"
        aria-hidden
      />

      <HeroParticles count={12} />

      <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-3 max-w-2xl">
          <Badge className="gap-1.5 border-white/30 bg-white/15 text-white hover:bg-white/20">
            <SparklesIcon className="h-3 w-3" />
            Gestion du catalogue
          </Badge>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Pilotez le centre d&apos;apprentissage de <span className="bg-white/30 px-2 rounded">Dalenda</span>
          </h1>
          <p className="text-sm text-white/80">
            Créez, publiez ou archivez les tutoriels visibles dans l&apos;app cliente.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              onClick={onCreate}
              className="gap-2 bg-white text-teal-600 hover:bg-white/90"
            >
              <PlusIcon className="h-4 w-4" />
              Nouveau tutoriel
            </Button>
            <Button
              onClick={onExplore}
              variant="outline"
              className="gap-2 border-white/40 bg-white/10 text-white hover:bg-white/20"
            >
              <BookOpenIcon className="h-4 w-4" />
              Voir le catalogue
            </Button>
          </div>
        </div>

        {/* Catalog status panel — published vs archived counts */}
        <motion.div
          initial={{ scale: 0.92, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
          className="shrink-0 rounded-2xl border border-white/20 bg-white/15 backdrop-blur-sm p-4 min-w-[180px]"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20">
              <CheckCircle2Icon className="h-5 w-5 text-white" />
            </div>
            <div>
              <AnimatedCount
                to={publishedCount}
                duration={1.4}
                className="block text-2xl font-bold tracking-tight text-white tabular-nums"
              />
              <p className="text-[10px] text-white/80 uppercase tracking-wider">Publiés</p>
            </div>
          </div>
          <div className="my-2 h-px bg-white/20" />
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
              <ArchiveIcon className="h-5 w-5 text-white/80" />
            </div>
            <div>
              <AnimatedCount
                to={archivedCount}
                duration={1.4}
                className="block text-2xl font-bold tracking-tight text-white/90 tabular-nums"
              />
              <p className="text-[10px] text-white/70 uppercase tracking-wider">Archivés</p>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}

// ─── Platform engagement strip — admin-only backend metrics ─────────────────

/**
 * Surfaces global engagement coming from `GET /progress/stats`. Distinct from
 * the catalog stats above: those are derived from what the admin has authored,
 * these come from what users are actually consuming.
 */
function PlatformEngagementStrip({
  totalCompletions,
  uniqueUsers,
  topCompleted,
}: {
  totalCompletions: number;
  uniqueUsers: number;
  topCompleted: { title: string; completion_count: number } | null;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="grid grid-cols-1 gap-3 rounded-2xl border border-dashed border-violet-500/30 bg-gradient-to-br from-violet-500/[0.04] via-fuchsia-500/[0.03] to-blue-500/[0.04] p-3 sm:grid-cols-3"
    >
      <div className="flex items-center gap-3 px-2 py-1">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-500/10 text-violet-600">
          <CheckCircle2Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Complétions totales</p>
          <p className="text-base font-bold tabular-nums"><AnimatedCount to={totalCompletions} /></p>
        </div>
      </div>
      <div className="flex items-center gap-3 px-2 py-1">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-fuchsia-500/10 text-fuchsia-600">
          <TargetIcon className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Utilisateurs uniques</p>
          <p className="text-base font-bold tabular-nums"><AnimatedCount to={uniqueUsers} /></p>
        </div>
      </div>
      <div className="flex items-center gap-3 px-2 py-1">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600">
          <ListChecksIcon className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Top complété</p>
          <p className="truncate text-sm font-semibold" title={topCompleted?.title ?? ""}>
            {topCompleted?.title ?? "—"}
          </p>
          {topCompleted && (
            <p className="text-[10px] text-muted-foreground tabular-nums">
              {topCompleted.completion_count} complétion{topCompleted.completion_count > 1 ? "s" : ""}
            </p>
          )}
        </div>
      </div>
    </motion.div>
  );
}

// ─── Stats strip ──────────────────────────────────────────────────────────────

function StatsStrip({
  total,
  publishedCount,
  archivedCount,
  byType,
}: {
  total: number;
  publishedCount: number;
  archivedCount: number;
  byType: { video: number; article: number };
}) {
  const stats: {
    label: string;
    icon: typeof ListChecksIcon;
    tone: Tone;
    /** Number to count up to, OR an inline ReactNode for non-numeric labels. */
    value: number | React.ReactNode;
    suffix?: string;
  }[] = [
    { label: "Total catalogue", value: total, icon: ListChecksIcon, tone: "blue" },
    { label: "Publiés", value: publishedCount, icon: CheckCircle2Icon, tone: "emerald" },
    { label: "Archivés", value: archivedCount, icon: ArchiveIcon, tone: "amber" },
    {
      label: "Format",
      value: <span className="tabular-nums">{byType.video} vidéos · {byType.article} articles</span>,
      icon: TargetIcon,
      tone: "violet",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stats.map((s, i) => (
        <motion.div
          key={s.label}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 + i * 0.07, ease: [0.22, 1, 0.36, 1] }}
          whileHover={{ y: -2 }}
        >
          <Card className="border-border/60 transition-shadow hover:shadow-md">
            <CardContent className="flex items-center gap-3 p-4">
              <motion.div
                whileHover={{ rotate: 8, scale: 1.08 }}
                transition={{ type: "spring", stiffness: 300 }}
                className={cn("flex h-10 w-10 items-center justify-center rounded-xl", TONE_BG[s.tone])}
              >
                <s.icon className={cn("h-5 w-5", TONE_TEXT[s.tone])} />
              </motion.div>
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{s.label}</p>
                <p className="text-lg font-bold tracking-tight">
                  {typeof s.value === "number"
                    ? <AnimatedCount to={s.value} suffix={s.suffix} />
                    : s.value}
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}

// ─── Category pills ───────────────────────────────────────────────────────────

/**
 * `countsBySlug` is keyed by the BACKEND category slug (e.g. "ai_chat"), not
 * the frontend id (e.g. "chat-ia"). The adapter does the FE→BE mapping inline
 * via `CATEGORY_FE_TO_BE_INLINE` below — kept here to avoid an import cycle.
 */
const FE_TO_BE_INLINE: Record<TutorialCategoryId, string> = {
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

function CategoryPills({
  selected,
  onChange,
  countsBySlug,
  totalCount,
}: {
  selected: TutorialCategoryId | "all";
  onChange: (id: TutorialCategoryId | "all") => void;
  /** Map of backend slug → count, sourced from GET /tutorials/categories. */
  countsBySlug?: Record<string, number>;
  /** Total count across all categories (rendered on the "Toutes" chip). */
  totalCount?: number;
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
        const count =
          c.id === "all"
            ? totalCount
            : countsBySlug?.[FE_TO_BE_INLINE[c.id as TutorialCategoryId]];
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
            {typeof count === "number" && count > 0 && (
              <span
                className={cn(
                  "inline-flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[9px] font-bold tabular-nums",
                  isActive ? "bg-white/20" : "bg-muted/60 text-muted-foreground",
                )}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

// ─── Featured tutorial (hero card) ────────────────────────────────────────────

function FeaturedCard({
  tutorial,
  onOpen,
  onEdit,
  onArchive,
}: {
  tutorial: Tutorial;
  onOpen: (t: Tutorial) => void;
  onEdit: (t: Tutorial) => void;
  /** Archive (unpublish) the tutorial — soft-delete equivalent. */
  onArchive: (t: Tutorial) => void;
}) {
  const tone = getCategoryTone(tutorial.category);
  const hasCover = !!tutorial.coverImage;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
      <Card className="group relative overflow-hidden border-border/60 transition-all duration-300 hover:shadow-2xl">
        {/* Top accent bar pulses subtly to draw the eye to the hero */}
        <motion.div
          animate={{ opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          className={cn("absolute inset-x-0 top-0 z-10 h-1 bg-gradient-to-r", TONE_GRADIENT[tone])}
        />

        {/* Admin floating actions (top-right) — always visible since this is the back-office */}
        <div className="absolute right-3 top-3 z-30 flex gap-1.5">
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={(e) => { e.stopPropagation(); onEdit(tutorial); }}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-background/95 backdrop-blur-sm border shadow-md hover:bg-violet-500/10 hover:text-violet-600 hover:border-violet-500/40 transition-colors"
            title="Modifier"
            aria-label="Modifier le tutoriel"
          >
            <PencilIcon className="h-4 w-4" />
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={(e) => { e.stopPropagation(); onArchive(tutorial); }}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-background/95 backdrop-blur-sm border shadow-md hover:bg-amber-500/10 hover:text-amber-600 hover:border-amber-500/40 transition-colors"
            title="Dépublier (déplacer vers archive)"
            aria-label="Dépublier le tutoriel"
          >
            <ArchiveIcon className="h-4 w-4" />
          </motion.button>
        </div>

        <CardContent className="relative p-0">
          <div className="grid items-stretch gap-0 md:grid-cols-[1fr_360px]">
            {/* Left: text */}
            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <motion.div
                  initial={{ scale: 0.9 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.3, type: "spring", stiffness: 300 }}
                >
                  <Badge className="gap-1 bg-gradient-to-r from-amber-400 to-orange-500 text-white border-0 shadow-sm hover:opacity-90">
                    <StarIcon className="h-3 w-3 fill-current" />
                    À LA UNE
                  </Badge>
                </motion.div>
                <Badge variant="outline" className={cn("gap-1 border-border/60", TONE_BG[tone], TONE_TEXT[tone])}>
                  {getCategoryLabel(tutorial.category)}
                </Badge>
                <AudienceBadges audiences={tutorial.audiences} />
                <span className="text-[11px] text-muted-foreground inline-flex items-center gap-1">
                  <ClockIcon className="h-3 w-3" />
                  {tutorial.duration}
                </span>
                <LevelBadge level={tutorial.level} />
              </div>

              <h2 className="mt-4 text-xl sm:text-2xl font-bold tracking-tight bg-clip-text">{tutorial.title}</h2>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{tutorial.description}</p>

              <div className="mt-5 flex items-center gap-2">
                <Button
                  onClick={() => onOpen(tutorial)}
                  className={cn(
                    "gap-2 bg-gradient-to-r text-white shadow-md transition-all hover:shadow-lg hover:-translate-y-0.5",
                    TONE_GRADIENT[tone],
                  )}
                >
                  {tutorial.type === "video" ? <PlayCircleIcon className="h-4 w-4" /> : <BookOpenIcon className="h-4 w-4" />}
                  {tutorial.type === "video" ? "Regarder" : "Lire"}
                </Button>
              </div>
            </div>

            {/* Right: visual — cinematic with cover image when available */}
            <button
              type="button"
              onClick={() => onOpen(tutorial)}
              className="relative hidden md:block min-h-[220px] overflow-hidden"
              aria-label={`Ouvrir ${tutorial.title}`}
            >
              {hasCover ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={tutorial.coverImage!}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-1000 group-hover:scale-110"
                    onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-l from-transparent to-background/40" />
                  <div className={cn(
                    "absolute inset-0 opacity-30 mix-blend-multiply bg-gradient-to-br",
                    TONE_GRADIENT[tone],
                  )} />
                </>
              ) : (
                <>
                  <div className={cn("absolute inset-0 bg-gradient-to-br transition-transform duration-1000 group-hover:scale-105", TONE_GRADIENT[tone])} />
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_30%,rgba(255,255,255,0.3),transparent_55%)]" />
                </>
              )}
              {/* Animated play button — pulses + scales on hover */}
              <span className="absolute inset-0 flex items-center justify-center">
                <motion.span
                  animate={{ scale: [1, 1.04, 1] }}
                  transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
                  className="flex h-20 w-20 items-center justify-center rounded-full bg-white/95 text-foreground shadow-2xl backdrop-blur-sm transition-transform duration-300 group-hover:scale-110"
                >
                  {tutorial.type === "video"
                    ? <PlayCircleIcon className="h-10 w-10 fill-current" />
                    : <BookOpenIcon className="h-9 w-9" />}
                </motion.span>
              </span>
            </button>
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
  onOpen,
  index,
  viewMode,
  onEdit,
  onArchive,
  onRepublish,
  onHardDelete,
  onToggleFeatured,
}: {
  tutorial: Tutorial;
  onOpen: (t: Tutorial) => void;
  index: number;
  /** Drives which set of action buttons to show. */
  viewMode: "published" | "archived";
  onEdit: (t: Tutorial) => void;
  /** Move from published → archive (soft delete). */
  onArchive: (t: Tutorial) => void;
  /** Bring back from archive → published. */
  onRepublish: (t: Tutorial) => void;
  /** Hard delete from the catalog (irreversible). Only used in the archive view. */
  onHardDelete: (t: Tutorial) => void;
  /** Toggle the À LA UNE flag — backend handles the single-featured invariant. */
  onToggleFeatured: (t: Tutorial) => void;
}) {
  const tone = getCategoryTone(tutorial.category);
  const TypeIcon = tutorial.type === "video" ? PlayCircleIcon : FileTextIcon;

  const hasCover = !!tutorial.coverImage;
  const isArchived = viewMode === "archived";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.04 * (index % 6), duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -4 }}
    >
      <Card
        className={cn(
          "group relative h-full overflow-hidden border-border/60 transition-shadow hover:shadow-xl",
          // Archived cards are visually dimmed to make the distinction obvious
          isArchived && "border-dashed opacity-90",
        )}
      >
        {/* Admin floating actions — change set based on view mode */}
        <div className="absolute right-3 top-3 z-30 flex gap-1.5">
          {!isArchived ? (
            <>
              <motion.button
                whileHover={{ scale: 1.15 }}
                whileTap={{ scale: 0.9 }}
                onClick={(e) => { e.stopPropagation(); onToggleFeatured(tutorial); }}
                className={cn(
                  "inline-flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-sm border shadow-md transition-colors",
                  tutorial.isFeatured
                    ? "bg-amber-500/15 border-amber-500/50 text-amber-500"
                    : "bg-background/95 hover:bg-amber-500/15 hover:text-amber-500 hover:border-amber-500/40",
                )}
                title={tutorial.isFeatured ? "Retirer de la une" : "Mettre à la une"}
                aria-label={tutorial.isFeatured ? "Retirer de la une" : "Mettre à la une"}
                aria-pressed={!!tutorial.isFeatured}
              >
                <StarIcon
                  className="h-3.5 w-3.5"
                  fill={tutorial.isFeatured ? "currentColor" : "none"}
                />
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={(e) => { e.stopPropagation(); onEdit(tutorial); }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-background/95 backdrop-blur-sm border shadow-md hover:bg-violet-500/15 hover:text-violet-600 hover:border-violet-500/40 transition-colors"
                title="Modifier"
                aria-label="Modifier le tutoriel"
              >
                <PencilIcon className="h-3.5 w-3.5" />
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={(e) => { e.stopPropagation(); onArchive(tutorial); }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-background/95 backdrop-blur-sm border shadow-md hover:bg-amber-500/15 hover:text-amber-600 hover:border-amber-500/40 transition-colors"
                title="Dépublier (déplacer vers archive)"
                aria-label="Dépublier le tutoriel"
              >
                <ArchiveIcon className="h-3.5 w-3.5" />
              </motion.button>
            </>
          ) : (
            <>
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={(e) => { e.stopPropagation(); onRepublish(tutorial); }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-background/95 backdrop-blur-sm border shadow-md hover:bg-emerald-500/15 hover:text-emerald-600 hover:border-emerald-500/40 transition-colors"
                title="Republier"
                aria-label="Republier le tutoriel"
              >
                <ArchiveRestoreIcon className="h-3.5 w-3.5" />
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={(e) => { e.stopPropagation(); onHardDelete(tutorial); }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-background/95 backdrop-blur-sm border shadow-md hover:bg-rose-500/15 hover:text-rose-600 hover:border-rose-500/40 transition-colors"
                title="Supprimer définitivement"
                aria-label="Supprimer définitivement le tutoriel"
              >
                <TrashIcon className="h-3.5 w-3.5" />
              </motion.button>
            </>
          )}
        </div>

        {/* Top visual — clickable, opens drawer */}
        <button
          type="button"
          onClick={() => onOpen(tutorial)}
          className="relative block h-32 w-full overflow-hidden text-left"
          aria-label={`Ouvrir ${tutorial.title}`}
        >
          {/* Background : real cover image OR tone gradient */}
          {hasCover ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={tutorial.coverImage!}
                alt=""
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
              />
              {/* Dark vignette to keep chips/icons legible on any image */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-black/30" />
              <div className={cn(
                "absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-30 bg-gradient-to-br",
                TONE_GRADIENT[tone],
              )} />
            </>
          ) : (
            <>
              <div className={cn("absolute inset-0 bg-gradient-to-br transition-transform duration-700 group-hover:scale-105", TONE_GRADIENT[tone])} />
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_40%,rgba(255,255,255,0.25),transparent_55%)]" />
            </>
          )}

          {/* Center icon — Play button for video, Article icon for article */}
          {tutorial.type === "video" ? (
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/95 text-foreground shadow-lg backdrop-blur-sm transition-transform duration-300 group-hover:scale-110 group-hover:bg-white">
                <PlayCircleIcon className="h-7 w-7 fill-current" />
              </span>
            </span>
          ) : !hasCover ? (
            <TypeIcon className="absolute inset-0 m-auto h-12 w-12 text-white drop-shadow-md transition-transform duration-300 group-hover:scale-110" />
          ) : null}

          {/* Top-left chips: type + duration (paired since admin actions own top-right) */}
          <div className="absolute left-3 top-3 flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-semibold uppercase text-foreground shadow-sm backdrop-blur-sm">
              <TypeIcon className="h-2.5 w-2.5" />
              {tutorial.type === "video" ? "Vidéo" : "Article"}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-black/40 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
              <ClockIcon className="h-2.5 w-2.5" />
              {tutorial.duration}
            </span>
          </div>

          {/* Archived ribbon (replaces "completed" indicator) */}
          {isArchived && (
            <span
              className="absolute left-3 bottom-3 inline-flex items-center gap-1 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold uppercase text-white shadow-md"
              title="Tutoriel archivé — non visible côté client"
            >
              <EyeOffIcon className="h-2.5 w-2.5" />
              Archivé
            </span>
          )}

          {/* New badge — pulses subtly to draw attention */}
          {tutorial.isNew && (
            <motion.span
              animate={{ scale: [1, 1.06, 1] }}
              transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
              className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-600 shadow-md"
            >
              <SparklesIcon className="h-2.5 w-2.5" />
              Nouveau
            </motion.span>
          )}
        </button>

        <CardContent className="space-y-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Badge variant="outline" className={cn("gap-1 border-border/60 text-[10px] shrink-0", TONE_BG[tone], TONE_TEXT[tone])}>
                {getCategoryLabel(tutorial.category)}
              </Badge>
              <AudienceBadges audiences={tutorial.audiences} size="xs" />
            </div>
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
              {tutorial.type === "video" ? "Aperçu vidéo" : "Aperçu article"}
              <ArrowRightIcon className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
            </button>

            {/* Status chip — quick visual cue without re-opening admin actions */}
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                isArchived
                  ? "bg-amber-500/10 text-amber-600"
                  : "bg-emerald-500/10 text-emerald-600",
              )}
            >
              {isArchived ? <EyeOffIcon className="h-2.5 w-2.5" /> : <CheckCircle2Icon className="h-2.5 w-2.5" />}
              {isArchived ? "Archivé" : "Publié"}
            </span>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ─── Detail drawer (right-side) ───────────────────────────────────────────────

function TutorialDetailDrawer({
  tutorial,
  onClose,
  onEdit,
  onArchive,
  onRepublish,
  onHardDelete,
}: {
  tutorial: Tutorial | null;
  onClose: () => void;
  onEdit: (t: Tutorial) => void;
  onArchive: (t: Tutorial) => void;
  onRepublish: (t: Tutorial) => void;
  onHardDelete: (t: Tutorial) => void;
}) {
  if (!tutorial) return null;

  const tone = getCategoryTone(tutorial.category);
  const TypeIcon = tutorial.type === "video" ? PlayCircleIcon : FileTextIcon;
  const isArchived = (tutorial.status ?? "published") === "archived";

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
        transition={{ type: "spring", damping: 30, stiffness: 320 }}
        onClick={e => e.stopPropagation()}
        className="absolute right-0 top-0 flex h-full w-full max-w-xl flex-col overflow-hidden bg-background shadow-2xl"
      >
        {/* Floating close button — always visible top-right, glass effect */}
        <button
          onClick={onClose}
          className="absolute right-3 top-3 z-30 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md transition-all hover:bg-black/70 hover:scale-110 active:scale-95 shadow-lg"
          aria-label="Fermer"
        >
          <XIcon className="h-4 w-4" />
        </button>

        {/* Hero visual — video embed / cover image / gradient fallback. Fixed height
            for a consistent drawer rhythm. */}
        <div className="relative shrink-0 h-52 overflow-hidden">
          {tutorial.type === "video" && tutorial.videoUrl ? (
            <div className="absolute inset-0 bg-black">
              <VideoEmbed url={tutorial.videoUrl} cover={tutorial.coverImage} />
            </div>
          ) : tutorial.coverImage ? (
            <motion.div
              initial={{ scale: 1.1 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={tutorial.coverImage}
                alt=""
                className="h-full w-full object-cover"
                onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background via-background/30 to-transparent" />
              <div className={cn(
                "absolute inset-0 opacity-25 mix-blend-multiply bg-gradient-to-br",
                TONE_GRADIENT[tone],
              )} />
            </motion.div>
          ) : (
            <div className={cn("relative flex h-full items-center justify-center bg-gradient-to-br", TONE_GRADIENT[tone])}>
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,0.25),transparent_55%)]" />
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.15, type: "spring", stiffness: 200 }}
              >
                <TypeIcon className="relative h-20 w-20 text-white drop-shadow-2xl" />
              </motion.div>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Meta — fades in from below */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="flex flex-wrap items-center gap-2"
          >
            <Badge variant="outline" className={cn("gap-1 border-border/60", TONE_BG[tone], TONE_TEXT[tone])}>
              {getCategoryLabel(tutorial.category)}
            </Badge>
            <AudienceBadges audiences={tutorial.audiences} />
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <ClockIcon className="h-3 w-3" />
              {tutorial.duration}
            </span>
            <LevelBadge level={tutorial.level} />
            <Badge
              variant="outline"
              className={cn(
                "gap-1",
                isArchived
                  ? "bg-amber-500/10 text-amber-600 border-amber-500/20"
                  : "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
              )}
            >
              {isArchived ? <EyeOffIcon className="h-3 w-3" /> : <CheckCircle2Icon className="h-3 w-3" />}
              {isArchived ? "Archivé" : "Publié"}
            </Badge>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            <h2 className="text-2xl font-bold tracking-tight leading-tight">{tutorial.title}</h2>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{tutorial.description}</p>
          </motion.div>

          {/* Steps — staggered reveal */}
          <div className="space-y-3">
            <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <span className={cn("h-3 w-0.5 rounded-full bg-gradient-to-b", TONE_GRADIENT[tone])} />
              Ce que tu vas apprendre
              <span className="ml-auto text-[10px] text-muted-foreground/70 normal-case tracking-normal">
                {tutorial.steps.length} étape{tutorial.steps.length > 1 ? "s" : ""}
              </span>
            </h3>
            <ol className="space-y-2">
              {tutorial.steps.map((step, i) => (
                <motion.li
                  key={i}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 + i * 0.05, ease: [0.22, 1, 0.36, 1] }}
                  className="group/step flex items-start gap-3 rounded-lg border border-border/60 bg-muted/20 p-3 transition-all hover:bg-muted/40 hover:border-border hover:shadow-sm"
                >
                  <span className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white shadow-sm bg-gradient-to-br transition-transform group-hover/step:scale-110",
                    TONE_GRADIENT[tone],
                  )}>
                    {i + 1}
                  </span>
                  <p className="text-sm leading-relaxed">{step}</p>
                </motion.li>
              ))}
            </ol>
          </div>

          {/* Article body — pro typography for reading comfort */}
          {tutorial.type === "article" && tutorial.articleBody && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="space-y-3"
            >
              <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <span className={cn("h-3 w-0.5 rounded-full bg-gradient-to-b", TONE_GRADIENT[tone])} />
                Article
                <span className="ml-auto text-[10px] text-muted-foreground/70 normal-case tracking-normal">
                  {(() => {
                    const w = tutorial.articleBody.trim().split(/\s+/).length;
                    return `${w} mot${w > 1 ? "s" : ""} · ~${Math.max(1, Math.ceil(w / 220))} min`;
                  })()}
                </span>
              </h3>
              <article className="rounded-xl border bg-card p-5 prose prose-sm max-w-none dark:prose-invert">
                {/* Plain-text body with paragraph breaks preserved */}
                {tutorial.articleBody.split(/\n{2,}/).map((para, i) => (
                  <p
                    key={i}
                    className="text-sm leading-7 text-foreground/85 whitespace-pre-wrap [&:not(:first-child)]:mt-4"
                  >
                    {para}
                  </p>
                ))}
              </article>
            </motion.div>
          )}
        </div>

        {/* Footer admin actions — adapt to publication status */}
        <div className="border-t bg-background/95 backdrop-blur-sm p-4">
          <div className="flex flex-wrap items-center gap-2">
            {!isArchived ? (
              <>
                <Button
                  onClick={() => { onEdit(tutorial); }}
                  className={cn("gap-2 bg-gradient-to-r text-white", TONE_GRADIENT[tone])}
                >
                  <PencilIcon className="h-4 w-4" />
                  Modifier
                </Button>
                <Button
                  onClick={() => { onArchive(tutorial); onClose(); }}
                  variant="outline"
                  className="gap-2 border-amber-500/40 text-amber-600 hover:bg-amber-500/10"
                >
                  <ArchiveIcon className="h-4 w-4" />
                  Dépublier
                </Button>
              </>
            ) : (
              <>
                <Button
                  onClick={() => { onRepublish(tutorial); onClose(); }}
                  className="gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-white"
                >
                  <ArchiveRestoreIcon className="h-4 w-4" />
                  Republier
                </Button>
                <Button
                  onClick={() => { onHardDelete(tutorial); }}
                  variant="outline"
                  className="gap-2 border-rose-500/40 text-rose-600 hover:bg-rose-500/10"
                >
                  <TrashIcon className="h-4 w-4" />
                  Supprimer définitivement
                </Button>
              </>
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
    categories: backendCategories,
    stats: platformStats,
    addTutorial,
    updateTutorial,
    deleteTutorial,
    archiveTutorial,
    republishTutorial,
    toggleFeatured,
    // reorderTutorial is exposed to the page; drag-drop UI is the natural
    // consumer (POST /tutorials/{uuid}/reorder is already wired in the store).
    reorderTutorial: _reorderTutorial,
    exportCatalog,
  } = useTutorialsStore();
  void _reorderTutorial;

  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<TutorialCategoryId | "all">("all");
  const [activeLevel, setActiveLevel] = useState<Tutorial["level"] | "all">("all");
  const [activeType, setActiveType] = useState<Tutorial["type"] | "all">("all");
  const [activeAudience, setActiveAudience] = useState<TutorialAudience | "all">("all");
  const [openTutorial, setOpenTutorial] = useState<Tutorial | null>(null);

  // Tab between "published" (live in client app) and "archived" (hidden).
  const [viewMode, setViewMode] = useState<"published" | "archived">("published");

  // Admin-mode state
  const [formModal, setFormModal] = useState<{ open: boolean; tutorial?: Tutorial }>({ open: false });
  const [deleteModal, setDeleteModal] = useState<Tutorial | null>(null);
  const [adminMenuOpen, setAdminMenuOpen] = useState(false);

  // Search input ref — focused by the "/" keyboard shortcut.
  const searchRef = useRef<HTMLInputElement>(null);

  // Keyboard shortcut: "/" focuses search (only when not typing in another field).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/") return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const isEditable = tag === "input" || tag === "textarea" || target?.isContentEditable;
      if (isEditable) return;
      e.preventDefault();
      searchRef.current?.focus();
      searchRef.current?.select();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // The featured hero card only makes sense on the published tab — an archived
  // featured tutorial would be invisible client-side anyway.
  const featured = useMemo(() =>
    viewMode === "published"
      ? tutorials.find(t => t.isFeatured && (t.status ?? "published") === "published")
      : undefined,
    [tutorials, viewMode],
  );

  const publishedCount = useMemo(
    () => tutorials.filter(t => (t.status ?? "published") === "published").length,
    [tutorials],
  );
  const archivedCount = useMemo(
    () => tutorials.filter(t => t.status === "archived").length,
    [tutorials],
  );
  const byType = useMemo(() => {
    const out = { video: 0, article: 0 };
    for (const t of tutorials) out[t.type]++;
    return out;
  }, [tutorials]);

  // Backend-computed per-category counts (drives the chip badges). Keyed by
  // backend slug ("ai_chat") — CategoryPills resolves FE→BE inline.
  const categoryCountsBySlug = useMemo<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    for (const c of backendCategories) map[c.slug] = c.count;
    return map;
  }, [backendCategories]);
  const backendTotalCount = useMemo(
    () => backendCategories.reduce((sum, c) => sum + c.count, 0),
    [backendCategories],
  );

  // Filtered list — current tab + filters. Featured is excluded (shown above).
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tutorials.filter(t => {
      const status = t.status ?? "published";
      if (status !== viewMode) return false;
      if (t.isFeatured && viewMode === "published") return false;
      if (activeCategory !== "all" && t.category !== activeCategory) return false;
      if (activeLevel !== "all" && t.level !== activeLevel) return false;
      if (activeType !== "all" && t.type !== activeType) return false;
      // Multi-audience filter: a tutorial matches when its audiences[] includes
      // the active filter (so a B2B-only tutorial appears under "B2B", a
      // B2B+B2C tutorial appears under both filters).
      if (activeAudience !== "all" && !(t.audiences ?? []).includes(activeAudience)) return false;
      if (q) {
        const haystack =
          `${t.title} ${t.description} ${t.steps.join(" ")} ${getCategoryLabel(t.category)}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [tutorials, search, activeCategory, activeLevel, activeType, activeAudience, viewMode]);

  // ─── Admin handlers ─────────────────────────────────────────────────────────
  const handleSaveTutorial = (next: Tutorial) => {
    const isEdit = !!formModal.tutorial?.id;
    if (isEdit && formModal.tutorial?.id) {
      updateTutorial(formModal.tutorial.id, next);
      toast.success("Tutoriel mis à jour", { description: next.title });
    } else {
      // New tutorials are published by default — backend assigns the uuid.
      addTutorial({ ...next, status: next.status ?? "published" });
      toast.success("Tutoriel créé et publié", { description: next.title });
    }
    setFormModal({ open: false });
  };

  const handleArchive = (t: Tutorial) => {
    if (!t.id) return;
    archiveTutorial(t.id);
    toast.success("Tutoriel dépublié", {
      description: `"${t.title}" est maintenant dans l'archive.`,
      action: {
        label: "Annuler",
        onClick: () => t.id && republishTutorial(t.id),
      },
    });
  };

  const handleRepublish = (t: Tutorial) => {
    if (!t.id) return;
    republishTutorial(t.id);
    toast.success("Tutoriel republié", {
      description: `"${t.title}" est de nouveau visible côté client.`,
    });
  };

  const handleToggleFeatured = (t: Tutorial) => {
    if (!t.id) return;
    toggleFeatured(t.id);
    toast.success(
      t.isFeatured ? "Tutoriel retiré de la une" : "Tutoriel mis à la une",
      { description: t.title },
    );
  };

  // The form-modal "delete" button hands us the slug-or-id of the tutorial
  // being edited. Resolve back to the local record so the confirm modal
  // can show the title; falls back to id lookup if slug is missing.
  const handleDeleteFromForm = (idOrSlug: string) => {
    const t = tutorials.find(x => x.id === idOrSlug) ?? tutorials.find(x => x.slug === idOrSlug);
    if (!t) return;
    setFormModal({ open: false });
    setDeleteModal(t);
  };

  const handleConfirmDelete = () => {
    if (!deleteModal?.id) return;
    deleteTutorial(deleteModal.id);
    toast.success("Tutoriel supprimé définitivement", { description: deleteModal.title });
    setDeleteModal(null);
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

  return (
    <div className="space-y-6 pb-10">
      <ScrollProgressBar />
      <BackToTop />

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-wrap items-start justify-between gap-3"
      >
        <div className="flex items-center gap-3">
          <motion.div
            whileHover={{ rotate: -5, scale: 1.05 }}
            transition={{ type: "spring", stiffness: 300 }}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-md shadow-purple-500/30"
          >
            <GraduationCapIcon className="h-5 w-5" />
          </motion.div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Tutoriels — Gestion du catalogue client</h1>
            <p className="text-sm text-muted-foreground">
              Gérez le centre d'apprentissage Dalenda affiché à vos utilisateurs — vidéos, articles, catégories.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="gap-1.5 border-violet-500/30 bg-violet-500/5 text-violet-600">
            <SparklesIcon className="h-3 w-3" />
            {tutorials.length} tutoriels
          </Badge>

          {/* + Nouveau tutoriel — always available since admin pages need direct CRUD */}
          <Button
            onClick={() => setFormModal({ open: true })}
            size="sm"
            className="gap-1.5 bg-gradient-to-r from-violet-500 to-purple-600 text-white shadow-md shadow-purple-500/30 hover:opacity-90 hover:shadow-lg hover:-translate-y-0.5 transition-all"
          >
            <PlusIcon className="h-3.5 w-3.5" />
            Nouveau tutoriel
          </Button>

          {/* Admin tools popover (export / import / reset) */}
          <Popover open={adminMenuOpen} onOpenChange={setAdminMenuOpen}>
            <PopoverTrigger asChild>
              <button
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border bg-background hover:bg-muted/40 transition-colors"
                aria-label="Outils admin (export, import, reset)"
                title="Outils admin"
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
            </PopoverContent>
          </Popover>
        </div>
      </motion.div>

      {/* Hero */}
      <HeroBanner
        publishedCount={publishedCount}
        archivedCount={archivedCount}
        onCreate={() => setFormModal({ open: true })}
        onExplore={() => {
          const el = document.getElementById("tutorials-grid");
          el?.scrollIntoView({ behavior: "smooth", block: "start" });
        }}
      />

      {/* Stats strip */}
      <StatsStrip
        total={tutorials.length}
        publishedCount={publishedCount}
        archivedCount={archivedCount}
        byType={byType}
      />

      {/* Platform engagement strip — only when backend stats are available */}
      {platformStats && (
        <PlatformEngagementStrip
          totalCompletions={platformStats.total_completions}
          uniqueUsers={platformStats.total_unique_users}
          topCompleted={platformStats.top_completed?.[0] ?? null}
        />
      )}

      {/* View mode toggle — Publiés / Archivés */}
      <div className="inline-flex rounded-lg border bg-muted/30 p-0.5">
        {([
          { id: "published" as const, label: "Publiés", icon: CheckCircle2Icon, count: publishedCount },
          { id: "archived" as const, label: "Archivés", icon: ArchiveIcon, count: archivedCount },
        ]).map(opt => {
          const active = viewMode === opt.id;
          return (
            <button
              key={opt.id}
              onClick={() => setViewMode(opt.id)}
              className={cn(
                "relative inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {active && (
                <motion.span
                  layoutId="view-mode-indicator"
                  className="absolute inset-0 rounded-md bg-background shadow-sm"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
              <span className="relative inline-flex items-center gap-1.5">
                <opt.icon className="h-3.5 w-3.5" />
                {opt.label}
                <span className={cn(
                  "rounded-full px-1.5 text-[9px] tabular-nums",
                  active
                    ? opt.id === "archived" ? "bg-amber-500/15 text-amber-600" : "bg-emerald-500/15 text-emerald-600"
                    : "bg-muted text-muted-foreground",
                )}>
                  {opt.count}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Archive info banner */}
      {viewMode === "archived" && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 rounded-lg border border-amber-500/30 bg-amber-50/50 dark:bg-amber-900/10 px-3 py-2"
        >
          <AlertTriangleIcon className="h-4 w-4 text-amber-500 shrink-0" />
          <p className="text-xs text-amber-700 dark:text-amber-400">
            Ces tutoriels sont <strong>archivés</strong> — ils ne sont plus visibles dans l&apos;app cliente.
            Tu peux les <strong>republier</strong> ou les <strong>supprimer définitivement</strong>.
          </p>
        </motion.div>
      )}

      {/* Featured (published view only) */}
      {featured && viewMode === "published" && (
        <FeaturedCard
          tutorial={featured}
          onOpen={setOpenTutorial}
          onEdit={(t) => setFormModal({ open: true, tutorial: t })}
          onArchive={handleArchive}
        />
      )}

      {/* Search + secondary filters */}
      <Reveal className="space-y-3" delay={0.05}>
      <div id="tutorials-grid" className="space-y-3">
        <div className="relative max-w-xl group/search">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground transition-colors group-focus-within/search:text-violet-500" />
          <Input
            ref={searchRef}
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher un tutoriel..."
            className="pl-9 pr-12 transition-all focus-visible:ring-violet-500/40"
          />
          {/* Keyboard hint — fades when user is typing */}
          <kbd className={cn(
            "pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 inline-flex items-center justify-center rounded border bg-muted px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground transition-opacity duration-200",
            search ? "opacity-0" : "opacity-100",
          )}>
            /
          </kbd>
        </div>

        <CategoryPills
          selected={activeCategory}
          onChange={setActiveCategory}
          countsBySlug={categoryCountsBySlug}
          totalCount={backendTotalCount}
        />

        {/* Type + level + hide-completed */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative inline-flex rounded-lg border bg-muted/30 p-0.5">
            {[
              { id: "all" as const, label: "Tous types" },
              { id: "video" as const, label: "Vidéos", icon: PlayCircleIcon },
              { id: "article" as const, label: "Articles", icon: FileTextIcon },
            ].map(opt => {
              const active = activeType === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => setActiveType(opt.id)}
                  className={cn(
                    "relative inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                    active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {/* The active indicator slides between buttons via shared layoutId */}
                  {active && (
                    <motion.span
                      layoutId="type-indicator"
                      className="absolute inset-0 rounded-md bg-background shadow-sm"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    />
                  )}
                  <span className="relative inline-flex items-center gap-1.5">
                    {opt.icon && <opt.icon className="h-3 w-3" />}
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative inline-flex rounded-lg border bg-muted/30 p-0.5">
            {[
              { id: "all" as const, label: "Tous niveaux" },
              { id: "debutant" as const, label: "Débutant" },
              { id: "intermediaire" as const, label: "Intermédiaire" },
              { id: "avance" as const, label: "Avancé" },
            ].map(opt => {
              const active = activeLevel === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => setActiveLevel(opt.id)}
                  className={cn(
                    "relative rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                    active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="level-indicator"
                      className="absolute inset-0 rounded-md bg-background shadow-sm"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    />
                  )}
                  <span className="relative">{opt.label}</span>
                </button>
              );
            })}
          </div>

          {/* Audience filter — Tous / B2B / B2C */}
          <div className="relative inline-flex rounded-lg border bg-muted/30 p-0.5">
            {([
              { id: "all" as const, label: "Tous publics" },
              { id: "b2b" as const, label: "B2B", icon: Building2Icon },
              { id: "b2c" as const, label: "B2C", icon: Users2Icon },
            ]).map(opt => {
              const active = activeAudience === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => setActiveAudience(opt.id)}
                  className={cn(
                    "relative inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                    active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="audience-indicator"
                      className="absolute inset-0 rounded-md bg-background shadow-sm"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    />
                  )}
                  <span className="relative inline-flex items-center gap-1">
                    {opt.icon && <opt.icon className="h-3 w-3" />}
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>

          <span className="ml-auto text-[11px] text-muted-foreground">
            <AnimatePresence mode="popLayout">
              <motion.span
                key={filtered.length}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.2 }}
                className="inline-block tabular-nums"
              >
                {filtered.length} résultat{filtered.length > 1 ? "s" : ""}
              </motion.span>
            </AnimatePresence>
          </span>
        </div>
      </div>
      </Reveal>

      {/* Grid */}
      {filtered.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center gap-2 py-20 text-center">
              {/* Animated empty-state illustration */}
              <motion.div
                animate={{ y: [0, -6, 0], rotate: [0, -4, 4, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className="relative mb-2"
              >
                <div className="absolute inset-0 -m-2 rounded-full bg-violet-500/10 blur-xl" />
                <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/15 to-purple-500/15 border border-violet-500/20">
                  <SearchIcon className="h-7 w-7 text-violet-500" />
                </div>
              </motion.div>
              <p className="text-sm font-medium text-foreground">Aucun tutoriel ne correspond</p>
              <p className="text-[11px] text-muted-foreground/70 max-w-xs">
                Essaie un autre filtre, efface ta recherche, ou réinitialise tout pour repartir de zéro.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearch("");
                  setActiveCategory("all");
                  setActiveLevel("all");
                  setActiveType("all");
                  setActiveAudience("all");
                }}
                className="mt-3 gap-1.5"
              >
                <RotateCcwIcon className="h-3.5 w-3.5" />
                Réinitialiser les filtres
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((t, i) => (
            <TutorialCard
              key={t.id ?? t.slug}
              tutorial={t}
              onOpen={setOpenTutorial}
              index={i}
              viewMode={viewMode}
              onEdit={(tt) => setFormModal({ open: true, tutorial: tt })}
              onArchive={handleArchive}
              onRepublish={handleRepublish}
              onHardDelete={(tt) => setDeleteModal(tt)}
              onToggleFeatured={handleToggleFeatured}
            />
          ))}
        </div>
      )}

      {/* Detail drawer */}
      <AnimatePresence>
        {openTutorial && (
          <TutorialDetailDrawer
            tutorial={openTutorial}
            onClose={() => setOpenTutorial(null)}
            onEdit={(t) => { setOpenTutorial(null); setFormModal({ open: true, tutorial: t }); }}
            onArchive={handleArchive}
            onRepublish={handleRepublish}
            onHardDelete={(t) => { setOpenTutorial(null); setDeleteModal(t); }}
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
