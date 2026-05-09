"use client";

/**
 * evaluation-modes.tsx
 *
 * "Centre d'évaluation" — six ways for a student to test their knowledge of
 * a recorded course:
 *   1. Examen blanc complet (paper)
 *   2. Mode "examen surveillé" (timer + locked navigation)
 *   3. Quiz adaptatif (Bientôt)
 *   4. Oral blanc (Bientôt)
 *   5. Phrases à trous (cloze deletion)
 *   6. Vrai/Faux argumenté
 *
 * Mock content is derived from the SubjectProfile of the recording so each
 * discipline gets exam-shaped content that matches its style (formulas in
 * math, cases in medicine/law, etc.).
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  XIcon,
  ArrowLeftIcon,
  ClipboardCheckIcon,
  ShieldCheckIcon,
  TrendingUpIcon,
  LayersIcon,
  CheckCircle2Icon,
  XCircleIcon,
  CheckIcon,
  ClockIcon,
  ChevronRightIcon,
  ChevronDownIcon,
  TimerIcon,
  AwardIcon,
  LightbulbIcon,
  AlertTriangleIcon,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { getSubjectProfile, type SubjectProfile } from "./subject-content";

// ─── Types ────────────────────────────────────────────────────────────────────

export type EvalMode =
  | "exam_paper"          // Examen blanc complet
  | "exam_proctored"      // Examen surveillé
  | "adaptive_quiz"       // Quiz adaptatif
  | "true_false";         // Vrai/Faux argumenté

export interface EvalTarget {
  id: string;
  subject?: string;
  language: string;
  duration: string;
  date: string;
  text: string;
  courseSubjectId?: string;
  courseSubjectLabel?: string;
}

interface ExamMcqQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  points: number;
  explanation: string;
}

interface ExamShortQuestion {
  id: string;
  prompt: string;
  expected: string;
  rubric: string[];          // grading criteria as bullet points
  points: number;
}

interface ExamLongQuestion {
  id: string;
  prompt: string;
  rubric: string[];
  points: number;
  /** A model answer the student can reveal after submitting. */
  modelAnswer: string;
}

interface ExamPaper {
  totalPoints: number;
  durationMin: number;
  sectionA: { title: string; points: number; questions: ExamMcqQuestion[] };
  sectionB: { title: string; points: number; questions: ExamShortQuestion[] };
  sectionC: { title: string; points: number; question: ExamLongQuestion };
}

interface TrueFalseItem {
  id: string;
  statement: string;
  isTrue: boolean;
  justification: string;     // shown after answer
}

// ─── Mock generators (derive from SubjectProfile) ─────────────────────────────

function generateExamPaper(profile: SubjectProfile): ExamPaper {
  // Section A — QCM (5 questions @ 2 pts = 10 pts)
  const mcq: ExamMcqQuestion[] = profile.quiz.slice(0, 5).map((q) => ({
    id: q.id,
    prompt: q.question,
    options: q.options,
    correctIndex: q.correctIndex,
    points: 2,
    explanation: q.explanation,
  }));
  // If fewer than 5 quiz items, pad with derived ones
  while (mcq.length < 5 && profile.quiz.length > 0) {
    const src = profile.quiz[mcq.length % profile.quiz.length];
    mcq.push({ id: `${src.id}-bis`, prompt: src.question, options: src.options, correctIndex: src.correctIndex, points: 2, explanation: src.explanation });
  }

  // Section B — Questions de cours (3 questions @ 2 pts = 6 pts)
  // Derived from concepts (preferred) → fallback summaryBullets
  const concepts = profile.specialized.concepts ?? [];
  const shortBase: { prompt: string; expected: string; rubric: string[] }[] = [];
  if (concepts.length >= 3) {
    concepts.slice(0, 3).forEach((c) => {
      shortBase.push({
        prompt: `Définissez précisément : ${c.term}.`,
        expected: c.definition,
        rubric: ["Définition exacte", "Au moins 1 exemple ou cas d'usage", "Vocabulaire précis"],
      });
    });
  } else {
    profile.summaryBullets.slice(0, 3).forEach((s) => {
      shortBase.push({
        prompt: `Expliquez en quelques lignes : ${s.title}.`,
        expected: s.content,
        rubric: ["Idée centrale identifiée", "Notions du cours utilisées", "Reformulation personnelle"],
      });
    });
  }
  const short: ExamShortQuestion[] = shortBase.map((s, i) => ({
    id: `short-${i}`,
    prompt: s.prompt,
    expected: s.expected,
    rubric: s.rubric,
    points: 2,
  }));
  while (short.length < 3) {
    short.push({ id: `short-fill-${short.length}`, prompt: "Reformulez avec vos mots un point clé du cours.", expected: profile.summaryBullets[0]?.content ?? "", rubric: ["Idée du cours présente", "Vocabulaire propre"], points: 2 });
  }

  // Section C — Application / dissertation (1 question @ 4 pts)
  const longPrompt = pickLongPrompt(profile);
  const long: ExamLongQuestion = {
    id: "long-1",
    prompt: longPrompt.prompt,
    rubric: longPrompt.rubric,
    points: 4,
    modelAnswer: longPrompt.modelAnswer,
  };

  return {
    totalPoints: 20,
    durationMin: 45,
    sectionA: { title: "Section A — QCM", points: 10, questions: mcq },
    sectionB: { title: "Section B — Questions de cours", points: 6, questions: short },
    sectionC: { title: "Section C — Application", points: 4, question: long },
  };
}

function pickLongPrompt(profile: SubjectProfile): { prompt: string; rubric: string[]; modelAnswer: string } {
  const id = profile.id;
  // Discipline-flavoured prompts
  const presets: Record<string, { prompt: string; rubric: string[]; modelAnswer: string }> = {
    math:        { prompt: "Démontrez le théorème central du chapitre, puis appliquez-le à un cas concret.",
                   rubric: ["Hypothèses énoncées", "Étapes logiques justifiées", "Application correcte", "Conclusion"],
                   modelAnswer: "On rappelle l'énoncé… on prouve par récurrence/contraposition/etc… on conclut par une application au cas particulier x = 2." },
    physics:     { prompt: "Énoncez la loi étudiée, vérifiez son homogénéité dimensionnelle puis appliquez-la à un cas numérique.",
                   rubric: ["Énoncé exact", "Analyse dimensionnelle", "Application numérique avec unités", "Discussion physique"],
                   modelAnswer: "F = m·a · [F]=kg·m·s⁻²=N · pour m=2kg et a=3m/s², F=6N. Discussion : la force croît linéairement avec a." },
    chemistry:   { prompt: "Écrivez l'équation bilan de la réaction, le mécanisme étape par étape, et identifiez le réactif limitant.",
                   rubric: ["Équation équilibrée", "Mécanisme détaillé", "Calcul de quantités de matière", "Justification du réactif limitant"],
                   modelAnswer: "Équation : … · Mécanisme : addition nucléophile en deux étapes · Réactif limitant : celui dont n est minimal en mol." },
    biology:     { prompt: "Décrivez le mécanisme étudié, ses étapes, et la régulation associée.",
                   rubric: ["Étapes ordonnées", "Acteurs moléculaires nommés", "Boucle de régulation décrite"],
                   modelAnswer: "1) Initiation → 2) Élongation → 3) Terminaison · Régulation par rétro-inhibition du produit final." },
    informatics: { prompt: "Concevez l'architecture d'un système qui répond à un cas d'usage donné, en justifiant vos choix techniques.",
                   rubric: ["Diagramme clair", "Choix justifiés", "Trade-offs identifiés", "Sécurité considérée"],
                   modelAnswer: "API Gateway → microservices (auth, billing, notif) · message broker pour les events · justification : scaling indép., résilience." },
    history:     { prompt: "Dans une dissertation structurée (intro/2 parties/conclusion), discutez les causes et conséquences de l'événement étudié.",
                   rubric: ["Plan annoncé", "Faits datés et précis", "Argumentation équilibrée", "Conclusion ouverte"],
                   modelAnswer: "I. Causes profondes (économiques, sociales) · II. Causes immédiates et conséquences · Conclusion : impact long terme." },
    philosophy:  { prompt: "Disserte sur la notion étudiée en présentant deux thèses opposées avant de proposer ta synthèse.",
                   rubric: ["Problématisation", "Deux thèses argumentées", "Citations à l'appui", "Synthèse personnelle"],
                   modelAnswer: "Thèse A (Descartes) : … · Thèse B (Hume) : … · Synthèse : la conscience est à la fois … et …" },
    literature:  { prompt: "Analysez l'extrait du point de vue stylistique et thématique.",
                   rubric: ["Repérage de figures de style", "Thèmes identifiés", "Lien avec le mouvement littéraire", "Citation précise"],
                   modelAnswer: "L'auteur emploie le style indirect libre… le thème de l'ennui… caractéristique du réalisme flaubertien." },
    languages:   { prompt: "Rédigez un texte de 150 mots dans la langue cible sur le thème étudié.",
                   rubric: ["Vocabulaire varié et précis", "Grammaire correcte (>80%)", "Cohérence du texte", "Connecteurs logiques"],
                   modelAnswer: "Last week, I had a meeting with our supplier… (150 mots structurés autour du thème)." },
    arts:        { prompt: "Analysez l'œuvre étudiée selon la grille : description / contexte / interprétation.",
                   rubric: ["Description précise", "Contextualisation historique", "Interprétation argumentée"],
                   modelAnswer: "Description : composition centrée… · Contexte : crise de 1907… · Interprétation : rupture avec la perspective." },
    economy:     { prompt: "Analysez le mécanisme économique étudié, illustrez avec un graphique annoté et discutez ses limites.",
                   rubric: ["Mécanisme clair", "Graphique pertinent", "Données chiffrées récentes", "Limites identifiées"],
                   modelAnswer: "Le mécanisme de l'offre/demande… graphique avec courbes croisées… chiffres 2024… limites : externalités." },
    medicine:    { prompt: "Présentez la prise en charge complète de la pathologie : diagnostic, examens, traitement, surveillance.",
                   rubric: ["Démarche diagnostique structurée", "Examens hiérarchisés", "Traitement avec posologie", "Surveillance précisée"],
                   modelAnswer: "Diagnostic : critères + diagnostic différentiel · Examens : ECG/biologie · Tt : 1ère intention + alternatives · Surveillance : clinique J1/J7." },
    law:         { prompt: "Résolvez le cas pratique en suivant la méthode : faits → qualification juridique → règle → solution motivée.",
                   rubric: ["Faits résumés sans paraphrase", "Qualification précise", "Article(s) pertinent(s) cités", "Solution argumentée"],
                   modelAnswer: "Faits : … · Qualification : RC délictuelle · Règle : Art. 1240 C. civ. · Solution : oui, la victime peut agir car les 3 conditions sont réunies." },
    psychology:  { prompt: "Présentez la théorie étudiée puis appliquez-la à une vignette clinique.",
                   rubric: ["Théorie correctement exposée", "Auteur(s) cité(s)", "Application au cas pertinente", "Limites discutées"],
                   modelAnswer: "Théorie de l'attachement (Bowlby) · application : enfant 4 ans avec attachement insecure → manifestations · limites : critique culturelle." },
  };
  return presets[id] ?? {
    prompt: "Synthétisez les enseignements clés du cours dans un texte argumenté de 300 mots.",
    rubric: ["Idées du cours présentes", "Structure (intro/dvpt/conclusion)", "Vocabulaire technique correct", "Esprit critique"],
    modelAnswer: "Le cours a abordé trois axes majeurs… (300 mots structurés).",
  };
}

function generateTrueFalseItems(profile: SubjectProfile): TrueFalseItem[] {
  const items: TrueFalseItem[] = [];
  // Build from summary bullets (true) + inverted statements (false)
  profile.summaryBullets.forEach((s, i) => {
    if (i % 2 === 0) {
      items.push({
        id: `tf-${i}-true`,
        statement: s.content,
        isTrue: true,
        justification: `Vrai. C'est exactement ce qui a été présenté dans le cours sous le point « ${s.title} ».`,
      });
    } else {
      // Inversion légère pour générer un faux (mock)
      const inverted = invertStatement(s.content);
      items.push({
        id: `tf-${i}-false`,
        statement: inverted,
        isTrue: false,
        justification: `Faux. La réalité du cours est : « ${s.content} »`,
      });
    }
  });
  // Add quiz-based True items (the explanations are usually correct facts)
  profile.quiz.slice(0, 4).forEach((q, i) => {
    items.push({
      id: `tf-q-${i}`,
      statement: q.explanation,
      isTrue: true,
      justification: `Vrai. ${q.explanation}`,
    });
  });
  // Need at least one false from quiz: use a wrong option as a fake statement
  if (profile.quiz.length > 0) {
    const q = profile.quiz[0];
    const wrong = q.options.find((_, i) => i !== q.correctIndex) ?? "";
    if (wrong) {
      items.push({
        id: `tf-q-false`,
        statement: `${q.question.replace(/\?$/, "")} → ${wrong}.`,
        isTrue: false,
        justification: `Faux. La bonne réponse est : « ${q.options[q.correctIndex]} ». ${q.explanation}`,
      });
    }
  }
  return items.slice(0, 10);
}

function invertStatement(text: string): string {
  // Heuristics — best-effort negation/inversion for demo purposes.
  if (/\bn['e ]?est\b|\bne sont\b|\bne pas\b|\bjamais\b/i.test(text)) {
    return text.replace(/\bn['e ]?est\b/i, "est").replace(/\bne sont\b/i, "sont").replace(/\bne pas\b/i, "").replace(/\bjamais\b/i, "toujours").trim();
  }
  if (/\btoujours\b/i.test(text)) return text.replace(/\btoujours\b/i, "jamais");
  if (/\baugmente\b/i.test(text)) return text.replace(/\baugmente\b/i, "diminue");
  if (/\bdiminue\b/i.test(text)) return text.replace(/\bdiminue\b/i, "augmente");
  // Fallback: prefix with "Il est faux que" softened — but we want false-flavored statement
  return `Contrairement au cours, ${text.charAt(0).toLowerCase() + text.slice(1)}`;
}

// ─── Picker UI ────────────────────────────────────────────────────────────────

type ModeDecoration = "paper" | "radar" | "chart" | "checkx";

interface ModeDef {
  id: EvalMode;
  title: string;
  tagline: string;
  description: string;
  icon: LucideIcon;
  duration: string;
  difficulty: "Light" | "Standard" | "Intense";
  gradient: string;
  ringColor: string;
  glowColor: string;
  accent: string;
  decoration: ModeDecoration;
  comingSoon?: boolean;
}

const EVAL_MODES: ModeDef[] = [
  {
    id: "exam_paper",
    title: "Examen blanc",
    tagline: "Sujet complet noté sur 20",
    description: "QCM + questions de cours + application. Barème visible, corrigé après soumission.",
    icon: ClipboardCheckIcon,
    duration: "≈ 45 min",
    difficulty: "Standard",
    // Ambre — ambiance "papier officiel"
    gradient: "from-amber-400 via-orange-500 to-amber-600",
    ringColor: "ring-amber-500/40",
    glowColor: "from-amber-500/20 via-orange-500/10 to-transparent",
    accent: "text-amber-700 dark:text-amber-300",
    decoration: "paper",
  },
  {
    id: "exam_proctored",
    title: "Examen surveillé",
    tagline: "Mode chrono — comme en partiel",
    description: "Timer affiché, navigation verrouillée, pas de retour arrière. Score final + corrigé à la fin.",
    icon: ShieldCheckIcon,
    duration: "≈ 30 min",
    difficulty: "Intense",
    // Rose/rouge — urgence
    gradient: "from-rose-500 via-red-500 to-rose-700",
    ringColor: "ring-rose-500/40",
    glowColor: "from-rose-500/20 via-red-500/10 to-transparent",
    accent: "text-rose-700 dark:text-rose-300",
    decoration: "radar",
  },
  {
    id: "adaptive_quiz",
    title: "Quiz adaptatif",
    tagline: "Difficulté dynamique",
    description: "Le niveau monte si tu réussis, redescend si tu rates. Trouve ton vrai niveau.",
    icon: TrendingUpIcon,
    duration: "≈ 15 min",
    difficulty: "Standard",
    // Bleu/indigo — intelligence, croissance
    gradient: "from-sky-500 via-blue-500 to-indigo-600",
    ringColor: "ring-blue-500/40",
    glowColor: "from-blue-500/20 via-indigo-500/10 to-transparent",
    accent: "text-blue-700 dark:text-blue-300",
    decoration: "chart",
  },
  {
    id: "true_false",
    title: "Vrai / Faux argumenté",
    tagline: "10 affirmations à juger",
    description: "Chaque affirmation est vraie ou fausse selon le cours. Justification après chaque réponse.",
    icon: LayersIcon,
    duration: "≈ 8 min",
    difficulty: "Light",
    // Émeraude/teal — décision claire
    gradient: "from-emerald-400 via-teal-500 to-emerald-600",
    ringColor: "ring-emerald-500/40",
    glowColor: "from-emerald-500/20 via-teal-500/10 to-transparent",
    accent: "text-emerald-700 dark:text-emerald-300",
    decoration: "checkx",
  },
];

// ─── User-configurable durations ─────────────────────────────────────────────
//
// Each mode has a sensible default + a curated set of presets, but the
// student can pick anything they want (or "Sans limite"). Choices are
// persisted per mode in localStorage so the picker remembers next time.

interface DurationPresetEntry {
  minutes: number;
  /** A short label that adds personality so the choice feels less abstract. */
  label: string;
  /** Tiny emoji that hints the intensity. */
  emoji: string;
}

const DURATION_PRESETS: Record<EvalMode, DurationPresetEntry[]> = {
  exam_paper: [
    { minutes: 30,  label: "Express",  emoji: "⚡" },
    { minutes: 45,  label: "Standard", emoji: "🎯" },
    { minutes: 60,  label: "Long",     emoji: "📚" },
    { minutes: 90,  label: "Marathon", emoji: "💪" },
    { minutes: 120, label: "XL",       emoji: "🔥" },
  ],
  exam_proctored: [
    { minutes: 15, label: "Sprint",   emoji: "⚡" },
    { minutes: 30, label: "Standard", emoji: "🎯" },
    { minutes: 45, label: "Long",     emoji: "📚" },
    { minutes: 60, label: "Marathon", emoji: "🔥" },
  ],
  adaptive_quiz: [
    { minutes: 5,  label: "Flash",    emoji: "⚡" },
    { minutes: 10, label: "Rapide",   emoji: "🎯" },
    { minutes: 15, label: "Standard", emoji: "📚" },
    { minutes: 30, label: "Approfondi", emoji: "💪" },
  ],
  true_false: [
    { minutes: 3,  label: "Éclair",   emoji: "⚡" },
    { minutes: 5,  label: "Rapide",   emoji: "🎯" },
    { minutes: 8,  label: "Standard", emoji: "📚" },
    { minutes: 12, label: "Posé",     emoji: "💪" },
  ],
};

/** Defaults match the original card values (the 2nd preset). */
const DEFAULT_DURATION: Record<EvalMode, number> = {
  exam_paper: 45,
  exam_proctored: 30,
  adaptive_quiz: 15,
  true_false: 8,
};

const SLIDER_RANGE: Record<EvalMode, { min: number; max: number; step: number }> = {
  exam_paper:     { min: 10, max: 180, step: 5 },
  exam_proctored: { min: 5,  max: 120, step: 5 },
  adaptive_quiz:  { min: 2,  max: 60,  step: 1 },
  true_false:     { min: 1,  max: 30,  step: 1 },
};

const DURATIONS_STORAGE_KEY = "jaido:stt:eval:durations:v1";

/** A stored duration is either minutes (number) or null = "Sans limite". */
type StoredDuration = number | null;

function readStoredDurations(): Partial<Record<EvalMode, StoredDuration>> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(DURATIONS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeStoredDurations(map: Partial<Record<EvalMode, StoredDuration>>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DURATIONS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    /* ignore quota errors */
  }
}

function formatDuration(value: StoredDuration): string {
  if (value === null) return "Sans limite";
  if (value < 60) return `≈ ${value} min`;
  const h = Math.floor(value / 60);
  const m = value % 60;
  return m === 0 ? `≈ ${h}h` : `≈ ${h}h${m.toString().padStart(2, "0")}`;
}

// ─── Per-mode header decorations ────────────────────────────────────────────
//
// Each card gets a small, in-character animation that hints at what the mode
// does without needing to read the description first.

// ─── Duration picker (glass pill + popover) ─────────────────────────────────

function DurationPickerTrigger({
  mode,
  active,
  gradient,
  accent,
  onChange,
}: {
  mode: EvalMode;
  active: StoredDuration;
  gradient: string;
  accent: string;
  onChange: (value: StoredDuration) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<number>(active ?? DEFAULT_DURATION[mode]);

  // Sync draft when the popover opens or `active` changes externally.
  useEffect(() => {
    if (open) setDraft(active === null ? DEFAULT_DURATION[mode] : active);
  }, [open, active, mode]);

  const presets = DURATION_PRESETS[mode];
  const range = SLIDER_RANGE[mode];
  const isUnlimited = active === null;
  const matchedPreset = presets.find((p) => p.minutes === active)?.label;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          onClick={(e) => e.stopPropagation()}
          className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full border border-white/30 bg-white/20 backdrop-blur-md px-2 py-0.5 text-[10px] font-bold text-white shadow-sm hover:bg-white/30 hover:scale-105 transition-all cursor-pointer"
          title="Cliquer pour ajuster la durée"
        >
          {isUnlimited ? <span className="text-[10px] leading-none">∞</span> : <ClockIcon className="h-2.5 w-2.5" />}
          {formatDuration(active)}
          <ChevronDownIcon className="h-2.5 w-2.5 opacity-80" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-72 p-0 overflow-hidden border-border/60"
        onClick={(e) => e.stopPropagation()}
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        {/* Header */}
        <div className={`relative bg-gradient-to-br ${gradient} px-4 py-3 text-white overflow-hidden`}>
          <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-white/20 blur-2xl" />
          <div className="relative flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/25 backdrop-blur-sm border border-white/30">
              <ClockIcon className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider opacity-90 leading-none">Chronomètre</p>
              <p className="text-base font-extrabold leading-tight tabular-nums">
                {isUnlimited ? "Sans limite" : `${active} min`}
                {matchedPreset && !isUnlimited && (
                  <span className="text-[11px] font-semibold opacity-85 ml-1.5">· {matchedPreset}</span>
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Presets */}
        <div className="p-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2">
            Preset rapide
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {presets.map((p) => {
              const isActive = !isUnlimited && active === p.minutes;
              return (
                <button
                  key={p.minutes}
                  type="button"
                  onClick={() => {
                    onChange(p.minutes);
                    setDraft(p.minutes);
                  }}
                  className={`inline-flex items-center justify-between gap-1.5 rounded-lg border px-2.5 py-1.5 text-left transition-all ${
                    isActive
                      ? `border-transparent bg-gradient-to-r ${gradient} text-white shadow-sm`
                      : "border-border/60 bg-muted/30 hover:bg-muted/60 hover:border-border"
                  }`}
                >
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold">
                    <span className="text-[12px] leading-none">{p.emoji}</span>
                    {p.label}
                  </span>
                  <span className={`text-[10px] font-bold tabular-nums ${isActive ? "text-white/90" : "text-muted-foreground"}`}>
                    {p.minutes}m
                  </span>
                </button>
              );
            })}
          </div>

          {/* Custom slider */}
          <div className="mt-3">
            <div className="flex items-end justify-between mb-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Personnalisé
              </p>
              <span className={`text-sm font-extrabold tabular-nums ${isUnlimited ? "text-muted-foreground" : accent}`}>
                {isUnlimited ? "—" : `${draft} min`}
              </span>
            </div>
            <input
              type="range"
              min={range.min}
              max={range.max}
              step={range.step}
              value={draft}
              onChange={(e) => {
                const v = parseInt(e.target.value, 10);
                setDraft(v);
                onChange(v);
              }}
              disabled={isUnlimited}
              className={`w-full cursor-pointer ${
                mode === "exam_paper" ? "accent-amber-500"
                : mode === "exam_proctored" ? "accent-rose-500"
                : mode === "adaptive_quiz" ? "accent-blue-500"
                : "accent-emerald-500"
              } ${isUnlimited ? "opacity-40" : ""}`}
            />
            <div className="flex justify-between text-[9px] text-muted-foreground tabular-nums mt-0.5">
              <span>{range.min}m</span>
              <span>{range.max}m</span>
            </div>
          </div>

          {/* Unlimited toggle */}
          <button
            type="button"
            onClick={() => onChange(isUnlimited ? draft : null)}
            className={`mt-3 w-full inline-flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left transition-all ${
              isUnlimited
                ? `border-transparent bg-gradient-to-r ${gradient} text-white shadow-sm`
                : "border-border/60 bg-muted/30 hover:bg-muted/60 hover:border-border"
            }`}
          >
            <span className={`flex h-7 w-7 items-center justify-center rounded-full ${isUnlimited ? "bg-white/25" : "bg-muted"}`}>
              <span className="text-base font-bold leading-none">∞</span>
            </span>
            <div className="flex-1">
              <p className="text-[11px] font-bold leading-tight">Sans limite</p>
              <p className={`text-[9px] mt-0.5 leading-tight ${isUnlimited ? "text-white/85" : "text-muted-foreground"}`}>
                À ton rythme — pas de chrono
              </p>
            </div>
            <span
              className={`relative h-4 w-7 rounded-full p-0.5 transition-colors flex-shrink-0 ${
                isUnlimited ? "bg-white/40" : "bg-muted-foreground/30"
              }`}
            >
              <motion.span
                animate={{ x: isUnlimited ? 12 : 0 }}
                transition={{ type: "spring", stiffness: 320, damping: 22 }}
                className="block h-3 w-3 rounded-full bg-white shadow-sm"
              />
            </span>
          </button>

          {/* Reset to default */}
          {(active !== DEFAULT_DURATION[mode] || isUnlimited) && (
            <button
              type="button"
              onClick={() => onChange(DEFAULT_DURATION[mode])}
              className="mt-2 w-full text-[10px] text-muted-foreground hover:text-foreground transition-colors"
            >
              Restaurer la valeur par défaut ({DEFAULT_DURATION[mode]} min)
            </button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function PaperDeco() {
  // 4 horizontal "page lines" that draw and erase — like flipping through an exam paper.
  return (
    <svg
      viewBox="0 0 200 100"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.35] mix-blend-screen"
    >
      {[24, 44, 64, 82].map((y, i) => (
        <motion.line
          key={i}
          x1="20"
          y1={y}
          x2="180"
          y2={y}
          stroke="white"
          strokeWidth="2"
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: [0, 1, 1, 0], opacity: [0, 0.9, 0.9, 0] }}
          transition={{ duration: 4, repeat: Infinity, delay: i * 0.35, ease: "easeInOut" }}
        />
      ))}
    </svg>
  );
}

function RadarDeco() {
  // Concentric pulsing rings — communicates "actively monitored" / chrono.
  return (
    <div className="pointer-events-none absolute right-6 top-1/2 -translate-y-1/2 h-12 w-12">
      {[0, 0.6, 1.2].map((delay, i) => (
        <motion.div
          key={i}
          initial={{ scale: 0.4, opacity: 0.7 }}
          animate={{ scale: [0.4, 1.6], opacity: [0.7, 0] }}
          transition={{ duration: 2, repeat: Infinity, delay, ease: "easeOut" }}
          className="absolute inset-0 rounded-full border-2 border-white/70"
        />
      ))}
      <div className="absolute inset-[34%] rounded-full bg-white shadow-lg" />
    </div>
  );
}

function ChartDeco() {
  // 5 vertical bars whose heights animate up/down — adaptive difficulty.
  const heights = [
    [40, 65, 30, 75, 50],
    [55, 35, 70, 40, 80],
    [30, 80, 45, 60, 35],
  ];
  return (
    <div className="pointer-events-none absolute right-5 bottom-2 flex items-end gap-1 h-12">
      {[0, 1, 2, 3, 4].map((i) => (
        <motion.div
          key={i}
          animate={{ height: [`${heights[0][i]}%`, `${heights[1][i]}%`, `${heights[2][i]}%`, `${heights[0][i]}%`] }}
          transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut", delay: i * 0.12 }}
          className="w-1.5 rounded-t-sm bg-white/70 shadow-sm"
          style={{ height: `${heights[0][i]}%` }}
        />
      ))}
    </div>
  );
}

function CheckXDeco() {
  // ✓ and ✗ alternating — the heart of vrai/faux.
  return (
    <div className="pointer-events-none absolute right-6 top-1/2 -translate-y-1/2 h-10 w-10">
      <motion.div
        animate={{ rotateY: [0, 180, 360], opacity: [1, 0.4, 1] }}
        transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
        className="relative h-full w-full"
        style={{ transformStyle: "preserve-3d" }}
      >
        <div
          className="absolute inset-0 flex items-center justify-center rounded-full bg-white/25 backdrop-blur-sm border border-white/40"
          style={{ backfaceVisibility: "hidden" }}
        >
          <CheckIcon className="h-5 w-5 text-white" strokeWidth={3.5} />
        </div>
        <div
          className="absolute inset-0 flex items-center justify-center rounded-full bg-white/25 backdrop-blur-sm border border-white/40"
          style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
        >
          <XIcon className="h-5 w-5 text-white" strokeWidth={3.5} />
        </div>
      </motion.div>
    </div>
  );
}

function ModeDecoration({ kind }: { kind: ModeDecoration }) {
  if (kind === "paper") return <PaperDeco />;
  if (kind === "radar") return <RadarDeco />;
  if (kind === "chart") return <ChartDeco />;
  if (kind === "checkx") return <CheckXDeco />;
  return null;
}

interface EvaluationPickerProps {
  open: boolean;
  target: EvalTarget | null;
  onClose: () => void;
  onChoose: (mode: EvalMode) => void;
}

export function EvaluationPicker({ open, target, onClose, onChoose }: EvaluationPickerProps) {
  // Per-mode user-chosen duration. `undefined` ⇒ default not yet overridden.
  const [durations, setDurations] = useState<Partial<Record<EvalMode, StoredDuration>>>({});
  // Hydrate from localStorage on first open so the previous choice persists.
  useEffect(() => {
    if (open) setDurations(readStoredDurations());
  }, [open]);

  const getActiveDuration = (mode: EvalMode): StoredDuration => {
    const stored = durations[mode];
    return stored === undefined ? DEFAULT_DURATION[mode] : stored;
  };

  const setDurationFor = (mode: EvalMode, value: StoredDuration) => {
    setDurations((prev) => {
      const next = { ...prev, [mode]: value };
      writeStoredDurations(next);
      return next;
    });
  };

  // Esc to close
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="eval-picker-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 backdrop-blur-sm p-4 py-8"
        >
          <motion.div
            key="eval-picker"
            initial={{ y: 18, scale: 0.96, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 12, scale: 0.96, opacity: 0 }}
            transition={{ type: "spring", stiffness: 280, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-5xl my-auto rounded-3xl border border-border/60 bg-background/95 supports-[backdrop-filter]:bg-background/85 backdrop-blur-xl shadow-2xl overflow-hidden"
          >
            {/* Top gradient accent */}
            <div className="absolute inset-x-0 top-0 h-1 bg-violet-500" />

            <button
              onClick={onClose}
              className="absolute top-4 right-4 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full border border-border/40 bg-background/80 text-muted-foreground hover:text-foreground hover:border-border transition-colors"
            >
              <XIcon className="h-4 w-4" />
            </button>

            {/* Header */}
            <div className="px-6 sm:px-8 pt-8 pb-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                <ClipboardCheckIcon className="h-3.5 w-3.5" />
                Centre d&apos;évaluation
              </div>
              <h2 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight">
                Comment veux-tu te tester sur{" "}
                <span className="text-amber-600">
                  {target?.subject || "ce cours"}
                </span>{" "}?
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground flex flex-wrap items-center gap-x-2">
                <LightbulbIcon className="h-3.5 w-3.5 text-amber-500 inline" />
                Choisis le format adapté à ton temps et ton objectif.
                {target?.courseSubjectLabel && (
                  <span className="text-foreground/70">·&nbsp;{target.courseSubjectLabel}</span>
                )}
              </p>
            </div>

            {/* Mode cards — "hero cards" with gradient header + floating icon */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 px-6 sm:px-8 pb-6">
              {EVAL_MODES.map((m, idx) => {
                const Icon = m.icon;
                const difficultyTone =
                  m.difficulty === "Light"
                    ? "text-emerald-600 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/30"
                    : m.difficulty === "Standard"
                    ? "text-amber-700 dark:text-amber-300 bg-amber-500/10 border-amber-500/30"
                    : "text-rose-700 dark:text-rose-300 bg-rose-500/10 border-rose-500/30";
                return (
                  <motion.div
                    key={m.id}
                    initial={{ y: 14, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.06 + idx * 0.05, type: "spring", stiffness: 240, damping: 22 }}
                    whileHover={!m.comingSoon ? { y: -6, scale: 1.015 } : {}}
                    whileTap={!m.comingSoon ? { scale: 0.98 } : {}}
                    role="button"
                    tabIndex={m.comingSoon ? -1 : 0}
                    aria-disabled={m.comingSoon}
                    onClick={() => !m.comingSoon && onChoose(m.id)}
                    onKeyDown={(e) => {
                      if (m.comingSoon) return;
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onChoose(m.id);
                      }
                    }}
                    className={`group/card relative flex flex-col overflow-hidden rounded-3xl border bg-card text-left transition-all focus-visible:outline-none focus-visible:ring-2 ${m.ringColor} ${
                      m.comingSoon
                        ? "border-dashed border-border/50 opacity-70 cursor-not-allowed"
                        : "border-border/60 hover:shadow-2xl hover:border-transparent cursor-pointer"
                    }`}
                  >
                    {/* Gradient header zone */}
                    <div className={`relative h-24 bg-gradient-to-br ${m.gradient} overflow-hidden`}>
                      {/* Decorative blobs */}
                      <motion.div
                        animate={{ scale: [1, 1.15, 1], x: [0, 6, 0] }}
                        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                        className="absolute -top-6 -right-6 h-24 w-24 rounded-full bg-white/25 blur-2xl"
                      />
                      <motion.div
                        animate={{ scale: [1, 1.2, 1], y: [0, -4, 0] }}
                        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 1.5 }}
                        className="absolute -bottom-8 -left-6 h-20 w-20 rounded-full bg-white/15 blur-2xl"
                      />
                      {/* Dot pattern */}
                      <div
                        className="absolute inset-0 opacity-15"
                        style={{
                          backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)",
                          backgroundSize: "14px 14px",
                        }}
                      />

                      {/* Mode-signature animation */}
                      <ModeDecoration kind={m.decoration} />

                      {/* Difficulty chip top-left (glass) */}
                      <div className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full border border-white/30 bg-white/20 backdrop-blur-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
                        {m.difficulty === "Intense" ? "🔥" : m.difficulty === "Light" ? "✨" : "⚡"} {m.difficulty}
                      </div>

                      {/* Duration stamp top-right (glass) — now clickable!
                          Click → opens the duration picker for this mode. */}
                      <DurationPickerTrigger
                        mode={m.id}
                        active={getActiveDuration(m.id)}
                        gradient={m.gradient}
                        accent={m.accent}
                        onChange={(v) => setDurationFor(m.id, v)}
                      />

                      {m.comingSoon && (
                        <div className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full border border-white/40 bg-white/30 backdrop-blur-md px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                          Bientôt
                        </div>
                      )}
                    </div>

                    {/* Floating icon — overlaps the header/body boundary */}
                    <motion.div
                      whileHover={!m.comingSoon ? { rotate: -8, scale: 1.06 } : {}}
                      transition={{ type: "spring", stiffness: 260, damping: 14 }}
                      className={`absolute top-[60px] left-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${m.gradient} shadow-xl ring-4 ring-card text-white z-10`}
                    >
                      <Icon className="h-6 w-6" />
                    </motion.div>

                    {/* Body */}
                    <div className="relative flex flex-col flex-1 px-5 pt-10 pb-5">
                      {/* Hover halo */}
                      <div
                        className={`pointer-events-none absolute inset-0 -z-0 bg-gradient-to-br ${m.glowColor} opacity-0 group-hover/card:opacity-100 transition-opacity duration-500`}
                      />

                      <div className="relative">
                        <h3 className="text-base font-bold leading-tight">{m.title}</h3>
                        <p className={`text-[11px] font-semibold mt-0.5 ${m.accent}`}>{m.tagline}</p>
                        <p className="text-[12px] text-foreground/70 mt-2.5 leading-relaxed line-clamp-3 min-h-[3.6em]">
                          {m.description}
                        </p>

                        {/* Difficulty chip in body (small) */}
                        <div className="mt-3 flex items-center gap-1.5">
                          <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${difficultyTone}`}>
                            {m.difficulty}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground tabular-nums">
                            <ClockIcon className="h-2.5 w-2.5" />
                            {formatDuration(getActiveDuration(m.id))}
                          </span>
                        </div>
                      </div>

                      {/* Full-width CTA */}
                      {!m.comingSoon ? (
                        <div
                          className={`relative mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r ${m.gradient} px-3 py-2.5 text-sm font-bold text-white shadow-md group-hover/card:shadow-lg transition-shadow`}
                        >
                          Lancer
                          <motion.span
                            animate={{ x: [0, 4, 0] }}
                            transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
                          >
                            <ChevronRightIcon className="h-4 w-4" />
                          </motion.span>
                        </div>
                      ) : (
                        <div className="relative mt-4 inline-flex items-center justify-center gap-2 rounded-xl border border-dashed border-border/60 bg-muted/40 px-3 py-2.5 text-xs font-semibold text-muted-foreground">
                          Disponible bientôt
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Footer hint */}
            <div className="border-t border-border/50 bg-muted/30 px-6 sm:px-8 py-3 flex items-center gap-2 text-[11px] text-muted-foreground">
              <LightbulbIcon className="h-3.5 w-3.5 text-amber-500 flex-shrink-0" />
              <span>
                Le contenu est généré à partir du cours enregistré.
                Ton score reste local — il sert juste à t&apos;auto-évaluer.
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ─── Shell (header / close) shared by all modes ───────────────────────────────

function EvalShell({
  title,
  subtitle,
  gradient,
  onClose,
  children,
  rightSlot,
}: {
  title: string;
  subtitle: string;
  gradient: string;
  onClose: () => void;
  children: React.ReactNode;
  rightSlot?: React.ReactNode;
}) {
  return (
    <motion.div
      key="eval-runner"
      initial={{ y: 18, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 18, opacity: 0 }}
      transition={{ type: "spring", stiffness: 280, damping: 26 }}
      className="fixed inset-0 z-50 m-2 sm:m-4 lg:m-6 rounded-2xl border border-border/60 bg-background shadow-2xl overflow-hidden flex flex-col"
      onClick={(e) => e.stopPropagation()}
    >
      <div className={`flex items-center gap-3 px-3 sm:px-5 py-3 border-b border-border/60 bg-gradient-to-r ${gradient}/10`}>
        <Button variant="ghost" size="sm" onClick={onClose} className="gap-1.5 h-8 -ml-1">
          <ArrowLeftIcon className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Quitter</span>
        </Button>
        <span className="text-muted-foreground/40 hidden sm:inline">·</span>
        <div className="min-w-0 flex-1">
          <h1 className="text-sm font-bold truncate">{title}</h1>
          <p className="text-[10px] text-muted-foreground truncate">{subtitle}</p>
        </div>
        {rightSlot}
        <Button size="sm" variant="ghost" onClick={onClose} className="h-8 w-8 p-0">
          <XIcon className="h-4 w-4" />
        </Button>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto">{children}</div>
    </motion.div>
  );
}

// ─── 1. EXAMEN BLANC ──────────────────────────────────────────────────────────

interface ExamSubmission {
  mcqAnswers: (number | null)[];
  shortAnswers: string[];
  longAnswer: string;
}

function blankSubmission(paper: ExamPaper): ExamSubmission {
  return {
    mcqAnswers: new Array(paper.sectionA.questions.length).fill(null),
    shortAnswers: new Array(paper.sectionB.questions.length).fill(""),
    longAnswer: "",
  };
}

interface ExamRunnerProps {
  target: EvalTarget;
  paper: ExamPaper;
  proctored?: boolean;          // disable navigation, show timer
  onClose: () => void;
}

function ExamenBlancMode({ target, paper, onClose, proctored = false }: ExamRunnerProps) {
  const [submission, setSubmission] = useState<ExamSubmission>(() => blankSubmission(paper));
  const [submitted, setSubmitted] = useState(false);
  const [showModel, setShowModel] = useState(false);
  // Proctored: timer + step-by-step
  const [stepIndex, setStepIndex] = useState(0); // 0 = section A, 1 = section B, 2 = section C
  const totalSteps = 3;
  const [secondsLeft, setSecondsLeft] = useState(paper.durationMin * 60);
  const tickRef = useRef<NodeJS.Timeout | null>(null);

  // Timer (proctored only)
  useEffect(() => {
    if (!proctored || submitted) return;
    tickRef.current = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          if (tickRef.current) clearInterval(tickRef.current);
          setSubmitted(true);
          toast.warning("Temps écoulé — soumission automatique");
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
    };
  }, [proctored, submitted]);

  // Scoring
  const scores = useMemo(() => {
    const a = paper.sectionA.questions.reduce((acc, q, i) => acc + (submission.mcqAnswers[i] === q.correctIndex ? q.points : 0), 0);
    // Heuristic for short/long: count words as a proxy for "answered" → graded 0.5*points if answered, 1*points if mentions key terms
    const b = paper.sectionB.questions.reduce((acc, q, i) => {
      const ans = submission.shortAnswers[i].toLowerCase();
      if (!ans.trim()) return acc;
      const expected = q.expected.toLowerCase();
      const keywords = expected.split(/\W+/).filter((w) => w.length > 5).slice(0, 5);
      const hits = keywords.filter((k) => ans.includes(k)).length;
      const ratio = keywords.length > 0 ? hits / keywords.length : 0.5;
      return acc + Math.round(q.points * Math.max(0.5, Math.min(1, 0.4 + ratio * 0.6)) * 10) / 10;
    }, 0);
    const longAns = submission.longAnswer.trim();
    const longWords = longAns.split(/\s+/).filter(Boolean).length;
    const c = !longAns ? 0 : longWords < 50 ? paper.sectionC.question.points * 0.4 : longWords < 150 ? paper.sectionC.question.points * 0.7 : paper.sectionC.question.points * 0.9;
    return { a, b, c, total: Math.round((a + b + c) * 10) / 10 };
  }, [submission, paper]);

  const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  const handleSubmit = () => {
    if (tickRef.current) clearInterval(tickRef.current);
    setSubmitted(true);
    toast.success(`Examen soumis — note ${scores.total}/${paper.totalPoints}`);
  };

  // Choose what to render: full paper (free) or step-by-step (proctored)
  const renderSection = (idx: number) => {
    if (idx === 0) return (
      <SectionA
        section={paper.sectionA}
        answers={submission.mcqAnswers}
        onChange={(qi, val) => setSubmission((s) => ({ ...s, mcqAnswers: s.mcqAnswers.map((a, i) => i === qi ? val : a) }))}
        readonly={submitted}
        proctored={proctored}
      />
    );
    if (idx === 1) return (
      <SectionB
        section={paper.sectionB}
        answers={submission.shortAnswers}
        onChange={(qi, val) => setSubmission((s) => ({ ...s, shortAnswers: s.shortAnswers.map((a, i) => i === qi ? val : a) }))}
        readonly={submitted}
        proctored={proctored}
      />
    );
    return (
      <SectionC
        section={paper.sectionC}
        answer={submission.longAnswer}
        onChange={(val) => setSubmission((s) => ({ ...s, longAnswer: val }))}
        readonly={submitted}
        showModel={submitted && showModel}
      />
    );
  };

  return (
    <EvalShell
      title={proctored ? "Examen surveillé" : "Examen blanc"}
      subtitle={`${target.subject ?? "Cours"}${target.courseSubjectLabel ? " · " + target.courseSubjectLabel : ""} · /${paper.totalPoints} pts`}
      gradient={proctored ? "from-rose-500 via-red-500 to-orange-600" : "from-amber-500 via-orange-500 to-red-500"}
      onClose={onClose}
      rightSlot={
        proctored && !submitted ? (
          <div className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border ${secondsLeft < 300 ? "border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-300" : "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-300"} px-2.5 py-1 text-xs font-mono font-bold`}>
            <TimerIcon className="h-3.5 w-3.5" />
            {fmtTime(secondsLeft)}
          </div>
        ) : null
      }
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-8 py-6 space-y-6">
        {/* Hero */}
        {!submitted && (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4">
            <div className="flex items-start gap-3">
              <span className="text-2xl">📝</span>
              <div className="flex-1 min-w-0">
                <h2 className="text-base font-bold">Sujet d&apos;examen</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Total : <strong>{paper.totalPoints} pts</strong> · Durée recommandée : <strong>{paper.durationMin} min</strong> · 3 sections
                </p>
                {proctored && (
                  <div className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-rose-500/30 bg-rose-500/5 px-2 py-1 text-[11px] text-rose-700 dark:text-rose-300">
                    <AlertTriangleIcon className="h-3 w-3" />
                    Mode surveillé : tu ne peux pas revenir aux questions précédentes.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Result banner (after submit) */}
        {submitted && <ResultBanner total={scores.total} max={paper.totalPoints} a={scores.a} b={scores.b} c={scores.c} paper={paper} />}

        {/* Body — proctored uses one step at a time, free shows all */}
        {proctored && !submitted ? (
          <>
            <div className="flex items-center justify-between">
              <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Étape {stepIndex + 1} / {totalSteps}
              </div>
              <div className="flex gap-1">
                {Array.from({ length: totalSteps }).map((_, i) => (
                  <span key={i} className={`h-1 w-10 rounded-full ${i <= stepIndex ? "bg-rose-500" : "bg-muted"}`} />
                ))}
              </div>
            </div>
            {renderSection(stepIndex)}
            <div className="flex items-center justify-end gap-2">
              {stepIndex < totalSteps - 1 ? (
                <Button onClick={() => setStepIndex((s) => s + 1)} className="gap-1.5 bg-rose-600 hover:opacity-90">
                  Section suivante
                  <ChevronRightIcon className="h-3.5 w-3.5" />
                </Button>
              ) : (
                <Button onClick={handleSubmit} className="gap-1.5 bg-emerald-600 hover:opacity-90">
                  <CheckCircle2Icon className="h-3.5 w-3.5" />
                  Soumettre l&apos;examen
                </Button>
              )}
            </div>
          </>
        ) : (
          <>
            {renderSection(0)}
            {renderSection(1)}
            {renderSection(2)}
            {!submitted && (
              <div className="sticky bottom-2 z-10 flex justify-end">
                <Button size="lg" onClick={handleSubmit} className="gap-1.5 bg-amber-600 hover:opacity-90 shadow-xl">
                  <CheckCircle2Icon className="h-4 w-4" />
                  Soumettre — voir ma note
                </Button>
              </div>
            )}
            {submitted && (
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4 flex items-center gap-3">
                <Button variant="outline" size="sm" onClick={() => setShowModel((s) => !s)}>
                  {showModel ? "Masquer" : "Voir"} le corrigé type
                </Button>
                <Button size="sm" onClick={() => { setSubmission(blankSubmission(paper)); setSubmitted(false); setShowModel(false); setStepIndex(0); setSecondsLeft(paper.durationMin * 60); }} className="gap-1.5">
                  Recommencer
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </EvalShell>
  );
}

function SectionA({ section, answers, onChange, readonly, proctored }: { section: ExamPaper["sectionA"]; answers: (number | null)[]; onChange: (qi: number, val: number) => void; readonly: boolean; proctored: boolean; }) {
  return (
    <section className="space-y-3">
      <div className="flex items-baseline gap-2">
        <h3 className="text-base font-bold">{section.title}</h3>
        <Badge variant="outline" className="text-[10px]">/{section.points} pts</Badge>
      </div>
      <div className="space-y-3">
        {section.questions.map((q, qi) => {
          const picked = answers[qi];
          const hasPick = picked !== null;
          return (
            <div key={q.id} className="rounded-xl border border-border/50 bg-card p-4">
              <div className="flex items-baseline justify-between gap-3 mb-2">
                <p className="text-sm font-medium leading-snug"><span className="text-amber-700 dark:text-amber-300 font-bold">Q{qi + 1}.</span> {q.prompt}</p>
                <span className="text-[10px] font-mono text-muted-foreground flex-shrink-0">{q.points} pts</span>
              </div>
              <div className="grid gap-1.5">
                {q.options.map((opt, oi) => {
                  const isPicked = picked === oi;
                  const showCorrect = readonly && oi === q.correctIndex;
                  const showWrong = readonly && isPicked && oi !== q.correctIndex;
                  return (
                    <button
                      key={oi}
                      onClick={() => !readonly && onChange(qi, oi)}
                      disabled={readonly}
                      className={`text-left rounded-lg border px-3 py-2 text-sm transition-all flex items-center gap-2 ${
                        showCorrect ? "border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" :
                        showWrong ? "border-rose-500 bg-rose-500/10 text-rose-700 dark:text-rose-300" :
                        isPicked ? "border-amber-500 bg-amber-500/10" :
                        "border-border bg-background hover:border-amber-500/40"
                      }`}
                    >
                      <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold flex-shrink-0 border ${
                        showCorrect ? "border-emerald-500 bg-emerald-500 text-white" :
                        showWrong ? "border-rose-500 bg-rose-500 text-white" :
                        isPicked ? "border-amber-500 bg-amber-500 text-white" :
                        "border-border bg-background text-muted-foreground"
                      }`}>
                        {showCorrect ? <CheckIcon className="h-3 w-3" /> : showWrong ? <XIcon className="h-3 w-3" /> : String.fromCharCode(65 + oi)}
                      </span>
                      <span className="flex-1">{opt}</span>
                    </button>
                  );
                })}
              </div>
              {readonly && (
                <div className="mt-2 rounded-md border-l-2 border-amber-500 bg-amber-500/5 px-2.5 py-1.5 text-[11px] text-amber-700 dark:text-amber-300">
                  💡 {q.explanation}
                </div>
              )}
              {!readonly && proctored && hasPick && (
                <p className="mt-1.5 text-[10px] text-muted-foreground">Réponse enregistrée — pas de retour arrière en mode surveillé.</p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function SectionB({ section, answers, onChange, readonly }: { section: ExamPaper["sectionB"]; answers: string[]; onChange: (qi: number, val: string) => void; readonly: boolean; proctored: boolean; }) {
  return (
    <section className="space-y-3">
      <div className="flex items-baseline gap-2">
        <h3 className="text-base font-bold">{section.title}</h3>
        <Badge variant="outline" className="text-[10px]">/{section.points} pts</Badge>
      </div>
      <div className="space-y-3">
        {section.questions.map((q, qi) => (
          <div key={q.id} className="rounded-xl border border-border/50 bg-card p-4">
            <div className="flex items-baseline justify-between gap-3 mb-2">
              <p className="text-sm font-medium leading-snug"><span className="text-amber-700 dark:text-amber-300 font-bold">Q{qi + 1}.</span> {q.prompt}</p>
              <span className="text-[10px] font-mono text-muted-foreground flex-shrink-0">{q.points} pts</span>
            </div>
            <Textarea
              value={answers[qi]}
              onChange={(e) => !readonly && onChange(qi, e.target.value)}
              readOnly={readonly}
              placeholder="Rédige ta réponse en quelques lignes…"
              rows={3}
              className="resize-none text-sm"
            />
            <div className="mt-2 text-[10px] text-muted-foreground flex items-center gap-1.5">
              <CheckIcon className="h-3 w-3" />
              Critères : {q.rubric.join(" · ")}
            </div>
            {readonly && (
              <div className="mt-2 rounded-md border-l-2 border-emerald-500 bg-emerald-500/5 px-2.5 py-1.5 text-[11px]">
                <span className="font-bold text-emerald-700 dark:text-emerald-300">Réponse attendue : </span>
                <span className="text-foreground/85">{q.expected}</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

function SectionC({ section, answer, onChange, readonly, showModel }: { section: ExamPaper["sectionC"]; answer: string; onChange: (val: string) => void; readonly: boolean; showModel: boolean; }) {
  const wordCount = answer.trim().split(/\s+/).filter(Boolean).length;
  return (
    <section className="space-y-3">
      <div className="flex items-baseline gap-2">
        <h3 className="text-base font-bold">{section.title}</h3>
        <Badge variant="outline" className="text-[10px]">/{section.points} pts</Badge>
      </div>
      <div className="rounded-xl border border-border/50 bg-card p-4">
        <p className="text-sm font-medium leading-snug mb-2">
          <span className="text-amber-700 dark:text-amber-300 font-bold">Sujet.</span> {section.question.prompt}
        </p>
        <Textarea
          value={answer}
          onChange={(e) => !readonly && onChange(e.target.value)}
          readOnly={readonly}
          placeholder="Rédige ta réponse complète (≈ 200-300 mots)…"
          rows={9}
          className="resize-y text-sm leading-relaxed"
        />
        <div className="mt-2 flex items-center justify-between text-[10px] text-muted-foreground">
          <span>Critères : {section.question.rubric.join(" · ")}</span>
          <span className="font-mono">{wordCount} mots</span>
        </div>
        {showModel && (
          <div className="mt-3 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 mb-1">Corrigé type</p>
            <p className="text-[12px] text-foreground/85 leading-relaxed">{section.question.modelAnswer}</p>
          </div>
        )}
      </div>
    </section>
  );
}

function ResultBanner({ total, max, a, b, c, paper }: { total: number; max: number; a: number; b: number; c: number; paper: ExamPaper }) {
  const percent = Math.round((total / max) * 100);
  const grade = total >= max * 0.8 ? "Excellent" : total >= max * 0.6 ? "Bien" : total >= max * 0.4 ? "Correct" : "À retravailler";
  const color = total >= max * 0.8 ? "from-emerald-500 to-teal-500" : total >= max * 0.6 ? "from-blue-500 to-cyan-500" : total >= max * 0.4 ? "from-amber-500 to-orange-500" : "from-rose-500 to-red-500";

  return (
    <div className={`rounded-2xl border bg-gradient-to-br ${color} text-white p-5 shadow-xl`}>
      <div className="flex items-center gap-4">
        <AwardIcon className="h-12 w-12 flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-xs uppercase tracking-wider opacity-80">Note finale</p>
          <p className="text-3xl sm:text-4xl font-bold leading-none">{total}<span className="text-xl opacity-70">/{max}</span></p>
          <p className="text-sm font-semibold mt-0.5">{grade} — {percent}%</p>
        </div>
        <div className="hidden sm:grid grid-cols-3 gap-3 text-center">
          <div>
            <p className="text-[10px] uppercase opacity-80">Section A</p>
            <p className="text-lg font-bold">{a}<span className="text-xs opacity-70">/{paper.sectionA.points}</span></p>
          </div>
          <div>
            <p className="text-[10px] uppercase opacity-80">Section B</p>
            <p className="text-lg font-bold">{b}<span className="text-xs opacity-70">/{paper.sectionB.points}</span></p>
          </div>
          <div>
            <p className="text-[10px] uppercase opacity-80">Section C</p>
            <p className="text-lg font-bold">{c}<span className="text-xs opacity-70">/{paper.sectionC.points}</span></p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── True / False ─────────────────────────────────────────────────────────────

function TrueFalseMode({ target, items, onClose }: { target: EvalTarget; items: TrueFalseItem[]; onClose: () => void; }) {
  const [picks, setPicks] = useState<(boolean | null)[]>(() => items.map(() => null));
  const [revealed, setRevealed] = useState<boolean[]>(() => items.map(() => false));

  const score = picks.filter((p, i) => p !== null && p === items[i].isTrue).length;
  const answered = picks.filter((p) => p !== null).length;
  const allDone = answered === items.length;

  return (
    <EvalShell
      title="Vrai / Faux argumenté"
      subtitle={`${target.subject ?? "Cours"} · ${items.length} affirmations`}
      gradient="from-pink-500 via-fuchsia-500 to-purple-500"
      onClose={onClose}
      rightSlot={
        <Badge className="hidden sm:inline-flex gap-1 bg-pink-500 text-white border-transparent">
          {score}/{items.length} ✓
        </Badge>
      }
    >
      <div className="max-w-3xl mx-auto px-4 sm:px-8 py-6 space-y-3">
        {items.map((it, i) => {
          const pick = picks[i];
          const reveal = revealed[i];
          const correct = pick !== null && pick === it.isTrue;
          return (
            <motion.div
              key={it.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              className={`rounded-xl border p-4 transition-all ${
                reveal ? (correct ? "border-emerald-500/50 bg-emerald-500/5" : "border-rose-500/50 bg-rose-500/5") : "border-border/60 bg-card"
              }`}
            >
              <div className="flex items-start gap-2 mb-3">
                <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold flex-shrink-0 ${reveal ? (correct ? "bg-emerald-500 text-white" : "bg-rose-500 text-white") : "bg-pink-500/15 text-pink-700 dark:text-pink-300"}`}>
                  {i + 1}
                </span>
                <p className="text-sm leading-relaxed flex-1">{it.statement}</p>
              </div>

              <div className="flex gap-2">
                <button
                  disabled={reveal}
                  onClick={() => { setPicks((p) => p.map((x, j) => j === i ? true : x)); setRevealed((r) => r.map((x, j) => j === i ? true : x)); }}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-all ${
                    pick === true && reveal && it.isTrue ? "border-emerald-500 bg-emerald-500 text-white" :
                    pick === true && reveal && !it.isTrue ? "border-rose-500 bg-rose-500 text-white" :
                    pick === true ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" :
                    "border-border bg-background hover:border-emerald-500/40"
                  }`}
                >
                  <CheckIcon className="h-3.5 w-3.5" /> Vrai
                </button>
                <button
                  disabled={reveal}
                  onClick={() => { setPicks((p) => p.map((x, j) => j === i ? false : x)); setRevealed((r) => r.map((x, j) => j === i ? true : x)); }}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-all ${
                    pick === false && reveal && !it.isTrue ? "border-emerald-500 bg-emerald-500 text-white" :
                    pick === false && reveal && it.isTrue ? "border-rose-500 bg-rose-500 text-white" :
                    pick === false ? "border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300" :
                    "border-border bg-background hover:border-rose-500/40"
                  }`}
                >
                  <XIcon className="h-3.5 w-3.5" /> Faux
                </button>
              </div>

              {reveal && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className={`mt-3 overflow-hidden rounded-lg border-l-2 ${correct ? "border-emerald-500 bg-emerald-500/5" : "border-rose-500 bg-rose-500/5"} px-3 py-2`}
                >
                  <p className={`text-[11px] font-bold uppercase tracking-wider ${correct ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300"} flex items-center gap-1`}>
                    {correct ? <><CheckCircle2Icon className="h-3 w-3" /> Bonne réponse</> : <><XCircleIcon className="h-3 w-3" /> Mauvaise réponse</>}
                  </p>
                  <p className="text-[12px] text-foreground/85 mt-1 leading-relaxed">{it.justification}</p>
                </motion.div>
              )}
            </motion.div>
          );
        })}

        {allDone && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="sticky bottom-2 rounded-2xl border bg-pink-600 text-white p-4 shadow-xl flex items-center gap-3">
            <AwardIcon className="h-10 w-10 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-xs uppercase tracking-wider opacity-80">Score final</p>
              <p className="text-2xl font-bold leading-none">{score}<span className="text-base opacity-70">/{items.length}</span></p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => { setPicks(items.map(() => null)); setRevealed(items.map(() => false)); }} className="bg-white/15 text-white border-transparent hover:bg-white/25">
              Recommencer
            </Button>
          </motion.div>
        )}
      </div>
    </EvalShell>
  );
}

// ─── ADAPTIVE QUIZ ────────────────────────────────────────────────────────────

type QuizDifficulty = 1 | 2 | 3 | 4 | 5;

const DIFFICULTY_META: Record<QuizDifficulty, { label: string; color: string; gradient: string }> = {
  1: { label: "Très facile", color: "text-emerald-600 dark:text-emerald-300", gradient: "from-emerald-500 to-teal-500" },
  2: { label: "Facile",      color: "text-cyan-600 dark:text-cyan-300",       gradient: "from-cyan-500 to-blue-500" },
  3: { label: "Moyen",       color: "text-violet-600 dark:text-violet-300",   gradient: "from-violet-500 to-fuchsia-500" },
  4: { label: "Difficile",   color: "text-amber-600 dark:text-amber-300",     gradient: "from-amber-500 to-orange-500" },
  5: { label: "Expert",      color: "text-rose-600 dark:text-rose-300",       gradient: "from-rose-500 to-red-500" },
};

interface AdaptiveQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  difficulty: QuizDifficulty;
  explanation: string;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function generateAdaptiveQuiz(profile: SubjectProfile): AdaptiveQuestion[] {
  const out: AdaptiveQuestion[] = [];

  // ── Level 1 (Très facile) — recognize the right concept name from its definition
  const concepts = profile.specialized.concepts ?? [];
  concepts.slice(0, 3).forEach((c, i) => {
    const distractors = concepts
      .filter((x) => x.id !== c.id)
      .slice(0, 3)
      .map((x) => x.term);
    if (distractors.length >= 3) {
      const opts = shuffle([c.term, ...distractors]);
      out.push({
        id: `lvl1-${i}`,
        prompt: `Quel concept correspond à : « ${c.definition.length > 100 ? c.definition.slice(0, 100) + "…" : c.definition} » ?`,
        options: opts,
        correctIndex: opts.indexOf(c.term),
        difficulty: 1,
        explanation: `Définition exacte de « ${c.term} » : ${c.definition}`,
      });
    }
  });
  // Pad level 1 with summary-based recognition
  profile.summaryBullets.slice(0, 2).forEach((s, i) => {
    if (!s.tag) return;
    const otherTags = profile.summaryBullets.filter((b) => b.tag && b.tag !== s.tag).map((b) => b.tag!);
    if (otherTags.length < 2) return;
    const opts = shuffle([s.tag, ...otherTags.slice(0, 3)]);
    out.push({
      id: `lvl1-tag-${i}`,
      prompt: `Le sujet « ${s.title} » relève de quelle catégorie ?`,
      options: opts,
      correctIndex: opts.indexOf(s.tag),
      difficulty: 1,
      explanation: s.content,
    });
  });

  // ── Level 2 (Facile) — yes/no transformed into multi-choice
  profile.quiz.slice(0, 2).forEach((q, i) => {
    const truth = q.options[q.correctIndex];
    out.push({
      id: `lvl2-${i}`,
      prompt: `Vrai ou faux : « ${truth} » est la réponse correcte à la question « ${q.question} »`,
      options: ["Vrai — c'est correct", "Faux", "Partiellement vrai", "Cela dépend du contexte"],
      correctIndex: 0,
      difficulty: 2,
      explanation: q.explanation,
    });
  });

  // ── Level 3 (Moyen) — the existing quiz from the profile
  profile.quiz.forEach((q, i) => {
    out.push({
      id: `lvl3-${i}`,
      prompt: q.question,
      options: q.options,
      correctIndex: q.correctIndex,
      difficulty: 3,
      explanation: q.explanation,
    });
  });

  // ── Level 4 (Difficile) — mix bullets / cases for application
  const cases = profile.specialized.cases ?? [];
  cases.slice(0, 2).forEach((c, i) => {
    if (c.questions.length === 0 || c.keyLearnings.length === 0) return;
    const correct = c.keyLearnings[0];
    const wrongs = (profile.specialized.cases ?? [])
      .filter((x) => x.id !== c.id)
      .flatMap((x) => x.keyLearnings)
      .slice(0, 3);
    if (wrongs.length < 3) return;
    const opts = shuffle([correct, ...wrongs.slice(0, 3)]);
    out.push({
      id: `lvl4-case-${i}`,
      prompt: `Cas : « ${c.scenario.slice(0, 140)}… » — Quel point clé en tirer ?`,
      options: opts,
      correctIndex: opts.indexOf(correct),
      difficulty: 4,
      explanation: `Apprentissage : ${correct}`,
    });
  });
  // Pad with summary-derived application questions
  profile.summaryBullets.slice(0, 2).forEach((s, i) => {
    const correct = s.content.length > 130 ? s.content.slice(0, 130) + "…" : s.content;
    const wrongs = profile.summaryBullets
      .filter((b) => b.title !== s.title)
      .map((b) => (b.content.length > 130 ? b.content.slice(0, 130) + "…" : b.content))
      .slice(0, 3);
    if (wrongs.length < 3) return;
    const opts = shuffle([correct, ...wrongs]);
    out.push({
      id: `lvl4-sum-${i}`,
      prompt: `Lequel décrit le mieux le point « ${s.title} » ?`,
      options: opts,
      correctIndex: opts.indexOf(correct),
      difficulty: 4,
      explanation: `Réponse de référence : ${s.content}`,
    });
  });

  // ── Level 5 (Expert) — synthesis between two summary bullets
  if (profile.summaryBullets.length >= 2) {
    const a = profile.summaryBullets[0];
    const b = profile.summaryBullets[1];
    out.push({
      id: "lvl5-synth-1",
      prompt: `Quelle est la relation la plus juste entre « ${a.title} » et « ${b.title} » ?`,
      options: [
        `« ${a.title} » est un cas particulier de « ${b.title} »`,
        `« ${b.title} » découle de « ${a.title} »`,
        `Les deux notions sont indépendantes`,
        `Les deux notions s'opposent strictement`,
      ],
      correctIndex: 1,
      difficulty: 5,
      explanation: `Dans ce cours, ${b.title.toLowerCase()} découle directement de ${a.title.toLowerCase()}.`,
    });
  }
  if (profile.summaryBullets.length >= 3) {
    const fact = profile.summaryBullets[2];
    out.push({
      id: "lvl5-synth-2",
      prompt: `« ${fact.content} » — Quelle implication majeure en tirer ?`,
      options: [
        "Aucune implication pratique",
        `Cela renforce l'importance du point « ${profile.summaryBullets[0].title} »`,
        "Cela invalide la théorie générale",
        "Cela ne concerne que des cas exotiques",
      ],
      correctIndex: 1,
      difficulty: 5,
      explanation: fact.content,
    });
  }

  return out;
}

const ADAPTIVE_TOTAL_QUESTIONS = 10;

function AdaptiveQuizMode({ target, profile, onClose }: { target: EvalTarget; profile: SubjectProfile; onClose: () => void; }) {
  const [pool] = useState<AdaptiveQuestion[]>(() => generateAdaptiveQuiz(profile));
  const [level, setLevel] = useState<QuizDifficulty>(3);
  const [askedIds, setAskedIds] = useState<Set<string>>(new Set());
  const [history, setHistory] = useState<{ q: AdaptiveQuestion; correct: boolean; pickedIndex: number }[]>([]);
  const [current, setCurrent] = useState<AdaptiveQuestion | null>(() => pickFirst(pool, 3));
  const [picked, setPicked] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);

  function pickFirst(arr: AdaptiveQuestion[], lvl: QuizDifficulty): AdaptiveQuestion | null {
    const candidates = arr.filter((q) => q.difficulty === lvl);
    if (candidates.length) return candidates[Math.floor(Math.random() * candidates.length)];
    return arr[0] ?? null;
  }

  const pickNext = useCallback((nextLevel: QuizDifficulty, asked: Set<string>): AdaptiveQuestion | null => {
    // Try exact level
    let candidates = pool.filter((q) => q.difficulty === nextLevel && !asked.has(q.id));
    if (candidates.length) return candidates[Math.floor(Math.random() * candidates.length)];
    // Fallback to neighbouring levels
    for (const delta of [1, -1, 2, -2, 3, -3, 4, -4]) {
      const probe = nextLevel + delta;
      if (probe < 1 || probe > 5) continue;
      candidates = pool.filter((q) => q.difficulty === probe && !asked.has(q.id));
      if (candidates.length) return candidates[Math.floor(Math.random() * candidates.length)];
    }
    return null;
  }, [pool]);

  const choose = (i: number) => {
    if (picked !== null || !current) return;
    setPicked(i);
    const correct = i === current.correctIndex;
    setHistory((h) => [...h, { q: current, correct, pickedIndex: i }]);
  };

  const next = () => {
    if (!current || picked === null) return;
    const correct = picked === current.correctIndex;
    const nextLevel = (correct
      ? Math.min(5, level + 1)
      : Math.max(1, level - 1)) as QuizDifficulty;
    const newAsked = new Set(askedIds);
    newAsked.add(current.id);
    setAskedIds(newAsked);

    if (history.length + 1 >= ADAPTIVE_TOTAL_QUESTIONS) {
      setFinished(true);
      setCurrent(null);
      return;
    }

    const nq = pickNext(nextLevel, newAsked);
    if (!nq) {
      setFinished(true);
      setCurrent(null);
      return;
    }
    setLevel(nextLevel);
    setCurrent(nq);
    setPicked(null);
  };

  const restart = () => {
    setLevel(3);
    setAskedIds(new Set());
    setHistory([]);
    setCurrent(pickFirst(pool, 3));
    setPicked(null);
    setFinished(false);
  };

  // Final-level estimate = average of last 3 difficulties (clamped 1-5)
  const estimatedLevel = useMemo<QuizDifficulty>(() => {
    if (history.length === 0) return 3;
    const last = history.slice(-3).map((h) => h.q.difficulty);
    const avg = last.reduce((a, b) => a + b, 0) / last.length;
    return Math.max(1, Math.min(5, Math.round(avg))) as QuizDifficulty;
  }, [history]);

  const score = history.filter((h) => h.correct).length;

  // Fallback if pool is empty (rare)
  if (pool.length === 0) {
    return (
      <EvalShell title="Quiz adaptatif" subtitle="Pas assez de contenu" gradient="from-violet-500 via-fuchsia-500 to-pink-500" onClose={onClose}>
        <div className="max-w-md mx-auto px-6 py-16 text-center">
          <p className="text-sm text-muted-foreground">Ce cours n&apos;a pas encore assez de matière pour un quiz adaptatif. Reviens après l&apos;avoir enrichi.</p>
          <Button onClick={onClose} className="mt-4">Retour</Button>
        </div>
      </EvalShell>
    );
  }

  return (
    <EvalShell
      title="Quiz adaptatif"
      subtitle={`${target.subject ?? "Cours"}${target.courseSubjectLabel ? " · " + target.courseSubjectLabel : ""} · ${ADAPTIVE_TOTAL_QUESTIONS} questions`}
      gradient="from-violet-500 via-fuchsia-500 to-pink-500"
      onClose={onClose}
      rightSlot={
        <Badge className="hidden sm:inline-flex gap-1 bg-violet-500 text-white border-transparent">
          {history.length}/{ADAPTIVE_TOTAL_QUESTIONS}
        </Badge>
      }
    >
      <div className="max-w-3xl mx-auto px-4 sm:px-8 py-6 space-y-5">
        {/* Level indicator — always visible */}
        <LevelLadder current={finished ? estimatedLevel : level} animate />

        {/* Progress bar */}
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Progression</span>
          <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(history.length / ADAPTIVE_TOTAL_QUESTIONS) * 100}%` }}
              transition={{ type: "spring", stiffness: 260, damping: 30 }}
              className="h-full bg-violet-600"
            />
          </div>
          <span className="text-[10px] font-mono text-muted-foreground">{history.length}/{ADAPTIVE_TOTAL_QUESTIONS}</span>
        </div>

        {/* Final result */}
        {finished && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <div className={`rounded-2xl border bg-gradient-to-br ${DIFFICULTY_META[estimatedLevel].gradient} text-white p-5 shadow-xl`}>
              <div className="flex items-center gap-4">
                <AwardIcon className="h-12 w-12 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs uppercase tracking-wider opacity-80">Niveau estimé</p>
                  <p className="text-2xl sm:text-3xl font-bold leading-none">{DIFFICULTY_META[estimatedLevel].label}</p>
                  <p className="text-sm font-semibold mt-0.5">{score}/{history.length} bonnes réponses</p>
                </div>
                <Button variant="secondary" size="sm" onClick={restart} className="bg-white/15 text-white border-transparent hover:bg-white/25">Recommencer</Button>
              </div>
            </div>

            {/* Recap by difficulty */}
            <div className="mt-4 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Récapitulatif</p>
              {history.map((h, i) => (
                <div key={h.q.id + i} className={`rounded-lg border px-3 py-2 ${h.correct ? "border-emerald-500/30 bg-emerald-500/5" : "border-rose-500/30 bg-rose-500/5"}`}>
                  <div className="flex items-baseline gap-2 text-[11px]">
                    <span className={`font-bold ${h.correct ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300"}`}>
                      {h.correct ? "✓" : "✗"}
                    </span>
                    <span className={`px-1.5 rounded text-[9px] font-semibold ${DIFFICULTY_META[h.q.difficulty].color}`}>
                      {DIFFICULTY_META[h.q.difficulty].label}
                    </span>
                    <span className="text-foreground/85 line-clamp-1">{h.q.prompt}</span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Current question */}
        {!finished && current && (
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-border/60 bg-card p-5"
          >
            <div className="flex items-center gap-2 mb-3">
              <Badge className={`text-[10px] gap-1 ${DIFFICULTY_META[current.difficulty].color} bg-background border-current`}>
                <span className={`h-1.5 w-1.5 rounded-full bg-current`} />
                {DIFFICULTY_META[current.difficulty].label}
              </Badge>
              <span className="text-[10px] text-muted-foreground">Question {history.length + 1}</span>
            </div>

            <h3 className="text-base font-bold leading-snug">{current.prompt}</h3>

            <div className="mt-4 space-y-2">
              {current.options.map((opt, i) => {
                const isPicked = picked === i;
                const showCorrect = picked !== null && i === current.correctIndex;
                const showWrong = picked !== null && isPicked && i !== current.correctIndex;
                return (
                  <motion.button
                    key={i}
                    whileHover={picked === null ? { x: 2 } : {}}
                    whileTap={picked === null ? { scale: 0.98 } : {}}
                    onClick={() => choose(i)}
                    disabled={picked !== null}
                    className={`w-full text-left rounded-xl border px-3 py-2.5 text-sm transition-all flex items-center gap-2.5 ${
                      showCorrect ? "border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" :
                      showWrong ? "border-rose-500 bg-rose-500/10 text-rose-700 dark:text-rose-300" :
                      isPicked ? "border-violet-500 bg-violet-500/10" :
                      "border-border bg-background hover:border-violet-500/40 hover:bg-violet-500/5"
                    }`}
                  >
                    <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold flex-shrink-0 border ${
                      showCorrect ? "border-emerald-500 bg-emerald-500 text-white" :
                      showWrong ? "border-rose-500 bg-rose-500 text-white" :
                      "border-border bg-background text-muted-foreground"
                    }`}>
                      {showCorrect ? <CheckIcon className="h-3 w-3" /> : showWrong ? <XIcon className="h-3 w-3" /> : String.fromCharCode(65 + i)}
                    </span>
                    <span className="flex-1">{opt}</span>
                  </motion.button>
                );
              })}
            </div>

            {picked !== null && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className={`mt-4 rounded-lg border-l-2 px-3 py-2 ${picked === current.correctIndex ? "border-emerald-500 bg-emerald-500/5" : "border-amber-500 bg-amber-500/5"}`}
              >
                <p className={`text-[11px] font-bold uppercase tracking-wider mb-1 flex items-center gap-1 ${picked === current.correctIndex ? "text-emerald-700 dark:text-emerald-300" : "text-amber-700 dark:text-amber-300"}`}>
                  {picked === current.correctIndex ? <><CheckCircle2Icon className="h-3 w-3" /> Bonne réponse — niveau ↑</> : <><AlertTriangleIcon className="h-3 w-3" /> Pas tout à fait — niveau ↓</>}
                </p>
                <p className="text-[12px] text-foreground/85">{current.explanation}</p>
              </motion.div>
            )}

            {picked !== null && (
              <div className="mt-4 flex justify-end">
                <Button onClick={next} className="gap-1.5 bg-violet-600 hover:opacity-90">
                  Question suivante
                  <ChevronRightIcon className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </motion.div>
        )}
      </div>
    </EvalShell>
  );
}

function LevelLadder({ current, animate }: { current: QuizDifficulty; animate?: boolean }) {
  const levels: QuizDifficulty[] = [1, 2, 3, 4, 5];
  return (
    <div className="rounded-2xl border border-border/60 bg-violet-500/5 p-3">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
          <TrendingUpIcon className="h-3 w-3" />
          Difficulté en cours
        </span>
        <span className={`text-xs font-bold ${DIFFICULTY_META[current].color}`}>
          {DIFFICULTY_META[current].label}
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        {levels.map((lvl) => {
          const meta = DIFFICULTY_META[lvl];
          const active = lvl === current;
          const passed = lvl < current;
          return (
            <motion.div
              key={lvl}
              animate={animate && active ? { scale: [1, 1.06, 1] } : {}}
              transition={{ duration: 0.4 }}
              className={`flex-1 rounded-md border px-1.5 py-1 text-center text-[10px] font-semibold transition-all ${
                active ? `bg-gradient-to-r ${meta.gradient} text-white border-transparent shadow-md` :
                passed ? `${meta.color} bg-background border-current/30 opacity-70` :
                "border-border bg-muted/40 text-muted-foreground"
              }`}
            >
              {meta.label}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

// ─── EvaluationRunner — orchestrates the chosen mode ──────────────────────────

interface EvaluationRunnerProps {
  open: boolean;
  mode: EvalMode | null;
  target: EvalTarget | null;
  onClose: () => void;
}

export function EvaluationRunner({ open, mode, target, onClose }: EvaluationRunnerProps) {
  const profile = useMemo(() => target?.courseSubjectId ? getSubjectProfile(target.courseSubjectId) : getSubjectProfile(undefined), [target]);
  const examPaper = useMemo(() => generateExamPaper(profile), [profile]);
  const trueFalseItems = useMemo(() => generateTrueFalseItems(profile), [profile]);

  if (!open || !mode || !target) return null;

  return (
    <AnimatePresence>
      <motion.div
        key="runner-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      {mode === "exam_paper" && <ExamenBlancMode target={target} paper={examPaper} onClose={onClose} />}
      {mode === "exam_proctored" && <ExamenBlancMode target={target} paper={examPaper} onClose={onClose} proctored />}
      {mode === "true_false" && <TrueFalseMode target={target} items={trueFalseItems} onClose={onClose} />}
      {mode === "adaptive_quiz" && <AdaptiveQuizMode target={target} profile={profile} onClose={onClose} />}
    </AnimatePresence>
  );
}
