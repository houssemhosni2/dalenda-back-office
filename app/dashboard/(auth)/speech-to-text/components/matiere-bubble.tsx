"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  GraduationCapIcon,
  PlusIcon,
  XIcon,
  CheckIcon,
  SparklesIcon,
  LightbulbIcon,
} from "lucide-react";
import { Input } from "@/components/ui/input";

// ─── Stable color palette — colour-by-hash so a matière always picks the
//    same chip colour across re-renders / restarts.
//    18 distinct gradients, slim utility list with both dot+chip variants.

// `grad` is intentionally a "from-X to-X" pair (same colour) — every consumer
// uses it inside a `bg-gradient-to-X ${color.grad}` template, so keeping the
// shape lets us flatten visually without having to refactor every call site.
// `active` is now a solid bg + white text.
const PALETTE = [
  { id: "blue",    grad: "from-blue-600 to-blue-600",       chip: "bg-blue-500/12 text-blue-700 dark:text-blue-300 border-blue-500/30",       active: "bg-blue-600 text-white border-transparent" },
  { id: "violet",  grad: "from-violet-600 to-violet-600",   chip: "bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/30", active: "bg-violet-600 text-white border-transparent" },
  { id: "emerald", grad: "from-emerald-600 to-emerald-600", chip: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30", active: "bg-emerald-600 text-white border-transparent" },
  { id: "amber",   grad: "from-amber-600 to-amber-600",     chip: "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30",     active: "bg-amber-600 text-white border-transparent" },
  { id: "rose",    grad: "from-rose-600 to-rose-600",       chip: "bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30",         active: "bg-rose-600 text-white border-transparent" },
  { id: "indigo",  grad: "from-indigo-600 to-indigo-600",   chip: "bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/30", active: "bg-indigo-600 text-white border-transparent" },
  { id: "cyan",    grad: "from-cyan-600 to-cyan-600",       chip: "bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border-cyan-500/30",         active: "bg-cyan-600 text-white border-transparent" },
  { id: "fuchsia", grad: "from-fuchsia-600 to-fuchsia-600", chip: "bg-fuchsia-500/12 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-500/30", active: "bg-fuchsia-600 text-white border-transparent" },
];

function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h * 31 + s.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function colorForMatiere(label: string) {
  const idx = hashString(label.toLowerCase().trim()) % PALETTE.length;
  return PALETTE[idx];
}

// ─── Smart suggestion — heuristic: if any existing matière name appears in
//    the subject, suggest it (e.g. subject "Cours Cloud" + existing "Informatique"
//    won't match, but subject "Algèbre Chap 3" + existing "Mathématiques" might
//    match via the "math" keyword if hosted in label).

const SUBJECT_HINTS: { keywords: string[]; suggest: string }[] = [
  { keywords: ["cloud", "docker", "kubernetes", "devops", "api", "react", "javascript", "python", "code"], suggest: "Informatique" },
  { keywords: ["algèb", "calcul", "équation", "fonction", "intégr", "dérivée", "matrice"], suggest: "Mathématiques" },
  { keywords: ["physique", "newton", "énergie", "mécanique", "thermo", "électr"], suggest: "Physique" },
  { keywords: ["chimie", "réaction", "molécule", "atome", "ph", "acide", "base"], suggest: "Chimie" },
  { keywords: ["bio", "cellule", "adn", "gène", "anatomie", "physiol"], suggest: "Biologie" },
  { keywords: ["histoire", "guerre", "révolution", "antiqu", "moyen âge"], suggest: "Histoire" },
  { keywords: ["philos", "kant", "descartes", "morale", "métaphys"], suggest: "Philosophie" },
  { keywords: ["droit", "code civil", "jurisprudence", "tribunal"], suggest: "Droit" },
  { keywords: ["médec", "patho", "diagnos", "patient", "sympt"], suggest: "Médecine" },
  { keywords: ["psycho", "freud", "comportem", "cognit"], suggest: "Psychologie" },
  { keywords: ["économ", "marché", "inflation", "pib", "macro", "micro"], suggest: "Économie" },
];

function smartSuggestFromSubject(subject: string, existing: string[]): string | null {
  if (!subject.trim()) return null;
  const haystack = subject.toLowerCase();

  // 1. Existing matière directly named in the subject
  for (const m of existing) {
    if (haystack.includes(m.toLowerCase())) return m;
  }
  // 2. Keyword-based hint to a known matière the user already has
  for (const hint of SUBJECT_HINTS) {
    if (hint.keywords.some((k) => haystack.includes(k))) {
      const match = existing.find((m) => m.toLowerCase() === hint.suggest.toLowerCase());
      if (match) return match;
      return hint.suggest; // suggest creating it
    }
  }
  return null;
}

// ─── Component ───────────────────────────────────────────────────────────────

export interface MatiereBubbleProps {
  /** Currently selected matière (free text). Empty string = none yet. */
  value: string;
  onChange: (matiere: string) => void;
  /** Names of matières already used by the user — surfaced as reusable chips. */
  existingMatieres: string[];
  /** Counts per existing matière — shown as a small badge on each chip. */
  counts?: Record<string, number>;
  /** Current subject text — used for smart suggestion. */
  currentSubject?: string;
}

export function MatiereBubble({
  value,
  onChange,
  existingMatieres,
  counts = {},
  currentSubject,
}: MatiereBubbleProps) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Focus input on add toggle
  useEffect(() => {
    if (adding) inputRef.current?.focus();
  }, [adding]);

  const suggestion = useMemo(
    () => smartSuggestFromSubject(currentSubject ?? "", existingMatieres),
    [currentSubject, existingMatieres]
  );

  // Filter chips to skip ones currently active (active is rendered separately above)
  const sortedExisting = useMemo(() => {
    return [...existingMatieres].sort((a, b) => {
      const ca = counts[a] ?? 0;
      const cb = counts[b] ?? 0;
      if (ca !== cb) return cb - ca;
      return a.localeCompare(b, "fr");
    });
  }, [existingMatieres, counts]);

  const commitDraft = () => {
    const v = draft.trim();
    if (!v) {
      setAdding(false);
      return;
    }
    // Normalise: if matches an existing entry case-insensitively, reuse the existing label
    const existing = existingMatieres.find((m) => m.toLowerCase() === v.toLowerCase());
    onChange(existing ?? v);
    setDraft("");
    setAdding(false);
  };

  const acceptSuggestion = () => {
    if (suggestion) onChange(suggestion);
  };

  const activeColor = value ? colorForMatiere(value) : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -6, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -4, scale: 0.98 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="mt-3 relative"
    >
      {/* Speech bubble pointer */}
      <div className="absolute -top-2 left-8 w-4 h-4 rotate-45 bg-gradient-to-br from-violet-500/25 via-fuchsia-500/15 to-pink-500/15 border-l border-t border-violet-500/30" />

      <div className="relative rounded-2xl border-2 border-violet-500/30 bg-gradient-to-br from-violet-500/8 via-fuchsia-500/5 to-pink-500/5 p-4 shadow-lg">
        {/* Header */}
        <div className="flex items-start gap-2.5 mb-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-pink-500 text-white shadow-md flex-shrink-0">
            <GraduationCapIcon className="h-4 w-4" />
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold leading-tight">Classer dans une matière</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Choisis une matière existante ou crée-en une nouvelle (ex&nbsp;: <span className="font-semibold">Informatique</span>, <span className="font-semibold">Mathématiques</span>) — ça te permet de regrouper plusieurs cours pour les réviser ensemble.
            </p>
          </div>
        </div>

        {/* Currently selected matière */}
        <AnimatePresence>
          {value && activeColor && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="mb-3"
            >
              <div className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-bold shadow-md ${activeColor.active}`}>
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20">
                  <CheckIcon className="h-3 w-3" />
                </span>
                {value}
                <button
                  type="button"
                  onClick={() => onChange("")}
                  className="ml-1 hover:bg-white/20 rounded-full p-0.5 transition-colors"
                  aria-label="Effacer la matière"
                  title="Effacer la matière"
                >
                  <XIcon className="h-3 w-3" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Smart suggestion */}
        <AnimatePresence>
          {!value && suggestion && (
            <motion.button
              type="button"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              onClick={acceptSuggestion}
              className="mb-3 group/suggest flex items-center gap-2 w-full rounded-xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-orange-500/5 to-amber-500/10 px-3 py-2 text-left hover:shadow-md transition-all hover:scale-[1.01]"
            >
              <SparklesIcon className="h-4 w-4 text-amber-500 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-300">
                  Suggéré
                </p>
                <p className="text-xs">
                  D&apos;après ton sujet, ce cours pourrait aller dans{" "}
                  <span className="font-bold text-amber-700 dark:text-amber-300">{suggestion}</span>
                </p>
              </div>
              <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-300 group-hover/suggest:underline underline-offset-2">
                Utiliser ↩
              </span>
            </motion.button>
          )}
        </AnimatePresence>

        {/* Existing matières (chips) */}
        {sortedExisting.length > 0 && (
          <div className="mb-3">
            <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground/80 mb-1.5">
              Mes matières
            </p>
            <div className="flex flex-wrap gap-1.5">
              {sortedExisting.map((m) => {
                const c = colorForMatiere(m);
                const isActive = value === m;
                const count = counts[m] ?? 0;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onChange(isActive ? "" : m)}
                    className={`group/chip inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium transition-all hover:scale-105 ${
                      isActive ? c.active + " shadow-sm" : c.chip + " hover:shadow-sm"
                    }`}
                  >
                    <span>{m}</span>
                    {count > 0 && (
                      <span className={`text-[9px] tabular-nums rounded-full px-1 ${
                        isActive ? "bg-white/25" : "bg-background/60"
                      }`}>
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Add new matière */}
        <div>
          <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground/80 mb-1.5">
            Nouvelle matière
          </p>
          <AnimatePresence mode="wait">
            {!adding ? (
              <motion.button
                key="add-button"
                type="button"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setAdding(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-border/70 bg-background hover:bg-muted/40 px-2.5 py-1 text-[12px] font-medium text-muted-foreground hover:text-foreground transition-all"
              >
                <PlusIcon className="h-3 w-3" />
                Créer une nouvelle matière
              </motion.button>
            ) : (
              <motion.div
                key="add-input"
                initial={{ opacity: 0, x: -4 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -4 }}
                className="flex items-center gap-2"
              >
                <Input
                  ref={inputRef}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      commitDraft();
                    } else if (e.key === "Escape") {
                      setAdding(false);
                      setDraft("");
                    }
                  }}
                  placeholder="Ex : Informatique, Mathématiques, Histoire…"
                  className="h-8 text-xs flex-1"
                />
                <button
                  type="button"
                  onClick={commitDraft}
                  disabled={!draft.trim()}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-gradient-to-br from-violet-500 via-fuchsia-500 to-pink-500 text-white disabled:opacity-40 hover:opacity-90 transition-opacity"
                >
                  <CheckIcon className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => { setAdding(false); setDraft(""); }}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted/50 transition-colors"
                >
                  <XIcon className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Skip option */}
        {!value && !adding && sortedExisting.length === 0 && (
          <div className="mt-3 flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <LightbulbIcon className="h-3 w-3 text-amber-500" />
            <span>
              Optionnel — tu peux commencer sans matière, l&apos;enregistrement ira dans
              {" "}<span className="font-semibold">Sans matière</span>.
            </span>
          </div>
        )}
      </div>
    </motion.div>
  );
}
