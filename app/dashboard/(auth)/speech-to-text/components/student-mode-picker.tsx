"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  XIcon,
  LayoutDashboardIcon,
  LayoutPanelLeftIcon,
  ColumnsIcon,
  ArrowRightIcon,
  CheckIcon,
  GraduationCapIcon,
  SparklesIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export type StudyMode = "card" | "studio" | "slider";

interface ModeDef {
  id: StudyMode;
  hotkey: "1" | "2" | "3";
  title: string;
  tagline: string;
  useCase: string;
  bullets: string[];
  accent: string;
  ringColor: string;
  glowColor: string;
  gradient: string;
  preview: () => React.ReactNode;
  icon: React.ComponentType<{ className?: string }>;
}

const STORAGE_KEY = "jaido:stt:study_mode";

function CardPreview() {
  return (
    <svg viewBox="0 0 200 110" className="h-full w-full">
      <rect x="6" y="6" width="188" height="98" rx="10" className="fill-white/80 dark:fill-white/5" />
      <rect x="14" y="14" width="60" height="6" rx="3" className="fill-violet-400/70" />
      <rect x="14" y="24" width="40" height="4" rx="2" className="fill-slate-300/70 dark:fill-slate-500/40" />
      {/* Asset cards */}
      {[0, 1, 2, 3].map((i) => (
        <rect key={`c${i}`} x={14 + i * 44} y={36} width={36} height={28} rx={5}
          className={[
            "fill-blue-400/60",
            "fill-emerald-400/60",
            "fill-violet-400/60",
            "fill-pink-400/60",
          ][i]} />
      ))}
      {[0, 1, 2, 3].map((i) => (
        <rect key={`d${i}`} x={14 + i * 44} y={70} width={36} height={28} rx={5}
          className={[
            "fill-amber-400/60",
            "fill-indigo-400/60",
            "fill-slate-300/40 dark:fill-slate-500/30",
            "fill-slate-300/40 dark:fill-slate-500/30",
          ][i]} />
      ))}
    </svg>
  );
}

function StudioPreview() {
  return (
    <svg viewBox="0 0 200 110" className="h-full w-full">
      <rect x="6" y="6" width="188" height="98" rx="10" className="fill-white/80 dark:fill-white/5" />
      {/* Sidebar */}
      <rect x="14" y="14" width="48" height="84" rx="6" className="fill-fuchsia-400/15" />
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={20} y={22 + i * 14} width={36} height={6} rx={3}
          className={i === 2 ? "fill-fuchsia-500/80" : "fill-slate-400/40"} />
      ))}
      {/* Main */}
      <rect x={68} y={14} width={118} height={20} rx={4} className="fill-pink-300/40" />
      <rect x={74} y={22} width={60} height={4} rx={2} className="fill-pink-500/70" />
      {[0, 1, 2, 3].map((i) => (
        <rect key={`q${i}`} x={68} y={42 + i * 14} width={118} height={10} rx={3}
          className={i === 2 ? "fill-pink-500/80" : "fill-slate-300/50 dark:fill-slate-500/30"} />
      ))}
    </svg>
  );
}

function SplitPreview() {
  return (
    <svg viewBox="0 0 200 110" className="h-full w-full">
      <rect x="6" y="6" width="188" height="98" rx="10" className="fill-white/80 dark:fill-white/5" />
      {/* Left: audio + transcript */}
      <rect x={14} y={14} width={84} height={84} rx={6} className="fill-cyan-400/15" />
      <rect x={20} y={20} width={72} height={6} rx={3} className="fill-cyan-500/70" />
      <circle cx={26} cy={36} r={3} className="fill-cyan-500/80" />
      <rect x={32} y={34} width={56} height={4} rx={2} className="fill-cyan-400/40" />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <rect x={20} y={48 + i * 12} width={20} height={3} rx={1.5} className="fill-cyan-500/70" />
          <rect x={20} y={53 + i * 12} width={68} height={4} rx={2} className="fill-slate-300/50 dark:fill-slate-500/30" />
        </g>
      ))}
      {/* Right: quiz */}
      <rect x={104} y={14} width={82} height={84} rx={6} className="fill-pink-400/15" />
      <rect x={110} y={22} width={50} height={4} rx={2} className="fill-pink-500/70" />
      {[0, 1, 2, 3].map((i) => (
        <rect key={`o${i}`} x={110} y={36 + i * 14} width={70} height={10} rx={3}
          className={i === 2 ? "fill-pink-500/80" : "fill-slate-300/50 dark:fill-slate-500/30"} />
      ))}
    </svg>
  );
}

const MODES: ModeDef[] = [
  {
    id: "card",
    hotkey: "1",
    title: "Fiche enrichie",
    tagline: "Vue d'ensemble en 1 coup d'œil",
    useCase: "Aperçu rapide d'un cours",
    bullets: [
      "Tous les assets IA visibles",
      "Compteurs (questions, nœuds, tâches)",
      "1 clic = vue détaillée",
    ],
    accent: "text-violet-600 dark:text-violet-300",
    ringColor: "ring-violet-500/40",
    glowColor: "from-violet-500/20 via-fuchsia-500/15 to-transparent",
    gradient: "from-violet-500 via-fuchsia-500 to-pink-500",
    preview: CardPreview,
    icon: LayoutDashboardIcon,
  },
  {
    id: "studio",
    hotkey: "2",
    title: "Mode Studio",
    tagline: "Focus total sur la révision",
    useCase: "Révision approfondie d'un cours",
    bullets: [
      "Sidebar pour naviguer entre assets",
      "Sans quitter le contexte",
      "Idéal pour sessions longues",
    ],
    accent: "text-fuchsia-600 dark:text-fuchsia-300",
    ringColor: "ring-fuchsia-500/40",
    glowColor: "from-pink-500/20 via-fuchsia-500/15 to-transparent",
    gradient: "from-fuchsia-500 via-pink-500 to-rose-500",
    preview: StudioPreview,
    icon: LayoutPanelLeftIcon,
  },
  {
    id: "slider",
    hotkey: "3",
    title: "Slider cards",
    tagline: "Un asset à la fois, en grand",
    useCase: "Révision guidée, asset par asset",
    bullets: [
      "Un asset plein écran à la fois",
      "Navigation au clavier ou aux flèches",
      "Idéal pour focus intense",
    ],
    accent: "text-cyan-600 dark:text-cyan-300",
    ringColor: "ring-cyan-500/40",
    glowColor: "from-cyan-500/20 via-sky-500/15 to-transparent",
    gradient: "from-cyan-500 via-sky-500 to-blue-500",
    preview: SplitPreview,
    icon: ColumnsIcon,
  },
];

interface StudentModePickerProps {
  open: boolean;
  onClose: () => void;
  onChoose: (mode: StudyMode) => void;
  /** Subject of the recording, displayed in the header. */
  subject?: string;
  /** Folder name (e.g. "Cours & Formations"). */
  folderName?: string;
  duration?: string;
}

export function StudentModePicker({
  open,
  onClose,
  onChoose,
  subject,
  folderName,
  duration,
}: StudentModePickerProps) {
  const [hovered, setHovered] = useState<StudyMode | null>(null);

  // Keyboard: 1 / 2 / 3 / Esc
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      const mode = MODES.find((m) => m.hotkey === e.key);
      if (mode) {
        e.preventDefault();
        commit(mode.id);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const commit = (mode: StudyMode) => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, mode);
    }
    onChoose(mode);
  };

  const lastMode =
    typeof window !== "undefined"
      ? (window.localStorage.getItem(STORAGE_KEY) as StudyMode | null)
      : null;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="picker-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto"
        >
          <motion.div
            key="picker-card"
            initial={{ y: 18, scale: 0.96, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 12, scale: 0.96, opacity: 0 }}
            transition={{ type: "spring", stiffness: 280, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-5xl my-auto rounded-3xl border border-border/60 bg-background/95 supports-[backdrop-filter]:bg-background/85 backdrop-blur-xl shadow-2xl overflow-hidden"
          >
            {/* Top accent gradient */}
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-violet-500 via-fuchsia-500 via-pink-500 to-cyan-500" />

            {/* Close button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full border border-border/40 bg-background/80 text-muted-foreground hover:text-foreground hover:border-border transition-colors"
              aria-label="Fermer"
            >
              <XIcon className="h-4 w-4" />
            </button>

            {/* Header */}
            <div className="px-6 sm:px-8 pt-8 pb-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                <GraduationCapIcon className="h-3.5 w-3.5" />
                Mode Étudiant
              </div>
              <h2 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight">
                Comment veux-tu réviser{" "}
                <span className="bg-gradient-to-r from-violet-500 via-fuchsia-500 to-pink-500 bg-clip-text text-transparent">
                  {subject || "ce cours"}
                </span>{" "}?
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <SparklesIcon className="h-3.5 w-3.5 text-amber-500 inline" />
                Choisis le mode adapté à ta session.
                {folderName && <span className="text-foreground/70">·&nbsp;{folderName}</span>}
                {duration && <span className="text-foreground/70">·&nbsp;{duration}</span>}
                <span className="ml-auto hidden sm:inline text-[11px] text-muted-foreground/70">
                  Astuce : presse <kbd className="rounded border border-border bg-muted px-1 text-[10px]">1</kbd>
                  &nbsp;/&nbsp;
                  <kbd className="rounded border border-border bg-muted px-1 text-[10px]">2</kbd>
                  &nbsp;/&nbsp;
                  <kbd className="rounded border border-border bg-muted px-1 text-[10px]">3</kbd>
                </span>
              </p>
            </div>

            {/* Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 px-6 sm:px-8 pb-4">
              {MODES.map((m, idx) => {
                const Icon = m.icon;
                const isLast = lastMode === m.id;
                const isHovered = hovered === m.id;
                return (
                  <motion.button
                    key={m.id}
                    initial={{ y: 14, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.08 + idx * 0.06, type: "spring", stiffness: 220, damping: 22 }}
                    whileHover={{ y: -4 }}
                    whileTap={{ scale: 0.98 }}
                    onMouseEnter={() => setHovered(m.id)}
                    onMouseLeave={() => setHovered(null)}
                    onClick={() => commit(m.id)}
                    className={`group/card relative overflow-hidden rounded-2xl border bg-card p-5 text-left transition-all hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 ${m.ringColor} ${
                      isHovered ? "border-transparent" : "border-border/60"
                    }`}
                  >
                    {/* Gradient halo on hover */}
                    <div
                      className={`pointer-events-none absolute inset-0 -z-10 bg-gradient-to-br ${m.glowColor} opacity-0 transition-opacity duration-500 group-hover/card:opacity-100`}
                    />

                    {/* Last-used badge */}
                    {isLast && (
                      <div className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
                        <CheckIcon className="h-2.5 w-2.5" /> Dernier choix
                      </div>
                    )}

                    {/* Hotkey */}
                    <span className="absolute top-3 left-3 inline-flex h-5 w-5 items-center justify-center rounded-md border border-border/60 bg-background/90 text-[10px] font-bold text-muted-foreground group-hover/card:text-foreground">
                      {m.hotkey}
                    </span>

                    {/* Preview */}
                    <div className="mt-5 mb-4 h-28 rounded-xl border border-border/40 bg-gradient-to-br from-muted/60 to-muted/20 overflow-hidden">
                      <m.preview />
                    </div>

                    {/* Title row */}
                    <div className="flex items-start gap-2">
                      <div className={`flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${m.gradient} shadow-md text-white shrink-0`}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-bold leading-tight">{m.title}</h3>
                        <p className={`text-[11px] font-medium ${m.accent}`}>{m.tagline}</p>
                      </div>
                    </div>

                    {/* Bullets */}
                    <ul className="mt-3 space-y-1.5">
                      {m.bullets.map((b) => (
                        <li key={b} className="flex items-start gap-2 text-[11px] text-foreground/80">
                          <CheckIcon className={`mt-0.5 h-3 w-3 flex-shrink-0 ${m.accent}`} />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>

                    {/* Footer */}
                    <div className="mt-4 flex items-center justify-between rounded-lg border border-dashed border-border/50 bg-muted/40 px-2.5 py-1.5">
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground/80">Usage</span>
                      <span className="text-[10px] font-medium text-foreground/80 truncate">{m.useCase}</span>
                    </div>

                    <div className={`mt-3 flex items-center justify-between text-xs font-semibold ${m.accent}`}>
                      <span>Lancer</span>
                      <motion.span
                        animate={isHovered ? { x: [0, 3, 0] } : {}}
                        transition={{ duration: 1, repeat: Infinity, ease: "easeInOut" }}
                        className="inline-flex"
                      >
                        <ArrowRightIcon className="h-3.5 w-3.5" />
                      </motion.span>
                    </div>
                  </motion.button>
                );
              })}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end px-6 sm:px-8 py-4 border-t border-border/50 bg-muted/30">
              <Button variant="ghost" size="sm" className="text-xs" onClick={onClose}>
                Annuler
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Read the last chosen mode. Kept for the "Dernier choix" badge highlight. */
export function getLastStudyMode(): StudyMode | null {
  if (typeof window === "undefined") return null;
  const v = window.localStorage.getItem(STORAGE_KEY);
  return v === "card" || v === "studio" || v === "slider" ? v : null;
}
