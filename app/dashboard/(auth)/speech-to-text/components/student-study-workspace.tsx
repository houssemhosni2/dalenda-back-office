"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeftIcon,
  PlayIcon,
  PauseIcon,
  Volume2Icon,
  GaugeIcon,
  FileTextIcon,
  StickyNoteIcon,
  NetworkIcon,
  HelpCircleIcon,
  ListChecksIcon,
  GlobeIcon,
  PlusIcon,
  CheckIcon,
  ChevronRightIcon,
  ChevronLeftIcon,
  ChevronDownIcon,
  ClockIcon,
  XIcon,
  LayoutDashboardIcon,
  LayoutPanelLeftIcon,
  ColumnsIcon,
  GalleryHorizontalEndIcon,
  RowsIcon,
  SparklesIcon,
  GraduationCapIcon,
  LightbulbIcon,
  ZapIcon,
  ArrowLeftRightIcon,
  CopyIcon,
  ShuffleIcon,
  RefreshCwIcon,
  type LucideIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import type { StudyMode } from "./student-mode-picker";
import { MindMapExplorer } from "./mindmap-explorer";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface StudyTranscription {
  id: string;
  subject?: string;
  text: string;
  language: string;
  duration: string;
  date: string;
  fileName?: string;
  /** Course subject id (math, history, medicine, …) selected at recording time. */
  courseSubjectId?: string;
  courseSubjectLabel?: string;
}

interface AssetMeta {
  id: AssetId;
  label: string;
  metric: string;          // "1247 m", "23 nœuds", "12 q."
  available: boolean;
  icon: LucideIcon;
  tone: ToneKey;
}

// AssetId is re-exported from subject-content so all the specialized kinds
// (formulas, flashcards, timeline, cases, concepts, …) are available here.
import type { AssetId, FormulaItem, ExerciseItem, LabItem, FlashcardItem, VocabItem, TimelineItem, CaseItem, ConceptItem, ReferenceItem, DrugItem, ProcedureItem, LegalArticleItem, KpiItem, SubjectProfile } from "./subject-content";
import { getSubjectProfile } from "./subject-content";

type ToneKey =
  | "blue"
  | "emerald"
  | "violet"
  | "pink"
  | "amber"
  | "indigo"
  | "rose"
  | "slate";

const TONE: Record<ToneKey, { bg: string; text: string; border: string; chip: string; gradient: string }> = {
  blue:    { bg: "bg-blue-500/10",    text: "text-blue-600 dark:text-blue-300",       border: "border-blue-500/30",    chip: "bg-blue-500/15 text-blue-700 dark:text-blue-300",       gradient: "from-blue-600 to-blue-600" },
  emerald: { bg: "bg-emerald-500/10", text: "text-emerald-600 dark:text-emerald-300", border: "border-emerald-500/30", chip: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300", gradient: "from-emerald-600 to-emerald-600" },
  violet:  { bg: "bg-violet-500/10",  text: "text-violet-600 dark:text-violet-300",   border: "border-violet-500/30",  chip: "bg-violet-500/15 text-violet-700 dark:text-violet-300",   gradient: "from-violet-600 to-violet-600" },
  pink:    { bg: "bg-pink-500/10",    text: "text-pink-600 dark:text-pink-300",       border: "border-pink-500/30",    chip: "bg-pink-500/15 text-pink-700 dark:text-pink-300",       gradient: "from-pink-600 to-pink-600" },
  amber:   { bg: "bg-amber-500/10",   text: "text-amber-600 dark:text-amber-300",     border: "border-amber-500/30",   chip: "bg-amber-500/15 text-amber-700 dark:text-amber-300",     gradient: "from-amber-600 to-amber-600" },
  indigo:  { bg: "bg-indigo-500/10",  text: "text-indigo-600 dark:text-indigo-300",   border: "border-indigo-500/30",  chip: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",   gradient: "from-indigo-600 to-indigo-600" },
  rose:    { bg: "bg-rose-500/10",    text: "text-rose-600 dark:text-rose-300",       border: "border-rose-500/30",    chip: "bg-rose-500/15 text-rose-700 dark:text-rose-300",       gradient: "from-rose-600 to-rose-600" },
  slate:   { bg: "bg-slate-500/10",   text: "text-slate-600 dark:text-slate-300",     border: "border-slate-500/30",   chip: "bg-slate-500/15 text-slate-700 dark:text-slate-300",     gradient: "from-slate-600 to-slate-600" },
};

// ─── Mock Asset Generators ────────────────────────────────────────────────────

interface TranscriptSegment {
  id: string;
  speaker: string;
  speakerColor: string;
  time: string;
  text: string;
  highlight?: boolean;
}

interface SummaryPoint {
  title: string;
  content: string;
  tag?: string;
}

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface MindNode {
  label: string;
  children?: MindNode[];
}

interface StudyTask {
  id: string;
  text: string;
  done: boolean;
}

type Lang = "fr" | "en" | "es" | "de" | "it" | "pt";

interface TranslationSegment {
  id: string;
  time: string;
  speaker: string;
  speakerColor: string;
  /** Texts keyed by language. The user can pick any of these as source/target. */
  texts: Partial<Record<Lang, string>>;
}

interface TranslationData {
  /** Original recorded language — used as the default source (the user can override). */
  defaultSource: Lang;
  segments: TranslationSegment[];
}

interface MockAssets {
  transcription: TranscriptSegment[];
  summary: SummaryPoint[];
  mindMap: MindNode;
  quiz: QuizQuestion[];
  tasks: StudyTask[];
  translation: TranslationData;
  // Specialized assets (only filled when the subject profile uses them)
  formulas?: FormulaItem[];
  exercises?: ExerciseItem[];
  lab?: LabItem[];
  flashcards?: FlashcardItem[];
  vocabulary?: VocabItem[];
  timeline?: TimelineItem[];
  cases?: CaseItem[];
  concepts?: ConceptItem[];
  references?: ReferenceItem[];
  drugs?: DrugItem[];
  procedures?: ProcedureItem[];
  legalArticles?: LegalArticleItem[];
  kpis?: KpiItem[];
  metrics: {
    durationMin: number;
    summaryMin: number;
    mindNodes: number;
    quizCount: number;
    taskCount: number;
    translationLang: string;
  };
}

function generateMockAssets(_text: string, profile: SubjectProfile): MockAssets {
  const transcription: TranscriptSegment[] = [
    { id: "s1", speaker: "Sofia",   speakerColor: "bg-violet-500",  time: "22:10", text: "On va parler des microservices aujourd'hui." },
    { id: "s2", speaker: "Sofia",   speakerColor: "bg-violet-500",  time: "22:18", text: "Un microservice est un container indépendant qui gère une seule responsabilité.", highlight: true },
    { id: "s3", speaker: "Karim",   speakerColor: "bg-emerald-500", time: "22:35", text: "Et Docker c'est l'outil pour les empaqueter." },
    { id: "s4", speaker: "Sofia",   speakerColor: "bg-violet-500",  time: "22:48", text: "Docker permet de virtualiser au niveau du système d'exploitation, pas du hardware." },
    { id: "s5", speaker: "Karim",   speakerColor: "bg-emerald-500", time: "23:05", text: "Et Kubernetes c'est l'orchestrateur qui gère les containers en production." },
    { id: "s6", speaker: "Sofia",   speakerColor: "bg-violet-500",  time: "23:22", text: "Exactement. K8s assure le scaling, le load balancing et la résilience.", highlight: true },
    { id: "s7", speaker: "Mattias", speakerColor: "bg-blue-500",    time: "23:45", text: "Quels sont les avantages par rapport à un monolithe ?" },
    { id: "s8", speaker: "Sofia",   speakerColor: "bg-violet-500",  time: "23:58", text: "Déploiement indépendant, scaling ciblé, et tolérance aux pannes." },
    { id: "s9", speaker: "Karim",   speakerColor: "bg-emerald-500", time: "24:20", text: "Mais attention : la complexité réseau et le monitoring deviennent des défis." },
  ];

  // Generic assets are now derived from the SubjectProfile so they match the
  // discipline (math summary, history quiz, languages mindmap, etc.).
  const summary: SummaryPoint[] = profile.summaryBullets;
  const mindMap: MindNode = profile.mindMap;
  const quiz: QuizQuestion[] = profile.quiz;
  const tasks: StudyTask[] = profile.suggestedTasks.map((text, i) => ({
    id: `t-${i}`, text, done: false,
  }));

  // Each segment carries every available language so the user can pick ANY
  // language as source AND target — no language is privileged. The audio
  // was originally recorded in FR, hence `defaultSource: "fr"`.
  const translation: TranslationData = {
    defaultSource: "fr",
    segments: [
      {
        id: "s1", time: "22:10", speaker: "Sofia", speakerColor: "bg-violet-500",
        texts: {
          fr: "On va parler des microservices aujourd'hui.",
          en: "Today we're going to talk about microservices.",
          es: "Hoy vamos a hablar de microservicios.",
          de: "Heute sprechen wir über Microservices.",
          it: "Oggi parleremo di microservizi.",
          pt: "Hoje vamos falar sobre microsserviços.",
        },
      },
      {
        id: "s2", time: "22:18", speaker: "Sofia", speakerColor: "bg-violet-500",
        texts: {
          fr: "Un microservice est un container indépendant qui gère une seule responsabilité.",
          en: "A microservice is an independent container handling a single responsibility.",
          es: "Un microservicio es un contenedor independiente que maneja una sola responsabilidad.",
          de: "Ein Microservice ist ein unabhängiger Container mit einer einzigen Verantwortung.",
          it: "Un microservizio è un container indipendente che gestisce una singola responsabilità.",
          pt: "Um microsserviço é um contêiner independente que lida com uma única responsabilidade.",
        },
      },
      {
        id: "s3", time: "22:35", speaker: "Karim", speakerColor: "bg-emerald-500",
        texts: {
          fr: "Et Docker c'est l'outil pour les empaqueter.",
          en: "And Docker is the tool to package them.",
          es: "Y Docker es la herramienta para empaquetarlos.",
          de: "Und Docker ist das Werkzeug, um sie zu verpacken.",
          it: "E Docker è lo strumento per impacchettarli.",
          pt: "E o Docker é a ferramenta para empacotá-los.",
        },
      },
      {
        id: "s4", time: "22:48", speaker: "Sofia", speakerColor: "bg-violet-500",
        texts: {
          fr: "Docker permet de virtualiser au niveau du système d'exploitation, pas du hardware.",
          en: "Docker virtualizes at the operating-system level, not the hardware level.",
          es: "Docker virtualiza a nivel del sistema operativo, no del hardware.",
          de: "Docker virtualisiert auf Betriebssystem-Ebene, nicht auf Hardware-Ebene.",
          it: "Docker virtualizza a livello di sistema operativo, non hardware.",
          pt: "O Docker virtualiza no nível do sistema operacional, não do hardware.",
        },
      },
      {
        id: "s5", time: "23:05", speaker: "Karim", speakerColor: "bg-emerald-500",
        texts: {
          fr: "Et Kubernetes c'est l'orchestrateur qui gère les containers en production.",
          en: "And Kubernetes is the orchestrator that manages containers in production.",
          es: "Y Kubernetes es el orquestador que gestiona los contenedores en producción.",
          de: "Und Kubernetes ist der Orchestrator, der Container in der Produktion verwaltet.",
          it: "E Kubernetes è l'orchestratore che gestisce i container in produzione.",
          pt: "E o Kubernetes é o orquestrador que gerencia contêineres em produção.",
        },
      },
      {
        id: "s6", time: "23:22", speaker: "Sofia", speakerColor: "bg-violet-500",
        texts: {
          fr: "Exactement. K8s assure le scaling, le load balancing et la résilience.",
          en: "Exactly. K8s handles scaling, load balancing and resilience.",
          es: "Exactamente. K8s se encarga del escalado, el balanceo de carga y la resiliencia.",
          de: "Genau. K8s übernimmt Skalierung, Load Balancing und Ausfallsicherheit.",
          it: "Esatto. K8s gestisce lo scaling, il load balancing e la resilienza.",
          pt: "Exatamente. O K8s cuida do dimensionamento, balanceamento de carga e resiliência.",
        },
      },
      {
        id: "s7", time: "23:45", speaker: "Mattias", speakerColor: "bg-blue-500",
        texts: {
          fr: "Quels sont les avantages par rapport à un monolithe ?",
          en: "What are the advantages compared to a monolith?",
          es: "¿Cuáles son las ventajas frente a un monolito?",
          de: "Was sind die Vorteile gegenüber einem Monolithen?",
          it: "Quali sono i vantaggi rispetto a un monolite?",
          pt: "Quais são as vantagens em relação a um monolito?",
        },
      },
      {
        id: "s8", time: "23:58", speaker: "Sofia", speakerColor: "bg-violet-500",
        texts: {
          fr: "Déploiement indépendant, scaling ciblé, et tolérance aux pannes.",
          en: "Independent deployment, targeted scaling, and fault tolerance.",
          es: "Despliegue independiente, escalado dirigido y tolerancia a fallos.",
          de: "Unabhängige Bereitstellung, gezielte Skalierung und Fehlertoleranz.",
          it: "Distribuzione indipendente, scaling mirato e tolleranza ai guasti.",
          pt: "Implantação independente, escalonamento direcionado e tolerância a falhas.",
        },
      },
      {
        id: "s9", time: "24:20", speaker: "Karim", speakerColor: "bg-emerald-500",
        texts: {
          fr: "Mais attention : la complexité réseau et le monitoring deviennent des défis.",
          en: "But beware: network complexity and monitoring become real challenges.",
          es: "Pero atención: la complejidad de red y la monitorización se vuelven retos reales.",
          de: "Aber Vorsicht: Netzwerkkomplexität und Monitoring werden zu echten Herausforderungen.",
          it: "Ma attenzione: la complessità della rete e il monitoraggio diventano sfide reali.",
          pt: "Mas atenção: a complexidade de rede e o monitoramento se tornam desafios reais.",
        },
      },
    ],
  };

  // Count nodes in the (subject-specific) mind map for the metric
  const countNodes = (n: MindNode): number =>
    1 + (n.children ?? []).reduce((s, c) => s + countNodes(c), 0);

  return {
    transcription,
    summary,
    mindMap,
    quiz,
    tasks,
    translation,
    // Spread the specialized payload from the profile — only the kinds
    // listed in `profile.menu` will actually be surfaced in the UI.
    formulas:       profile.specialized.formulas,
    exercises:      profile.specialized.exercises,
    lab:            profile.specialized.lab,
    flashcards:     profile.specialized.flashcards,
    vocabulary:     profile.specialized.vocabulary,
    timeline:       profile.specialized.timeline,
    cases:          profile.specialized.cases,
    concepts:       profile.specialized.concepts,
    references:     profile.specialized.references,
    drugs:          profile.specialized.drugs,
    procedures:     profile.specialized.procedures,
    legalArticles:  profile.specialized.legalArticles,
    kpis:           profile.specialized.kpis,
    metrics: {
      durationMin: 45,
      summaryMin: 5,
      mindNodes: countNodes(mindMap) - 1, // exclude root
      quizCount: quiz.length,
      taskCount: tasks.length,
      translationLang: "FR → EN",
    },
  };
}

// ─── Asset Card (used in Card view) ───────────────────────────────────────────

function AssetTile({
  asset,
  onClick,
  large,
}: {
  asset: AssetMeta;
  onClick?: () => void;
  large?: boolean;
}) {
  const tone = TONE[asset.tone];
  const Icon = asset.icon;
  return (
    <motion.button
      whileHover={{ y: -5 }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", stiffness: 380, damping: 22 }}
      onClick={onClick}
      disabled={!asset.available && !onClick}
      className={`group/tile relative overflow-hidden rounded-2xl border w-full text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40 ${
        asset.available
          ? `${tone.border} bg-card hover:shadow-2xl hover:border-transparent`
          : "border-dashed border-border/50 bg-muted/30 hover:border-border"
      } ${large ? "px-5 py-5 min-h-[180px] flex flex-col" : "px-4 py-4 min-h-[120px]"}`}
    >
      {/* Persistent subtle gradient wash — gives each tile its own personality */}
      {asset.available && (
        <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${tone.gradient} opacity-[0.04] group-hover/tile:opacity-[0.12] transition-opacity duration-500`} />
      )}
      {/* Decorative corner blob */}
      {asset.available && (
        <motion.div
          animate={{ scale: [1, 1.15, 1], opacity: [0.5, 0.85, 0.5] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          className={`pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br ${tone.gradient} opacity-10 group-hover/tile:opacity-25 blur-2xl transition-opacity duration-500`}
        />
      )}
      {/* Subtle dot pattern */}
      {asset.available && large && (
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: "radial-gradient(circle, currentColor 1px, transparent 1px)",
            backgroundSize: "16px 16px",
          }}
        />
      )}

      <div className="relative flex items-start justify-between">
        <motion.div
          whileHover={{ rotate: -8, scale: 1.08 }}
          transition={{ type: "spring", stiffness: 320, damping: 14 }}
          className={`flex items-center justify-center rounded-2xl bg-gradient-to-br ${asset.available ? tone.gradient : "from-slate-400 to-slate-500"} text-white shadow-lg ${large ? "h-12 w-12 shadow-md" : "h-10 w-10"}`}
          style={asset.available ? { boxShadow: "0 8px 16px -6px rgb(0 0 0 / 0.15)" } : undefined}
        >
          <Icon className={large ? "h-6 w-6" : "h-5 w-5"} />
        </motion.div>
        {!asset.available ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
            <SparklesIcon className="h-2.5 w-2.5" /> Générer
          </span>
        ) : (
          <span className={`inline-flex items-center gap-1 rounded-full ${tone.bg} ${tone.text} border ${tone.border} px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider`}>
            <CheckIcon className="h-2.5 w-2.5" />
            Prêt
          </span>
        )}
      </div>

      <div className={`relative ${large ? "mt-4" : "mt-3"}`}>
        <p className={`font-bold leading-tight ${large ? "text-base" : "text-sm"} ${asset.available ? "text-foreground" : "text-muted-foreground"}`}>
          {asset.label}
        </p>
        <p className={`mt-0.5 font-semibold tabular-nums ${large ? "text-xs" : "text-[11px]"} ${asset.available ? tone.text : "text-muted-foreground/70"}`}>
          {asset.metric}
        </p>
      </div>

      {/* Always-visible footer for large tiles — chevron animates on hover */}
      {large && asset.available && (
        <div className={`relative mt-auto pt-3 flex items-center justify-between text-[10px] font-bold ${tone.text}`}>
          <span className="opacity-70 group-hover/tile:opacity-100 transition-opacity uppercase tracking-wider">
            Ouvrir
          </span>
          <ChevronRightIcon className="h-3.5 w-3.5 group-hover/tile:translate-x-1 transition-transform" />
        </div>
      )}
    </motion.button>
  );
}

// ─── Audio Player (mock) ──────────────────────────────────────────────────────

/**
 * Parse a "MM:SS" or "H:MM:SS" duration string into seconds. Returns 0 on
 * malformed input. Used by transcript-synchronised players.
 */
function parseTimeToSec(time: string): number {
  if (!time) return 0;
  const parts = time.split(":").map((p) => Number(p));
  if (parts.some(Number.isNaN)) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

function formatSec(sec: number): string {
  const total = Math.max(0, Math.floor(sec));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function MockAudioPlayer({ duration }: { duration: string }) {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0.42);
  const [speed, setSpeed] = useState<1 | 1.5 | 2>(1.5);
  const tickRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!playing) {
      if (tickRef.current) clearInterval(tickRef.current);
      return;
    }
    tickRef.current = setInterval(() => {
      setProgress((p) => (p + 0.005 * speed) % 1);
    }, 200);
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
    };
  }, [playing, speed]);

  const fmt = (frac: number) => {
    const total = 45 * 60 + 30; // 45:30
    const sec = Math.floor(frac * total);
    return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
  };

  return (
    <div className="rounded-xl border border-border/60 bg-cyan-500/5 p-3">
      <div className="flex items-center gap-2.5">
        <button
          onClick={() => setPlaying((p) => !p)}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-cyan-600 text-white shadow-md hover:shadow-lg transition-shadow"
        >
          {playing ? <PauseIcon className="h-4 w-4" /> : <PlayIcon className="h-4 w-4 ml-0.5" />}
        </button>
        <div className="flex-1 min-w-0">
          <div className="relative h-1.5 rounded-full bg-cyan-500/15 overflow-hidden">
            <div
              className="absolute left-0 top-0 h-full bg-cyan-600"
              style={{ width: `${progress * 100}%` }}
            />
            <div
              className="absolute top-1/2 -translate-y-1/2 h-3 w-3 rounded-full bg-white shadow-md ring-2 ring-cyan-500"
              style={{ left: `calc(${progress * 100}% - 6px)` }}
            />
          </div>
          <div className="mt-1 flex justify-between text-[10px] font-mono text-muted-foreground">
            <span>{fmt(progress)}</span>
            <span>{duration || "45:30"}</span>
          </div>
        </div>
        <button
          onClick={() => setSpeed((s) => (s === 1 ? 1.5 : s === 1.5 ? 2 : 1))}
          className="flex items-center gap-1 rounded-full border border-border/60 bg-background px-2 py-1 text-[10px] font-bold text-foreground/80 hover:border-cyan-500/40 hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors"
          title="Vitesse de lecture"
        >
          <GaugeIcon className="h-3 w-3" />
          {speed}x
        </button>
        <Volume2Icon className="h-4 w-4 text-muted-foreground" />
      </div>
    </div>
  );
}

// ─── Quiz View ────────────────────────────────────────────────────────────────

type TimerMode = "none" | "per-question" | "total";

interface QuizConfig {
  count: number;
  shuffle: boolean;
  seed: number;
  timerMode: TimerMode;
  /** Seconds — meaning depends on `timerMode` (per-question or total). */
  timerValue: number;
}

function QuizPanel({ quiz, compact = false }: { quiz: QuizQuestion[]; compact?: boolean }) {
  const [config, setConfig] = useState<QuizConfig | null>(null);

  // Build the actual subset of questions for the active session.
  // `seed` forces a recompute when the user re-launches with the same
  // settings (e.g. reshuffle for a new attempt).
  // If the student asks for more questions than the bank holds, we cycle
  // through the bank (re-shuffling each pass) so practice can be as long
  // as they want — we never silently cap their request.
  const subset = useMemo(() => {
    if (!config) return [];
    const wanted = Math.max(1, config.count);
    const out: QuizQuestion[] = [];
    let pool: QuizQuestion[] = [];
    while (out.length < wanted) {
      if (pool.length === 0) {
        pool = [...quiz];
        if (config.shuffle) {
          for (let i = pool.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [pool[i], pool[j]] = [pool[j], pool[i]];
          }
        }
      }
      out.push(pool.shift()!);
    }
    return out;
  // We intentionally include `config.seed` so reshuffles propagate.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config?.count, config?.shuffle, config?.seed, quiz]);

  if (quiz.length === 0) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-border/50 py-10 text-center">
        <HelpCircleIcon className="mx-auto h-8 w-8 text-muted-foreground/40" />
        <p className="mt-2 text-sm font-semibold">Aucune question disponible.</p>
      </div>
    );
  }

  if (!config) {
    return (
      <QuizSetup
        totalAvailable={quiz.length}
        compact={compact}
        onStart={(next) =>
          setConfig({ ...next, seed: Date.now() })
        }
      />
    );
  }

  return (
    <QuizRunner
      key={config.seed}
      quiz={subset}
      compact={compact}
      timerMode={config.timerMode}
      timerValue={config.timerValue}
      onBackToSetup={() => setConfig(null)}
      onRestart={() => setConfig({ ...config, seed: Date.now() })}
    />
  );
}

function QuizSetup({
  totalAvailable,
  compact,
  onStart,
}: {
  totalAvailable: number;
  compact: boolean;
  onStart: (cfg: { count: number; shuffle: boolean; timerMode: TimerMode; timerValue: number }) => void;
}) {
  // Quick presets the student can tap, but they're never a cap — the input
  // accepts any value they type.
  const presets = [5, 10, 20, 30, 50];
  const defaultCount = totalAvailable >= 5 ? 5 : totalAvailable;
  const [count, setCount] = useState(defaultCount);
  const [shuffle, setShuffle] = useState(true);
  const [timerMode, setTimerMode] = useState<TimerMode>("none");
  // Per-question seconds when in "per-question"; total seconds when in "total".
  const [perQuestionSec, setPerQuestionSec] = useState(30);
  const [totalSec, setTotalSec] = useState(5 * 60);

  // Rough time estimate — defaults to ~30s per question, but if a chrono is
  // active we use its real value so the UI stays honest.
  const effectivePerQ = timerMode === "per-question" ? perQuestionSec : 30;
  const estTotalSec = timerMode === "total" ? totalSec : count * effectivePerQ;
  const estMinutes = Math.max(1, Math.round(estTotalSec / 60));
  // Hint when the requested total exceeds what's currently in the bank.
  const willCycle = count > totalAvailable;
  const cycles = willCycle ? Math.ceil(count / totalAvailable) : 1;

  const timerValue = timerMode === "per-question" ? perQuestionSec : timerMode === "total" ? totalSec : 0;
  const launch = () => onStart({ count, shuffle, timerMode, timerValue });

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={compact ? "space-y-4" : "space-y-5 max-w-2xl mx-auto"}
    >
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl border border-pink-500/25 bg-pink-500/[0.06] p-5">
        <motion.div
          animate={{ x: [0, 16, 0], y: [0, -10, 0], scale: [1, 1.08, 1] }}
          transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute -top-12 -right-12 h-36 w-36 rounded-full bg-pink-500/20 blur-3xl"
        />
        <motion.div
          animate={{ x: [0, -12, 0], y: [0, 10, 0] }}
          transition={{ duration: 11, repeat: Infinity, ease: "easeInOut", delay: 1.5 }}
          className="pointer-events-none absolute -bottom-14 -left-10 h-32 w-32 rounded-full bg-fuchsia-500/15 blur-3xl"
        />
        <div className="relative flex items-start gap-3">
          <motion.div
            animate={{ rotate: [0, 8, -8, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            className="flex h-12 w-12 items-center justify-center rounded-2xl bg-pink-600 text-white shadow-md flex-shrink-0"
          >
            <HelpCircleIcon className="h-6 w-6" />
          </motion.div>
          <div className="flex-1 min-w-0">
            <div className="inline-flex items-center gap-1 rounded-full bg-pink-500/15 border border-pink-500/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-pink-700 dark:text-pink-300 mb-1.5">
              <LightbulbIcon className="h-3 w-3" />
              Configure ton quiz
            </div>
            <h3 className="text-xl font-bold leading-tight">Prêt à tester tes connaissances&nbsp;?</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {totalAvailable} questions disponibles · choisis-en autant que tu veux.
            </p>
          </div>
        </div>
      </div>

      {/* Count selector */}
      <div className="rounded-2xl border border-border/60 bg-card p-4">
        <div className="flex items-end justify-between mb-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Nombre de questions</p>
            <p className="text-[10px] text-muted-foreground/70 mt-0.5">≈ {estMinutes} min · ~30s par question</p>
          </div>
          <motion.span
            key={count}
            initial={{ scale: 0.85, opacity: 0.6 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 320, damping: 18 }}
            className="text-3xl font-extrabold text-pink-700 tabular-nums leading-none"
          >
            {count}
          </motion.span>
        </div>

        {/* Free-form input with stepper — student types any number */}
        <div className="flex items-center gap-2 mb-3">
          <button
            type="button"
            onClick={() => setCount((c) => Math.max(1, c - 1))}
            className="inline-flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border border-border bg-muted/40 hover:bg-muted text-foreground/70 hover:text-foreground transition-colors disabled:opacity-30"
            disabled={count <= 1}
            aria-label="Diminuer"
          >
            <span className="text-xl font-bold leading-none">−</span>
          </button>
          <input
            type="number"
            min={1}
            value={count}
            onChange={(e) => {
              const raw = parseInt(e.target.value, 10);
              if (Number.isNaN(raw)) {
                setCount(1);
                return;
              }
              setCount(Math.max(1, raw));
            }}
            onFocus={(e) => e.currentTarget.select()}
            className="flex-1 h-10 rounded-xl border-2 border-pink-500/30 bg-background px-3 text-center text-2xl font-extrabold tabular-nums focus:outline-none focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20 transition-all"
            aria-label="Nombre de questions"
          />
          <button
            type="button"
            onClick={() => setCount((c) => c + 1)}
            className="inline-flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border border-border bg-muted/40 hover:bg-muted text-foreground/70 hover:text-foreground transition-colors"
            aria-label="Augmenter"
          >
            <span className="text-xl font-bold leading-none">+</span>
          </button>
        </div>

        {/* Quick preset chips — taps only, no cap */}
        <div className="flex flex-wrap gap-1.5">
          <span className="text-[10px] text-muted-foreground self-center mr-1 font-semibold">Vite&nbsp;:</span>
          {presets.map((n) => (
            <motion.button
              key={n}
              whileHover={{ scale: 1.05, y: -1 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setCount(n)}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold border transition-all ${
                count === n
                  ? "border-transparent bg-pink-600 text-white shadow-md shadow-pink-500/30"
                  : "border-border/60 bg-muted/30 hover:bg-muted/60 text-foreground/80"
              }`}
            >
              {n}
            </motion.button>
          ))}
        </div>

        {/* Cycling notice when count exceeds bank */}
        {willCycle && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-3 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 px-2.5 py-1.5 text-[10px] text-amber-700 dark:text-amber-300"
          >
            <LightbulbIcon className="h-3 w-3 mt-0.5 flex-shrink-0" />
            <span>
              Le cours contient <strong className="font-bold">{totalAvailable}</strong> question{totalAvailable > 1 ? "s" : ""} unique{totalAvailable > 1 ? "s" : ""}.
              Tu en demandes <strong className="font-bold">{count}</strong> — elles seront répétées sur ~{cycles} tour{cycles > 1 ? "s" : ""} (idéal pour bien mémoriser).
            </span>
          </motion.div>
        )}
      </div>

      {/* Timer (chronomètre) */}
      <div className="rounded-2xl border border-border/60 bg-card p-4">
        <div className="flex items-center justify-between mb-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Chronomètre</p>
          <span className="text-[10px] text-muted-foreground/70">
            {timerMode === "none" ? "Sans pression" : timerMode === "per-question" ? "Par question" : "Total"}
          </span>
        </div>

        {/* Mode pills */}
        <div className="grid grid-cols-3 gap-1.5 mb-3">
          {([
            { id: "none" as const,         label: "Aucun",        sub: "à ton rythme" },
            { id: "per-question" as const, label: "Par question", sub: "auto-suivant" },
            { id: "total" as const,        label: "Total",        sub: "examen blanc" },
          ]).map((m) => {
            const active = timerMode === m.id;
            return (
              <motion.button
                key={m.id}
                type="button"
                whileHover={{ scale: 1.02, y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setTimerMode(m.id)}
                className={`rounded-xl border px-2 py-2 text-left transition-all ${
                  active
                    ? "border-transparent bg-pink-600 text-white shadow-md shadow-pink-500/30"
                    : "border-border/60 bg-muted/30 hover:bg-muted/60 hover:border-border"
                }`}
              >
                <p className="text-xs font-bold leading-tight">{m.label}</p>
                <p className={`text-[9px] mt-0.5 leading-tight ${active ? "text-white/85" : "text-muted-foreground"}`}>
                  {m.sub}
                </p>
              </motion.button>
            );
          })}
        </div>

        {/* Per-question value picker */}
        {timerMode === "per-question" && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-2"
          >
            <div className="flex items-end justify-between">
              <p className="text-[10px] text-muted-foreground">Temps par question</p>
              <span className="text-2xl font-extrabold text-pink-600 dark:text-pink-300 tabular-nums leading-none">
                {perQuestionSec}<span className="text-sm">s</span>
              </span>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] text-muted-foreground self-center mr-1 font-semibold">Vite&nbsp;:</span>
              {[10, 20, 30, 45, 60, 90].map((s) => (
                <motion.button
                  key={s}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setPerQuestionSec(s)}
                  className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold border transition-all ${
                    perQuestionSec === s
                      ? "border-transparent bg-pink-600 text-white shadow-sm"
                      : "border-border/60 bg-muted/30 hover:bg-muted/60 text-foreground/80"
                  }`}
                >
                  {s}s
                </motion.button>
              ))}
            </div>
            <input
              type="range"
              min={5}
              max={180}
              step={5}
              value={perQuestionSec}
              onChange={(e) => setPerQuestionSec(parseInt(e.target.value, 10))}
              className="w-full accent-pink-500 cursor-pointer"
              aria-label="Temps par question (secondes)"
            />
            <div className="flex justify-between text-[9px] text-muted-foreground tabular-nums">
              <span>5s</span>
              <span>3min</span>
            </div>
          </motion.div>
        )}

        {/* Total value picker */}
        {timerMode === "total" && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-2"
          >
            <div className="flex items-end justify-between">
              <p className="text-[10px] text-muted-foreground">Temps total</p>
              <span className="text-2xl font-extrabold text-pink-600 dark:text-pink-300 tabular-nums leading-none">
                {Math.floor(totalSec / 60)}:{String(totalSec % 60).padStart(2, "0")}
              </span>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] text-muted-foreground self-center mr-1 font-semibold">Vite&nbsp;:</span>
              {[
                { s: 60,   label: "1 min" },
                { s: 180,  label: "3 min" },
                { s: 300,  label: "5 min" },
                { s: 600,  label: "10 min" },
                { s: 1200, label: "20 min" },
                { s: 1800, label: "30 min" },
              ].map((p) => (
                <motion.button
                  key={p.s}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setTotalSec(p.s)}
                  className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold border transition-all ${
                    totalSec === p.s
                      ? "border-transparent bg-pink-600 text-white shadow-sm"
                      : "border-border/60 bg-muted/30 hover:bg-muted/60 text-foreground/80"
                  }`}
                >
                  {p.label}
                </motion.button>
              ))}
            </div>
            <input
              type="range"
              min={30}
              max={3600}
              step={30}
              value={totalSec}
              onChange={(e) => setTotalSec(parseInt(e.target.value, 10))}
              className="w-full accent-pink-500 cursor-pointer"
              aria-label="Temps total (secondes)"
            />
            <div className="flex justify-between text-[9px] text-muted-foreground tabular-nums">
              <span>30s</span>
              <span>1h</span>
            </div>
          </motion.div>
        )}
      </div>

      {/* Shuffle toggle */}
      <button
        type="button"
        onClick={() => setShuffle((s) => !s)}
        className={`w-full flex items-center gap-3 rounded-2xl border p-3 transition-all ${
          shuffle
            ? "border-pink-500/40 bg-pink-500/[0.05]"
            : "border-border/60 bg-card hover:border-border"
        }`}
      >
        <motion.div
          animate={shuffle ? { rotate: [0, 18, -18, 0] } : { rotate: 0 }}
          transition={{ duration: 1.4, repeat: shuffle ? Infinity : 0, ease: "easeInOut" }}
          className={`flex h-9 w-9 items-center justify-center rounded-xl flex-shrink-0 transition-colors ${
            shuffle
              ? "bg-pink-600 text-white shadow-md"
              : "bg-muted text-muted-foreground"
          }`}
        >
          <ShuffleIcon className="h-4 w-4" />
        </motion.div>
        <div className="flex-1 text-left min-w-0">
          <p className="text-sm font-bold">{shuffle ? "Ordre aléatoire" : "Ordre du cours"}</p>
          <p className="text-[10px] text-muted-foreground">
            {shuffle ? "Une session unique à chaque tentative" : "Questions dans l'ordre original"}
          </p>
        </div>
        <span
          className={`relative h-5 w-9 rounded-full p-0.5 transition-colors flex-shrink-0 ${
            shuffle ? "bg-pink-500" : "bg-muted-foreground/30"
          }`}
        >
          <motion.span
            animate={{ x: shuffle ? 16 : 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 22 }}
            className="block h-4 w-4 rounded-full bg-white shadow-sm"
          />
        </span>
      </button>

      {/* CTA */}
      <motion.button
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.98 }}
        onClick={launch}
        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-pink-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-pink-500/30 hover:shadow-pink-500/50 transition-shadow"
      >
        <PlayIcon className="h-4 w-4" />
        Lancer le quiz · {count} question{count > 1 ? "s" : ""}
        {timerMode === "per-question" && <span className="opacity-90">· {perQuestionSec}s/q</span>}
        {timerMode === "total" && (
          <span className="opacity-90">· {Math.floor(totalSec / 60)}:{String(totalSec % 60).padStart(2, "0")}</span>
        )}
        <ChevronRightIcon className="h-4 w-4" />
      </motion.button>
    </motion.div>
  );
}

function QuizRunner({
  quiz,
  compact = false,
  timerMode,
  timerValue,
  onBackToSetup,
  onRestart,
}: {
  quiz: QuizQuestion[];
  compact?: boolean;
  timerMode: TimerMode;
  /** Seconds — per question for "per-question", total for "total". */
  timerValue: number;
  onBackToSetup: () => void;
  onRestart: () => void;
}) {
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  // Time remaining — meaning depends on timerMode. 0 when timer disabled.
  const [remaining, setRemaining] = useState(
    timerMode === "per-question" ? timerValue : timerMode === "total" ? timerValue : 0,
  );

  // Reset per-question timer when the question changes
  useEffect(() => {
    if (timerMode === "per-question") {
      setRemaining(timerValue);
    }
    // total timer only resets across runners (key change), not per question
  }, [idx, timerMode, timerValue]);

  // Tick the active timer every second. Pause per-question while the answer
  // is revealed so the student can read the explanation peacefully.
  useEffect(() => {
    if (finished) return;
    if (timerMode === "none") return;
    if (timerMode === "per-question" && picked !== null) return;
    const interval = setInterval(() => {
      setRemaining((r) => Math.max(0, r - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [timerMode, picked, finished]);

  if (quiz.length === 0) return null;
  const q = quiz[idx];
  const isLast = idx === quiz.length - 1;
  const reveal = picked !== null;
  const progressPct = Math.round(((idx + (picked !== null ? 1 : 0)) / quiz.length) * 100);

  const choose = (i: number) => {
    if (reveal) return;
    setPicked(i);
    if (i === q.correctIndex) setScore((s) => s + 1);
  };

  const next = () => {
    if (isLast) {
      const finalScore = score + (picked === q.correctIndex ? 1 : 0);
      toast.success(`Quiz terminé — ${finalScore}/${quiz.length}`);
      setFinished(true);
      return;
    }
    setIdx((i) => i + 1);
    setPicked(null);
  };

  // Auto-advance when per-question timer hits zero (counts as no answer = wrong)
  useEffect(() => {
    if (finished) return;
    if (timerMode !== "per-question") return;
    if (remaining > 0) return;
    if (picked !== null) return; // already answered, waiting for "Suivant"
    if (isLast) {
      toast.message("Temps écoulé pour la dernière question");
      setFinished(true);
    } else {
      toast.message("Temps écoulé — question suivante");
      setIdx((i) => i + 1);
      setPicked(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining]);

  // End the quiz when total timer hits zero
  useEffect(() => {
    if (finished) return;
    if (timerMode !== "total") return;
    if (remaining > 0) return;
    toast.message("Temps total écoulé");
    setFinished(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining]);

  // ─── End screen ──────────────────────────────────────────────────────────
  if (finished) {
    const pct = Math.round((score / quiz.length) * 100);
    const tone =
      pct >= 80 ? { grad: "from-emerald-500 to-teal-500", text: "text-emerald-600 dark:text-emerald-300", emoji: "🎉", label: "Excellent !" }
      : pct >= 60 ? { grad: "from-blue-500 to-cyan-500",  text: "text-blue-600 dark:text-blue-300",       emoji: "👏", label: "Bien joué" }
      : pct >= 40 ? { grad: "from-amber-500 to-orange-500", text: "text-amber-600 dark:text-amber-300",   emoji: "💪", label: "Continue" }
      :              { grad: "from-rose-500 to-pink-500", text: "text-rose-600 dark:text-rose-300",       emoji: "🌱", label: "Reprends doucement" };
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className={compact ? "space-y-4" : "space-y-5 max-w-2xl mx-auto"}
      >
        <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${tone.grad} p-6 text-white text-center shadow-lg`}>
          <div className="pointer-events-none absolute inset-0 opacity-15" style={{ backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)", backgroundSize: "16px 16px" }} />
          <motion.div
            initial={{ scale: 0, rotate: -20 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 220, delay: 0.1 }}
            className="relative text-5xl mb-2"
          >
            {tone.emoji}
          </motion.div>
          <p className="relative text-sm font-bold uppercase tracking-wider opacity-90">{tone.label}</p>
          <p className="relative text-5xl font-extrabold mt-1 tabular-nums">{score}<span className="text-2xl opacity-70">/{quiz.length}</span></p>
          <p className="relative text-xs opacity-90 mt-1">{pct}% de bonnes réponses</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <Button
            size="lg"
            onClick={() => { setIdx(0); setPicked(null); setScore(0); setFinished(false); onRestart(); }}
            className="flex-1 gap-2 bg-pink-600 hover:opacity-90 shadow-md shadow-pink-500/30"
          >
            <RefreshCwIcon className="h-4 w-4" />
            Refaire avec les mêmes paramètres
          </Button>
          <Button size="lg" variant="outline" onClick={onBackToSetup} className="gap-2">
            <SparklesIcon className="h-4 w-4 text-pink-500" />
            Changer les paramètres
          </Button>
        </div>
      </motion.div>
    );
  }

  // ─── In-progress screen ──────────────────────────────────────────────────
  // Timer display values
  const totalPct =
    timerMode === "total" && timerValue > 0
      ? Math.max(0, Math.min(100, (remaining / timerValue) * 100))
      : 100;
  const perQPct =
    timerMode === "per-question" && timerValue > 0
      ? Math.max(0, Math.min(100, (remaining / timerValue) * 100))
      : 0;
  const timerCritical = remaining <= 5 && timerMode !== "none";

  return (
    <div className={compact ? "space-y-3" : "space-y-4 max-w-2xl mx-auto"}>
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <Badge className="bg-pink-500/15 text-pink-700 dark:text-pink-300 border-pink-500/30 gap-1">
            <HelpCircleIcon className="h-3 w-3" /> Question {idx + 1}/{quiz.length}
          </Badge>

          {/* Per-question countdown ring */}
          {timerMode === "per-question" && (
            <div className="relative h-7 w-7 flex-shrink-0" title={`${remaining}s restantes`}>
              <svg viewBox="0 0 36 36" className="h-7 w-7 -rotate-90">
                <circle cx="18" cy="18" r="15" fill="none" strokeWidth="3" className="stroke-muted" />
                <motion.circle
                  cx="18" cy="18" r="15" fill="none" strokeWidth="3" strokeLinecap="round"
                  className={timerCritical ? "stroke-rose-500" : reveal ? "stroke-amber-500" : "stroke-pink-500"}
                  strokeDasharray={2 * Math.PI * 15}
                  animate={{ strokeDashoffset: 2 * Math.PI * 15 * (1 - perQPct / 100) }}
                  transition={{ duration: 0.6, ease: "linear" }}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span
                  className={`text-[9px] font-bold tabular-nums ${
                    timerCritical ? "text-rose-600 dark:text-rose-300" : "text-foreground/80"
                  }`}
                >
                  {remaining}
                </span>
              </div>
            </div>
          )}

          {/* Total countdown badge */}
          {timerMode === "total" && (
            <motion.span
              animate={timerCritical ? { scale: [1, 1.07, 1] } : {}}
              transition={{ duration: 0.7, repeat: timerCritical ? Infinity : 0 }}
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                timerCritical
                  ? "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                  : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
              }`}
              title="Temps total restant"
            >
              ⏱ {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, "0")}
            </motion.span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono text-muted-foreground">Score : {score}/{quiz.length}</span>
          <Button variant="ghost" size="sm" className="h-7 px-2 text-[10px] gap-1" onClick={onBackToSetup} title="Changer les paramètres">
            <SparklesIcon className="h-3 w-3" />
            Réglages
          </Button>
        </div>
      </div>

      {/* Total-time bar (drains red as time runs out) */}
      {timerMode === "total" && (
        <div className="h-1 w-full rounded-full bg-muted overflow-hidden">
          <motion.div
            animate={{ width: `${totalPct}%` }}
            transition={{ duration: 0.6, ease: "linear" }}
            className={`h-full rounded-full ${
              timerCritical
                ? "bg-rose-600"
                : totalPct < 30
                ? "bg-amber-600"
                : "bg-emerald-600"
            }`}
          />
        </div>
      )}

      {/* Question progress bar */}
      <div className="h-1 w-full rounded-full bg-muted overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${progressPct}%` }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="h-full rounded-full bg-pink-600"
        />
      </div>

      <h3 className={`font-bold ${compact ? "text-base" : "text-lg"} leading-tight`}>{q.question}</h3>

      <div className="space-y-2">
        {q.options.map((opt, i) => {
          const isCorrect = i === q.correctIndex;
          const isPicked = picked === i;
          return (
            <motion.button
              key={i}
              whileHover={!reveal ? { x: 2 } : {}}
              whileTap={!reveal ? { scale: 0.98 } : {}}
              onClick={() => choose(i)}
              disabled={reveal}
              className={`w-full text-left rounded-xl border px-3 py-2.5 text-sm transition-all flex items-center gap-2.5 ${
                reveal
                  ? isCorrect
                    ? "border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : isPicked
                      ? "border-rose-500 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                      : "border-border/50 bg-muted/30 text-muted-foreground"
                  : "border-border bg-background hover:border-pink-500/40 hover:bg-pink-500/5"
              }`}
            >
              <span className={`flex h-5 w-5 items-center justify-center rounded-full border text-[10px] font-bold flex-shrink-0 ${
                reveal && isCorrect
                  ? "border-emerald-500 bg-emerald-500 text-white"
                  : reveal && isPicked
                    ? "border-rose-500 bg-rose-500 text-white"
                    : "border-border bg-background text-muted-foreground"
              }`}>
                {reveal && isCorrect ? <CheckIcon className="h-3 w-3" /> : reveal && isPicked ? <XIcon className="h-3 w-3" /> : String.fromCharCode(65 + i)}
              </span>
              <span className="flex-1">{opt}</span>
            </motion.button>
          );
        })}
      </div>

      {reveal && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className={`rounded-xl border px-3 py-2.5 text-xs ${
            picked === q.correctIndex ? "border-emerald-500/30 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300" : "border-amber-500/30 bg-amber-500/5 text-amber-700 dark:text-amber-300"
          } flex gap-2`}
        >
          <LightbulbIcon className="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
          <p>{q.explanation}</p>
        </motion.div>
      )}

      <div className="flex items-center justify-end pt-1">
        <Button
          size="sm"
          disabled={picked === null}
          onClick={next}
          className="gap-1.5 bg-pink-600 hover:opacity-90"
        >
          {isLast ? "Voir le score" : "Suivant"}
          <ChevronRightIcon className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

// ─── Transcription List ───────────────────────────────────────────────────────

function TranscriptionList({ segments, compact }: { segments: TranscriptSegment[]; compact?: boolean }) {
  return (
    <div className={`space-y-3 ${compact ? "" : "max-w-3xl"}`}>
      {segments.map((s) => (
        <motion.div
          key={s.id}
          initial={{ opacity: 0, x: -6 }}
          animate={{ opacity: 1, x: 0 }}
          className="group/seg flex gap-3"
        >
          <div className="flex flex-col items-center pt-0.5">
            <div className={`h-7 w-7 rounded-full ${s.speakerColor} text-white text-[10px] font-bold flex items-center justify-center shadow-sm`}>
              {s.speaker.slice(0, 2).toUpperCase()}
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline gap-2 text-[11px]">
              <span className="font-semibold text-foreground">{s.speaker}</span>
              <span className="font-mono text-muted-foreground">{s.time}</span>
              {s.highlight && (
                <Badge className="h-4 px-1 text-[8px] bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30">
                  ★
                </Badge>
              )}
            </div>
            <p className={`mt-0.5 text-sm text-foreground/85 leading-relaxed ${s.highlight ? "italic" : ""}`}>
              «&nbsp;{s.text}&nbsp;»
            </p>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

// ─── Summary View ─────────────────────────────────────────────────────────────

function SummaryView({ points }: { points: SummaryPoint[] }) {
  return (
    <div className="space-y-3 max-w-3xl">
      {points.map((p, i) => (
        <motion.div
          key={p.title}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.04 }}
        >
          <Card className="border-border/50">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                  {i + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h4 className="text-sm font-bold">{p.title}</h4>
                    {p.tag && (
                      <span className="text-[9px] uppercase tracking-wider text-emerald-700 dark:text-emerald-300 font-semibold">
                        {p.tag}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-foreground/80 leading-relaxed">{p.content}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}

// ─── Mind Map View ────────────────────────────────────────────────────────────

/**
 * Radial mindmap with curved bezier paths radiating from a central node to
 * coloured branch nodes, then to leaves. Falls back to a stacked list on
 * mobile so labels never overlap on narrow viewports.
 */

const MINDMAP_PALETTE = [
  { stroke: "#3b82f6", grad: "from-blue-500 to-cyan-500",       text: "text-blue-700 dark:text-blue-200",     bg: "bg-blue-500/10",     border: "border-blue-500/25" },
  { stroke: "#10b981", grad: "from-emerald-500 to-teal-500",    text: "text-emerald-700 dark:text-emerald-200", bg: "bg-emerald-500/10",  border: "border-emerald-500/25" },
  { stroke: "#f59e0b", grad: "from-amber-500 to-orange-500",    text: "text-amber-700 dark:text-amber-200",   bg: "bg-amber-500/10",    border: "border-amber-500/25" },
  { stroke: "#ec4899", grad: "from-pink-500 to-rose-500",       text: "text-pink-700 dark:text-pink-200",     bg: "bg-pink-500/10",     border: "border-pink-500/25" },
  { stroke: "#8b5cf6", grad: "from-violet-500 to-purple-500",   text: "text-violet-700 dark:text-violet-200", bg: "bg-violet-500/10",   border: "border-violet-500/25" },
  { stroke: "#06b6d4", grad: "from-cyan-500 to-sky-500",        text: "text-cyan-700 dark:text-cyan-200",     bg: "bg-cyan-500/10",     border: "border-cyan-500/25" },
];

function MindMapView({ root }: { root: MindNode }) {
  return (
    <>
      {/* Desktop: radial SVG mindmap */}
      <div className="hidden md:block">
        <RadialMindMap root={root} />
      </div>
      {/* Mobile / narrow: stacked accordion-style */}
      <div className="md:hidden">
        <StackedMindMap root={root} />
      </div>
    </>
  );
}

function RadialMindMap({ root }: { root: MindNode }) {
  const branches = root.children ?? [];
  const N = Math.max(branches.length, 1);
  const [zoom, setZoom] = useState(1);

  // Coordinate space (arbitrary units) — viewBox is auto-fitted to content
  const cx = 0;
  const cy = 0;
  const Rb = 280;
  const Rl = 195;

  // Branch positions distributed evenly starting from top, going clockwise
  const positions = useMemo(
    () =>
      branches.map((branch, i) => {
        const angle = -Math.PI / 2 + (Math.PI * 2 * i) / N;
        return {
          branch,
          angle,
          x: cx + Rb * Math.cos(angle),
          y: cy + Rb * Math.sin(angle),
          color: MINDMAP_PALETTE[i % MINDMAP_PALETTE.length],
        };
      }),
    [branches, N]
  );

  // Leaf position: fan within the branch's own sector, biased outward
  const getLeafPosition = (bp: typeof positions[number], leafIdx: number, leafCount: number) => {
    const sectorAngle = (Math.PI * 2) / N;
    const fanAngle = Math.min(Math.PI / 2.6, sectorAngle * 0.7);
    const t = leafCount === 1 ? 0 : leafIdx / (leafCount - 1) - 0.5;
    const leafAngle = bp.angle + t * fanAngle;
    return {
      x: bp.x + Rl * Math.cos(leafAngle),
      y: bp.y + Rl * Math.sin(leafAngle),
      angle: leafAngle,
    };
  };

  // ─── Auto-fit viewBox ────────────────────────────────────────────────
  // Walk every visible node (center, branches, leaves) and compute the
  // smallest box that contains them all, plus padding for the labels.
  const allPoints: { x: number; y: number }[] = [
    { x: cx, y: cy },
    ...positions.map((p) => ({ x: p.x, y: p.y })),
    ...positions.flatMap((bp) => {
      const leaves = bp.branch.children ?? [];
      return leaves.map((_, li) => getLeafPosition(bp, li, leaves.length));
    }),
  ];
  const padding = 130; // extra room for label width / pop-in scale
  const minX = Math.min(...allPoints.map((p) => p.x)) - padding;
  const maxX = Math.max(...allPoints.map((p) => p.x)) + padding;
  const minY = Math.min(...allPoints.map((p) => p.y)) - padding;
  const maxY = Math.max(...allPoints.map((p) => p.y)) + padding;
  const bbW = maxX - minX;
  const bbH = maxY - minY;

  // Helpers to project SVG coords → percentage in the rendered container
  const xPct = (x: number) => ((x - minX) / bbW) * 100;
  const yPct = (y: number) => ((y - minY) / bbH) * 100;

  // Smooth cubic bezier from center to a branch — slight S-curve via
  // perpendicular bias so the line "swooshes" rather than going straight.
  const branchPath = (bp: typeof positions[number]) => {
    const dx = bp.x - cx;
    const dy = bp.y - cy;
    const len = Math.hypot(dx, dy) || 1;
    // Perpendicular unit vector (rotated 90° counter-clockwise)
    const px = -dy / len;
    const py = dx / len;
    const off = 36;
    const c1x = cx + dx * 0.32 + px * off;
    const c1y = cy + dy * 0.32 + py * off;
    const c2x = cx + dx * 0.68 - px * off;
    const c2y = cy + dy * 0.68 - py * off;
    return `M ${cx},${cy} C ${c1x},${c1y} ${c2x},${c2y} ${bp.x},${bp.y}`;
  };

  // Quadratic bezier from branch to leaf — gentler curve
  const leafPath = (bp: typeof positions[number], lx: number, ly: number) => {
    const mx = (bp.x + lx) / 2;
    const my = (bp.y + ly) / 2;
    const dx = lx - bp.x;
    const dy = ly - bp.y;
    const len = Math.hypot(dx, dy) || 1;
    const px = (-dy / len) * 14;
    const py = (dx / len) * 14;
    return `M ${bp.x},${bp.y} Q ${mx + px},${my + py} ${lx},${ly}`;
  };

  // Keep the aspect ratio strictly preserved: when maxHeight kicks in, the
  // browser would otherwise distort the box and the SVG (which centers its
  // content) ends up smaller than the box, while the HTML labels stay at the
  // box's full width — that mismatch is what made the curves "miss" the
  // branch / leaf labels. Capping maxWidth proportionally fixes it.
  const aspect = bbW / bbH;
  const heightCap = "min(70vh, 720px)";

  return (
    <div
      className="relative w-full mx-auto overflow-hidden rounded-2xl border border-border/40 bg-muted/20"
      style={{
        aspectRatio: `${bbW} / ${bbH}`,
        maxHeight: heightCap,
        maxWidth: `calc(${heightCap} * ${aspect})`,
      }}
    >
      {/* Zoom controls — top-right, floating above the canvas */}
      <div className="absolute top-3 right-3 z-20 flex flex-col gap-1 rounded-xl border border-border/60 bg-background/90 backdrop-blur-sm shadow-md p-1">
        <button
          onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.2).toFixed(2)))}
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          title="Zoom +"
        >
          <span className="text-base font-bold leading-none">＋</span>
        </button>
        <div className="text-center text-[9px] font-mono text-muted-foreground/70 tabular-nums">
          {Math.round(zoom * 100)}%
        </div>
        <button
          onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.2).toFixed(2)))}
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          title="Zoom −"
        >
          <span className="text-base font-bold leading-none">−</span>
        </button>
        <button
          onClick={() => setZoom(1)}
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors border-t border-border/40"
          title="Réinitialiser le zoom (100%)"
        >
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M3 8V5a2 2 0 0 1 2-2h3" />
            <path d="M21 8V5a2 2 0 0 0-2-2h-3" />
            <path d="M3 16v3a2 2 0 0 0 2 2h3" />
            <path d="M21 16v3a2 2 0 0 1-2 2h-3" />
          </svg>
        </button>
      </div>

      {/* Inner zoom container — both SVG paths and HTML labels scale together */}
      <div
        className="absolute inset-0 origin-center transition-transform duration-200 ease-out"
        style={{ transform: `scale(${zoom})` }}
      >
      <svg viewBox={`${minX} ${minY} ${bbW} ${bbH}`} className="absolute inset-0 w-full h-full overflow-visible">
        <defs>
          {/* Soft dot grid background */}
          <pattern id="mind-dots" x="0" y="0" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1" fill="currentColor" opacity="0.06" />
          </pattern>
          {/* Drop shadow for branches */}
          <filter id="mind-soft-shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="3" />
            <feOffset dx="0" dy="2" />
            <feComponentTransfer><feFuncA type="linear" slope="0.25" /></feComponentTransfer>
            <feMerge>
              <feMergeNode />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Background dot grid */}
        <rect width="100%" height="100%" fill="url(#mind-dots)" className="text-foreground" />

        {/* Branch curves (drawn first, leaves on top of them) */}
        {positions.map((bp, i) => (
          <motion.path
            key={`branch-${i}`}
            d={branchPath(bp)}
            fill="none"
            stroke={bp.color.stroke}
            strokeWidth={6}
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.15 + i * 0.08, ease: "easeOut" }}
            style={{ filter: "url(#mind-soft-shadow)" }}
          />
        ))}

        {/* Leaf curves */}
        {positions.map((bp, bi) => {
          const leaves = bp.branch.children ?? [];
          return leaves.map((_, li) => {
            const lp = getLeafPosition(bp, li, leaves.length);
            return (
              <motion.path
                key={`leaf-path-${bi}-${li}`}
                d={leafPath(bp, lp.x, lp.y)}
                fill="none"
                stroke={bp.color.stroke}
                strokeOpacity={0.7}
                strokeWidth={3.5}
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.5, delay: 0.55 + bi * 0.08 + li * 0.05, ease: "easeOut" }}
              />
            );
          });
        })}

        {/* End-of-branch coloured dots */}
        {positions.map((bp, i) => (
          <motion.circle
            key={`branch-dot-${i}`}
            cx={bp.x}
            cy={bp.y}
            r={6}
            fill={bp.color.stroke}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.65 + i * 0.08, type: "spring", stiffness: 320 }}
          />
        ))}

        {/* End-of-leaf small dots */}
        {positions.map((bp, bi) => {
          const leaves = bp.branch.children ?? [];
          return leaves.map((_, li) => {
            const lp = getLeafPosition(bp, li, leaves.length);
            return (
              <motion.circle
                key={`leaf-dot-${bi}-${li}`}
                cx={lp.x}
                cy={lp.y}
                r={4}
                fill={bp.color.stroke}
                fillOpacity={0.6}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 1 + bi * 0.08 + li * 0.05, type: "spring", stiffness: 320 }}
              />
            );
          });
        })}
      </svg>

      {/* HTML overlay for crisp text labels */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Central node */}
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 220, damping: 18, delay: 0.05 }}
          className="absolute pointer-events-auto"
          style={{ left: `${xPct(cx)}%`, top: `${yPct(cy)}%`, transform: "translate(-50%, -50%)" }}
        >
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-violet-600 blur-2xl opacity-50" />
            <div className="relative rounded-full bg-violet-600 px-6 py-3.5 text-white font-bold text-base shadow-2xl ring-[5px] ring-background">
              <span className="flex items-center gap-1.5">
                <span className="text-lg">🧠</span>
                {root.label}
              </span>
            </div>
          </div>
        </motion.div>

        {/* Branch labels */}
        {positions.map((bp, i) => (
          <motion.div
            key={`branch-label-${i}`}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 220, damping: 18, delay: 0.7 + i * 0.08 }}
            className="absolute pointer-events-auto"
            style={{
              left: `${xPct(bp.x)}%`,
              top: `${yPct(bp.y)}%`,
              transform: "translate(-50%, -50%)",
            }}
          >
            <div
              className={`inline-flex items-center gap-1.5 rounded-full bg-gradient-to-br ${bp.color.grad} px-3.5 py-1.5 text-white font-bold text-[13px] shadow-xl ring-[3px] ring-background whitespace-nowrap`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-white/80" />
              {bp.branch.label}
            </div>
          </motion.div>
        ))}

        {/* Leaf labels */}
        {positions.map((bp, bi) => {
          const leaves = bp.branch.children ?? [];
          return leaves.map((leaf, li) => {
            const lp = getLeafPosition(bp, li, leaves.length);
            // Dynamic max-width to avoid overflow on small leaves count
            return (
              <motion.div
                key={`leaf-label-${bi}-${li}`}
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, delay: 1.05 + bi * 0.08 + li * 0.05 }}
                className="absolute pointer-events-auto"
                style={{
                  left: `${xPct(lp.x)}%`,
                  top: `${yPct(lp.y)}%`,
                  transform: "translate(-50%, -50%)",
                }}
              >
                <div
                  className={`inline-block max-w-[160px] truncate rounded-lg ${bp.color.bg} ${bp.color.text} border ${bp.color.border} px-2 py-1 text-[11.5px] font-semibold shadow-sm hover:scale-105 hover:shadow-md transition-all`}
                  title={leaf.label}
                >
                  {leaf.label}
                </div>
              </motion.div>
            );
          });
        })}
      </div>
      </div>
    </div>
  );
}

function StackedMindMap({ root }: { root: MindNode }) {
  const branches = root.children ?? [];
  return (
    <div className="space-y-3">
      {/* Central node */}
      <div className="flex justify-center">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-violet-600 px-5 py-2.5 text-white font-bold shadow-xl">
          <span>🧠</span>
          {root.label}
        </div>
      </div>
      {branches.map((branch, i) => {
        const c = MINDMAP_PALETTE[i % MINDMAP_PALETTE.length];
        const leaves = branch.children ?? [];
        return (
          <motion.div
            key={branch.label}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.05 + i * 0.05 }}
            className={`relative rounded-2xl border ${c.border} ${c.bg} p-3.5 pl-5`}
          >
            {/* Vertical accent line */}
            <span className={`absolute left-0 top-3 bottom-3 w-1 rounded-full bg-gradient-to-b ${c.grad}`} />
            <div className="flex items-center gap-2 mb-2">
              <div className={`flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br ${c.grad} text-white text-[10px] font-bold shadow-md`}>
                {i + 1}
              </div>
              <h4 className={`text-sm font-bold ${c.text}`}>{branch.label}</h4>
            </div>
            <div className="flex flex-wrap gap-1.5 ml-9">
              {leaves.map((leaf) => (
                <span
                  key={leaf.label}
                  className={`inline-flex items-center gap-1 rounded-md ${c.bg} border ${c.border} px-2 py-0.5 text-[11px] font-semibold ${c.text}`}
                >
                  <ChevronRightIcon className="h-2.5 w-2.5 opacity-60" />
                  {leaf.label}
                </span>
              ))}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

// ─── Tasks ────────────────────────────────────────────────────────────────────

function TasksView({ initial }: { initial: StudyTask[] }) {
  const [tasks, setTasks] = useState(initial);
  const toggle = (id: string) => setTasks((ts) => ts.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  return (
    <div className="space-y-2 max-w-2xl">
      {tasks.map((task, i) => (
        <motion.label
          key={task.id}
          initial={{ opacity: 0, x: -4 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.04 }}
          className="flex items-start gap-3 rounded-xl border border-border/50 bg-card hover:border-amber-500/30 transition-colors px-3 py-2.5 cursor-pointer"
        >
          <button
            onClick={(e) => { e.preventDefault(); toggle(task.id); }}
            className={`mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-md border ${task.done ? "border-emerald-500 bg-emerald-500" : "border-border"}`}
          >
            {task.done && <CheckIcon className="h-3 w-3 text-white" />}
          </button>
          <span className={`text-sm flex-1 ${task.done ? "line-through text-muted-foreground" : "text-foreground/90"}`}>
            {task.text}
          </span>
        </motion.label>
      ))}
    </div>
  );
}

// ─── Translation ──────────────────────────────────────────────────────────────

const LANG_META: Record<Lang, { flag: string; label: string; code: string }> = {
  fr: { flag: "🇫🇷", label: "Français", code: "FR" },
  en: { flag: "🇬🇧", label: "English",  code: "EN" },
  es: { flag: "🇪🇸", label: "Español",  code: "ES" },
  de: { flag: "🇩🇪", label: "Deutsch",  code: "DE" },
  it: { flag: "🇮🇹", label: "Italiano", code: "IT" },
  pt: { flag: "🇵🇹", label: "Português", code: "PT" },
};

const LANG_ORDER: Lang[] = ["fr", "en", "es", "de", "it", "pt"];

/** Compact picker — shows all available languages as flag chips. */
function LangChipPicker({
  available,
  value,
  exclude,
  onChange,
  accentClass,
}: {
  available: Lang[];
  value: Lang;
  exclude?: Lang;
  onChange: (lang: Lang) => void;
  accentClass: string; // gradient for the active chip
}) {
  return (
    <div className="flex items-center gap-0.5 rounded-full border border-border/60 bg-background p-0.5">
      {available.map((code) => {
        const meta = LANG_META[code];
        const active = value === code;
        const disabled = exclude === code;
        return (
          <button
            key={code}
            onClick={() => !disabled && onChange(code)}
            disabled={disabled}
            className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold transition-all ${
              active
                ? `${accentClass} text-white shadow-sm`
                : disabled
                  ? "text-muted-foreground/40 cursor-not-allowed line-through"
                  : "text-muted-foreground hover:text-foreground"
            }`}
            title={disabled ? `Déjà utilisée comme ${exclude === value ? "cible" : "source"}` : `${meta.label}`}
          >
            <span className="text-sm leading-none">{meta.flag}</span>
            {meta.code}
          </button>
        );
      })}
    </div>
  );
}

function TranslationView({
  data,
  duration,
  compact = false,
}: {
  data: TranslationData;
  duration: string;
  compact?: boolean;
}) {
  // ─── Audio playback (synchronised with the transcript) ──────────────────
  // The recording's timestamps drive everything: a tick advances `currentSec`,
  // and we derive the "active" segment from it. Click on a segment to seek.
  const segmentSeconds = useMemo(
    () => data.segments.map((s) => parseTimeToSec(s.time)),
    [data.segments],
  );

  // Total duration = max of (audio metadata, last segment + 30s buffer). This
  // keeps the player usable even when the recording's `duration` field is
  // shorter than the last transcript timestamp (e.g. test fixtures, or
  // truncated mp3s).
  const totalSec = useMemo(() => {
    const fromMeta = parseTimeToSec(duration);
    const fromSegments = segmentSeconds.length > 0
      ? segmentSeconds[segmentSeconds.length - 1] + 30
      : 0;
    return Math.max(fromMeta, fromSegments, 60);
  }, [duration, segmentSeconds]);

  const [currentSec, setCurrentSec] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<1 | 1.25 | 1.5 | 2>(1);

  const activeIdx = useMemo(() => {
    let last = -1;
    for (let i = 0; i < segmentSeconds.length; i++) {
      if (segmentSeconds[i] <= currentSec) last = i;
      else break;
    }
    return last;
  }, [segmentSeconds, currentSec]);

  // Tick: advance time at `speed` while playing, stop at the end.
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setCurrentSec((c) => {
        const next = c + 0.2 * speed;
        if (next >= totalSec) {
          setPlaying(false);
          return totalSec;
        }
        return next;
      });
    }, 200);
    return () => clearInterval(id);
  }, [playing, speed, totalSec]);

  // Auto-scroll the active segment into view (smooth) while playing.
  const segmentRefs = useRef<Record<string, HTMLDivElement | null>>({});
  useEffect(() => {
    if (!playing) return;
    const seg = data.segments[activeIdx];
    if (!seg) return;
    const node = segmentRefs.current[seg.id];
    node?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [activeIdx, playing, data.segments]);

  const seekToSegment = (i: number) => {
    setCurrentSec(segmentSeconds[i] ?? 0);
    setPlaying(true);
  };

  const seekToFraction = (frac: number) => {
    setCurrentSec(Math.max(0, Math.min(totalSec, frac * totalSec)));
  };

  // Available languages = union of keys present in any segment's `texts`
  const availableLangs = useMemo<Lang[]>(() => {
    const set = new Set<Lang>();
    data.segments.forEach((s) => {
      (Object.keys(s.texts) as Lang[]).forEach((k) => set.add(k));
    });
    return LANG_ORDER.filter((k) => set.has(k));
  }, [data.segments]);

  const [source, setSource] = useState<Lang>(data.defaultSource);
  const [target, setTarget] = useState<Lang>(() => availableLangs.find((l) => l !== data.defaultSource) ?? "en");
  const [layout, setLayout] = useState<"side" | "stacked">(compact ? "stacked" : "side");

  const sourceMeta = LANG_META[source];
  const targetMeta = LANG_META[target];

  // Auto-resolve collisions: if user picks the same lang for source & target,
  // shift the other one to the next available language.
  const handlePickSource = (lang: Lang) => {
    if (lang === target) {
      const next = availableLangs.find((l) => l !== lang);
      if (next) setTarget(next);
    }
    setSource(lang);
  };
  const handlePickTarget = (lang: Lang) => {
    if (lang === source) {
      const next = availableLangs.find((l) => l !== lang);
      if (next) setSource(next);
    }
    setTarget(lang);
  };

  const swap = () => {
    const oldSource = source;
    setSource(target);
    setTarget(oldSource);
  };

  const copyOne = (s: TranslationSegment) => {
    const src = s.texts[source] ?? "—";
    const tgt = s.texts[target] ?? "—";
    navigator.clipboard.writeText(`${sourceMeta.code} : ${src}\n${targetMeta.code} : ${tgt}`);
    toast.success("Segment copié");
  };

  return (
    <div className={`space-y-4 ${compact ? "" : "max-w-5xl"}`}>
      {/* ── Header bar ─────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-indigo-500/20 bg-indigo-500/5 px-4 py-3">
        {/* Source */}
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Source</span>
          <LangChipPicker
            available={availableLangs}
            value={source}
            exclude={target}
            onChange={handlePickSource}
            accentClass="bg-violet-600"
          />
        </div>

        {/* Swap */}
        <button
          onClick={swap}
          className="group/swap flex h-8 w-8 items-center justify-center rounded-full border border-indigo-500/30 bg-background text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/10 hover:border-indigo-500 transition-all"
          title="Inverser source ↔ cible"
          aria-label="Inverser source ↔ cible"
        >
          <motion.div whileTap={{ rotate: 180 }} transition={{ duration: 0.4 }}>
            <ArrowLeftRightIcon className="h-3.5 w-3.5" />
          </motion.div>
        </button>

        {/* Target */}
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Cible</span>
          <LangChipPicker
            available={availableLangs}
            value={target}
            exclude={source}
            onChange={handlePickTarget}
            accentClass="bg-gradient-to-r from-indigo-500 to-blue-500"
          />
        </div>

        {/* Layout toggle on right */}
        {!compact && (
          <div className="ml-auto hidden md:flex items-center gap-0.5 rounded-full border border-border/60 bg-background p-0.5">
            <button
              onClick={() => setLayout("side")}
              className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold transition-all ${
                layout === "side" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
              }`}
              title="Vue côte à côte"
            >
              <ColumnsIcon className="h-3 w-3" />
              Côte à côte
            </button>
            <button
              onClick={() => setLayout("stacked")}
              className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold transition-all ${
                layout === "stacked" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
              }`}
              title="Vue empilée"
            >
              <RowsIcon className="h-3 w-3" />
              Empilée
            </button>
          </div>
        )}
      </div>

      {/* ── Synchronised audio player ──────────────────────────────────── */}
      <div className="rounded-2xl border border-cyan-500/25 bg-cyan-500/[0.06] p-3 sm:p-4">
        <div className="flex items-center gap-3">
          {/* Play/pause */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.94 }}
            onClick={() => setPlaying((p) => !p)}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-cyan-600 text-white shadow-lg shadow-cyan-500/30 hover:shadow-cyan-500/50 transition-shadow flex-shrink-0"
            aria-label={playing ? "Pause" : "Lecture"}
          >
            {playing ? <PauseIcon className="h-5 w-5" /> : <PlayIcon className="h-5 w-5 ml-0.5" />}
          </motion.button>

          {/* Progress + segment markers */}
          <div className="flex-1 min-w-0">
            <button
              type="button"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const frac = (e.clientX - rect.left) / rect.width;
                seekToFraction(frac);
              }}
              className="relative w-full h-2.5 rounded-full bg-cyan-500/15 overflow-hidden cursor-pointer group/track"
              aria-label="Barre de progression"
            >
              {/* Fill */}
              <div
                className="absolute left-0 top-0 h-full bg-cyan-600"
                style={{ width: `${(currentSec / totalSec) * 100}%` }}
              />
              {/* Segment markers — small ticks the student can spot */}
              {segmentSeconds.map((sec, i) => {
                const pct = (sec / totalSec) * 100;
                if (pct < 0 || pct > 100) return null;
                return (
                  <span
                    key={i}
                    className={`absolute top-0 h-full w-px ${i === activeIdx ? "bg-blue-700/70" : "bg-cyan-700/40"}`}
                    style={{ left: `${pct}%` }}
                  />
                );
              })}
              {/* Thumb */}
              <span
                className="absolute top-1/2 -translate-y-1/2 h-3.5 w-3.5 rounded-full bg-white shadow-md ring-2 ring-cyan-500 group-hover/track:scale-110 transition-transform"
                style={{ left: `calc(${(currentSec / totalSec) * 100}% - 7px)` }}
              />
            </button>
            <div className="mt-1 flex justify-between text-[10px] font-mono text-muted-foreground tabular-nums">
              <span>{formatSec(currentSec)}</span>
              <span>{formatSec(totalSec)}</span>
            </div>
          </div>

          {/* Speed */}
          <button
            type="button"
            onClick={() => setSpeed((s) => (s === 1 ? 1.25 : s === 1.25 ? 1.5 : s === 1.5 ? 2 : 1))}
            className="flex items-center gap-1 rounded-full border border-border/60 bg-background px-2 py-1 text-[10px] font-bold text-foreground/80 hover:border-cyan-500/40 hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors flex-shrink-0"
            title="Vitesse de lecture"
          >
            <GaugeIcon className="h-3 w-3" />
            {speed}×
          </button>
          <Volume2Icon className="h-4 w-4 text-muted-foreground hidden sm:block flex-shrink-0" />
        </div>

        {/* Now-playing strip — what's being said right now in source/target */}
        {activeIdx >= 0 && (
          <motion.div
            key={data.segments[activeIdx]?.id}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="mt-2.5 flex items-start gap-2 rounded-lg bg-background/60 border border-cyan-500/20 px-2.5 py-2"
          >
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full ${data.segments[activeIdx].speakerColor} text-white text-[9px] font-bold flex-shrink-0`}
            >
              {data.segments[activeIdx].speaker.slice(0, 2).toUpperCase()}
            </span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                <span className="font-semibold">{data.segments[activeIdx].speaker}</span>
                <span className="font-mono">{data.segments[activeIdx].time}</span>
                <motion.span
                  animate={{ opacity: [0.4, 1, 0.4] }}
                  transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
                  className="ml-auto inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-300"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-500" />
                  En cours
                </motion.span>
              </div>
              <p className="text-xs leading-snug text-foreground/85 mt-0.5 line-clamp-2">
                {data.segments[activeIdx].texts[target] ?? data.segments[activeIdx].texts[source] ?? "—"}
              </p>
            </div>
          </motion.div>
        )}
      </div>

      {/* ── Column headers (only on side-by-side) ──────────────────────── */}
      {layout === "side" && !compact && (
        <div className="hidden md:grid grid-cols-[88px_1fr_24px_1fr] gap-3 px-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/70">Time</div>
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-foreground/70">
            <span className="text-sm leading-none">{sourceMeta.flag}</span>
            {sourceMeta.label}
          </div>
          <div />
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-foreground/70">
            <span className="text-sm leading-none">{targetMeta.flag}</span>
            {targetMeta.label}
          </div>
        </div>
      )}

      {/* ── Segments ───────────────────────────────────────────────────── */}
      <div className="space-y-2.5">
        {data.segments.map((s, i) => {
          const srcText = s.texts[source] ?? "—";
          const tgtText = s.texts[target] ?? "—";

          const isActive = i === activeIdx;
          if (layout === "stacked" || compact) {
            return (
              <motion.div
                key={s.id}
                ref={(el) => { segmentRefs.current[s.id] = el; }}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                role="button"
                tabIndex={0}
                onClick={() => seekToSegment(i)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    seekToSegment(i);
                  }
                }}
                title="Cliquer pour écouter à partir d'ici"
                className={`group/seg relative rounded-xl border overflow-hidden transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/40 ${
                  isActive
                    ? "border-cyan-500/60 bg-cyan-500/[0.06] shadow-md shadow-cyan-500/15"
                    : "border-border/50 bg-card hover:border-cyan-500/40 hover:bg-cyan-500/[0.02]"
                }`}
              >
                {/* Active accent strip */}
                {isActive && (
                  <span className="absolute left-0 top-0 bottom-0 w-1 bg-cyan-500" />
                )}
                {/* Speaker + time header */}
                <div className="flex items-center gap-2 border-b border-border/40 bg-muted/30 px-3 py-1.5">
                  <span className={`h-5 w-5 rounded-full ${s.speakerColor} text-white text-[9px] font-bold flex items-center justify-center`}>
                    {s.speaker.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="text-[11px] font-semibold">{s.speaker}</span>
                  <span className="text-[10px] font-mono text-muted-foreground">{s.time}</span>
                  {isActive && (
                    <motion.span
                      animate={{ scale: [1, 1.3, 1], opacity: [0.6, 1, 0.6] }}
                      transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
                      className="inline-block h-1.5 w-1.5 rounded-full bg-cyan-500 shadow-sm shadow-cyan-500/60"
                    />
                  )}
                  <div className="ml-auto flex items-center gap-1 opacity-0 group-hover/seg:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => { e.stopPropagation(); copyOne(s); }}
                      className="h-6 w-6 inline-flex items-center justify-center rounded-md text-muted-foreground hover:bg-background hover:text-foreground transition-colors"
                      title="Copier le segment"
                    >
                      <CopyIcon className="h-3 w-3" />
                    </button>
                  </div>
                </div>
                {/* Source row */}
                <div className="flex gap-2 px-3 py-2 border-b border-border/30">
                  <span className={`text-[10px] font-bold uppercase tracking-wider mt-0.5 w-7 flex-shrink-0 ${srcText === "—" ? "text-muted-foreground" : "text-violet-600 dark:text-violet-300"}`}>
                    {sourceMeta.code}
                  </span>
                  <p className={`text-sm flex-1 leading-relaxed ${srcText === "—" ? "italic text-muted-foreground" : "text-foreground/90"}`}>
                    {srcText}
                  </p>
                </div>
                {/* Target row */}
                <div className="flex gap-2 px-3 py-2 bg-indigo-500/5">
                  <span className={`text-[10px] font-bold uppercase tracking-wider mt-0.5 w-7 flex-shrink-0 ${
                    tgtText === "—" ? "text-muted-foreground" : "text-indigo-600 dark:text-indigo-300"
                  }`}>
                    {targetMeta.code}
                  </span>
                  <p className={`text-sm flex-1 leading-relaxed ${
                    tgtText === "—" ? "italic text-muted-foreground" : "text-foreground/90"
                  }`}>
                    {tgtText}
                  </p>
                </div>
              </motion.div>
            );
          }

          // Side-by-side layout
          return (
            <motion.div
              key={s.id}
              ref={(el) => { segmentRefs.current[s.id] = el; }}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              role="button"
              tabIndex={0}
              onClick={() => seekToSegment(i)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  seekToSegment(i);
                }
              }}
              title="Cliquer pour écouter à partir d'ici"
              className={`group/seg relative grid grid-cols-1 md:grid-cols-[88px_1fr_24px_1fr] gap-3 items-start rounded-xl border transition-all px-3 py-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/40 ${
                isActive
                  ? "border-cyan-500/60 bg-cyan-500/[0.06] shadow-md shadow-cyan-500/15"
                  : "border-border/50 bg-card hover:border-cyan-500/40 hover:bg-cyan-500/[0.02]"
              }`}
            >
              {/* Active accent strip */}
              {isActive && (
                <span className="absolute left-0 top-2 bottom-2 w-1 rounded-full bg-cyan-500" />
              )}
              {/* Time + speaker */}
              <div className="flex md:flex-col items-center md:items-start gap-2 md:gap-1 md:pt-0.5">
                <span
                  className={`h-6 w-6 rounded-full ${s.speakerColor} text-white text-[9px] font-bold flex items-center justify-center flex-shrink-0`}
                >
                  {s.speaker.slice(0, 2).toUpperCase()}
                </span>
                <div className="flex flex-col leading-tight min-w-0">
                  <span className="text-[10px] font-semibold truncate inline-flex items-center gap-1">
                    {s.speaker}
                    {isActive && (
                      <motion.span
                        animate={{ opacity: [0.5, 1, 0.5] }}
                        transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
                        className="inline-block h-1.5 w-1.5 rounded-full bg-cyan-500 shadow-sm shadow-cyan-500/60"
                      />
                    )}
                  </span>
                  <span className="text-[10px] font-mono text-muted-foreground">{s.time}</span>
                </div>
              </div>

              {/* Source text */}
              <div className="min-w-0">
                <p className={`text-sm leading-relaxed ${
                  srcText === "—" ? "italic text-muted-foreground" : "text-foreground/90"
                }`}>
                  {srcText}
                </p>
              </div>

              {/* Arrow */}
              <div className="hidden md:flex items-center justify-center pt-0.5">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-indigo-500/10 text-indigo-500">
                  <ChevronRightIcon className="h-3 w-3" />
                </span>
              </div>

              {/* Target text */}
              <div className="min-w-0 relative">
                <p className={`text-sm leading-relaxed ${
                  tgtText === "—" ? "italic text-muted-foreground" : "text-foreground/90"
                }`}>
                  {tgtText}
                </p>
                <button
                  onClick={(e) => { e.stopPropagation(); copyOne(s); }}
                  className="absolute -top-1 -right-1 h-6 w-6 inline-flex items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors opacity-0 group-hover/seg:opacity-100"
                  title="Copier le segment"
                >
                  <CopyIcon className="h-3 w-3" />
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* ── Footer hint ────────────────────────────────────────────────── */}
      <div className="flex items-center gap-2 rounded-xl border border-indigo-500/20 bg-indigo-500/5 px-4 py-2.5 text-[11px] text-foreground/80">
        <LightbulbIcon className="h-3.5 w-3.5 flex-shrink-0 text-indigo-500" />
        <span>
          Choisis librement la <span className="font-semibold text-violet-600 dark:text-violet-300">source</span>
          &nbsp;et la <span className="font-semibold text-indigo-600 dark:text-indigo-300">cible</span>,
          ou clique <ArrowLeftRightIcon className="inline h-3 w-3 mx-0.5 align-text-bottom" /> pour inverser instantanément.
        </span>
      </div>
    </div>
  );
}


// ─── Specialized views (per academic discipline) ──────────────────────────────

function FormulasView({ items }: { items: FormulaItem[] }) {
  if (!items.length) return <EmptySpecialized icon="📐" label="formules" />;
  return (
    <div className="grid gap-3 max-w-4xl md:grid-cols-2">
      {items.map((f, i) => (
        <motion.div
          key={f.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.04 }}
          className="rounded-2xl border border-blue-500/25 bg-blue-500/5 p-4 hover:border-blue-500/50 hover:shadow-md transition-all"
        >
          <div className="flex items-start gap-2 mb-2">
            <span className="text-base">📐</span>
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-bold leading-tight">{f.name}</h4>
              {f.context && <p className="text-[10px] text-muted-foreground">{f.context}</p>}
            </div>
          </div>
          <div className="rounded-xl border border-blue-500/30 bg-white/70 dark:bg-slate-950/40 px-3 py-2.5 my-2 font-mono text-base text-blue-700 dark:text-blue-200 text-center break-words">
            {f.formula}
          </div>
          {f.variables.length > 0 && (
            <div className="space-y-0.5 mb-2">
              {f.variables.map((v, vi) => (
                <div key={vi} className="flex items-baseline gap-2 text-[11px]">
                  <span className="font-mono text-blue-600 dark:text-blue-300 font-semibold flex-shrink-0">{v.symbol}</span>
                  <span className="text-muted-foreground">{v.meaning}</span>
                </div>
              ))}
            </div>
          )}
          {f.example && (
            <div className="rounded-md border-l-2 border-emerald-500/50 bg-emerald-500/5 px-2.5 py-1.5 text-[11px]">
              <span className="font-bold text-emerald-700 dark:text-emerald-300">Ex : </span>
              <span className="text-foreground/80">{f.example}</span>
            </div>
          )}
        </motion.div>
      ))}
    </div>
  );
}

function ExercisesView({ items }: { items: ExerciseItem[] }) {
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  if (!items.length) return <EmptySpecialized icon="📝" label="exercices résolus" />;
  return (
    <div className="space-y-3 max-w-3xl">
      {items.map((ex, i) => {
        const open = openId === ex.id;
        const showSteps = revealed[ex.id];
        const diffMeta = ex.difficulty === "easy"
          ? { label: "Facile", chip: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30" }
          : ex.difficulty === "medium"
            ? { label: "Moyen", chip: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30" }
            : { label: "Difficile", chip: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30" };
        return (
          <motion.div
            key={ex.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
            className="rounded-2xl border border-border/60 bg-card overflow-hidden"
          >
            <button
              onClick={() => setOpenId(open ? null : ex.id)}
              className="w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-muted/40 transition-colors"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-500/15 text-blue-700 dark:text-blue-300 text-[11px] font-bold flex-shrink-0">
                {i + 1}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">{ex.problem}</p>
              </div>
              <Badge className={`text-[9px] h-5 ${diffMeta.chip}`}>{diffMeta.label}</Badge>
              <ChevronDownIcon className={`h-4 w-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
            </button>
            <AnimatePresence>
              {open && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden border-t border-border/40"
                >
                  <div className="px-4 py-3 bg-muted/20 space-y-3">
                    {!showSteps ? (
                      <Button size="sm" variant="outline" className="gap-1.5 text-xs" onClick={() => setRevealed((r) => ({ ...r, [ex.id]: true }))}>
                        <LightbulbIcon className="h-3 w-3" />
                        Voir la correction
                      </Button>
                    ) : (
                      <>
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Étapes</p>
                          <ol className="space-y-1.5 list-decimal list-inside text-sm">
                            {ex.steps.map((s, si) => (<li key={si} className="text-foreground/85 leading-relaxed">{s}</li>))}
                          </ol>
                        </div>
                        <div className="rounded-lg border-l-2 border-emerald-500 bg-emerald-500/10 px-3 py-2">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">Réponse</p>
                          <p className="text-sm font-mono mt-0.5">{ex.answer}</p>
                        </div>
                      </>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        );
      })}
    </div>
  );
}

function LabView({ items }: { items: LabItem[] }) {
  if (!items.length) return <EmptySpecialized icon="🧪" label="protocoles de TP" />;
  return (
    <div className="space-y-4 max-w-3xl">
      {items.map((lab, i) => (
        <motion.div
          key={lab.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.04 }}
          className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-emerald-500/20 bg-emerald-500/5">
            <div className="flex items-start gap-2">
              <span className="text-lg">🧪</span>
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-bold">{lab.title}</h4>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-0.5">{lab.objective}</p>
              </div>
            </div>
          </div>
          <div className="p-4 space-y-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">Matériel</p>
              <div className="flex flex-wrap gap-1.5">
                {lab.materials.map((m) => (
                  <Badge key={m} variant="outline" className="text-[10px] h-5 bg-background">{m}</Badge>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">Protocole</p>
              <ol className="space-y-1.5">
                {lab.steps.map((s, si) => (
                  <li key={si} className="flex gap-2.5 text-sm">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold flex-shrink-0">{si + 1}</span>
                    <span className="text-foreground/85 leading-relaxed">{s}</span>
                  </li>
                ))}
              </ol>
            </div>
            {lab.observations && (
              <div className="rounded-lg border-l-2 border-blue-500 bg-blue-500/5 px-3 py-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">Observations</p>
                <p className="text-[12px] mt-0.5 text-foreground/85">{lab.observations}</p>
              </div>
            )}
            {lab.safety && (
              <div className="rounded-lg border-l-2 border-amber-500 bg-amber-500/5 px-3 py-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 flex items-center gap-1">
                  ⚠️ Sécurité
                </p>
                <p className="text-[12px] mt-0.5 text-foreground/85">{lab.safety}</p>
              </div>
            )}
          </div>
        </motion.div>
      ))}
    </div>
  );
}

function FlashcardsView({ items }: { items: FlashcardItem[] }) {
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState<Set<string>>(new Set());
  if (!items.length) return <EmptySpecialized icon="🃏" label="flashcards" />;
  const card = items[idx];
  const next = () => { setFlipped(false); setIdx((i) => (i + 1) % items.length); };
  const prev = () => { setFlipped(false); setIdx((i) => (i - 1 + items.length) % items.length); };
  const markKnown = () => { setKnown((s) => new Set(s).add(card.id)); next(); };
  return (
    <div className="max-w-md mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <Badge className="bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30 gap-1">
          🃏 Carte {idx + 1}/{items.length}
        </Badge>
        <span className="text-[11px] text-muted-foreground">Connues : {known.size}/{items.length}</span>
      </div>

      <motion.div
        key={card.id + (flipped ? "-back" : "-front")}
        initial={{ rotateY: -15, opacity: 0 }}
        animate={{ rotateY: 0, opacity: 1 }}
        transition={{ duration: 0.3 }}
        onClick={() => setFlipped((f) => !f)}
        className={`relative cursor-pointer rounded-3xl border-2 ${flipped ? "border-rose-500/50 bg-rose-500/10" : "border-border bg-card"} px-6 py-12 min-h-[220px] flex flex-col items-center justify-center text-center hover:shadow-xl transition-all`}
        style={{ perspective: 1000 }}
      >
        <Badge variant="outline" className="absolute top-3 left-3 text-[9px] h-4">{card.category}</Badge>
        <span className="absolute top-3 right-3 text-[9px] text-muted-foreground">Clique pour retourner</span>
        {!flipped ? (
          <>
            <p className="text-2xl font-bold">{card.front}</p>
            {card.pronunciation && <p className="text-xs text-muted-foreground mt-2 font-mono">{card.pronunciation}</p>}
          </>
        ) : (
          <>
            <p className="text-2xl font-bold text-rose-700 dark:text-rose-300">{card.back}</p>
            {card.example && <p className="text-xs text-muted-foreground italic mt-3 max-w-xs">« {card.example} »</p>}
          </>
        )}
      </motion.div>

      <div className="flex items-center gap-2 justify-between">
        <Button variant="outline" size="sm" onClick={prev} className="gap-1.5"><ChevronLeftIcon className="h-3.5 w-3.5" />Préc.</Button>
        <Button size="sm" onClick={markKnown} className="gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white">
          <CheckIcon className="h-3.5 w-3.5" />
          Connue
        </Button>
        <Button variant="outline" size="sm" onClick={next} className="gap-1.5">Suiv.<ChevronRightIcon className="h-3.5 w-3.5" /></Button>
      </div>
    </div>
  );
}

function VocabularyView({ items }: { items: VocabItem[] }) {
  if (!items.length) return <EmptySpecialized icon="🗣️" label="vocabulaire" />;
  return (
    <div className="rounded-2xl border border-border/60 overflow-hidden max-w-3xl">
      <table className="w-full text-sm">
        <thead className="bg-muted/50">
          <tr className="text-left text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            <th className="px-3 py-2">FR</th>
            <th className="px-3 py-2">Traduction</th>
            <th className="px-3 py-2 hidden sm:table-cell">Type</th>
            <th className="px-3 py-2 hidden md:table-cell">Exemple</th>
          </tr>
        </thead>
        <tbody>
          {items.map((v, i) => (
            <tr key={v.id} className={`border-t border-border/40 hover:bg-muted/30 ${i % 2 ? "bg-muted/10" : ""}`}>
              <td className="px-3 py-2 font-medium">{v.word}</td>
              <td className="px-3 py-2 text-rose-700 dark:text-rose-300 font-medium">{v.translation}</td>
              <td className="px-3 py-2 text-[11px] text-muted-foreground hidden sm:table-cell">{v.type}</td>
              <td className="px-3 py-2 text-[11px] text-foreground/70 italic hidden md:table-cell">« {v.example} »</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TimelineView({ items }: { items: TimelineItem[] }) {
  if (!items.length) return <EmptySpecialized icon="📜" label="frise chronologique" />;
  return (
    <div className="relative max-w-3xl pl-6">
      {/* Vertical line */}
      <div className="absolute left-2.5 top-2 bottom-2 w-0.5 bg-amber-500 rounded-full" />
      <div className="space-y-4">
        {items.map((ev, i) => {
          const dotColor = ev.importance === "high" ? "bg-rose-500 ring-rose-500/30" : ev.importance === "med" ? "bg-amber-500 ring-amber-500/30" : "bg-slate-400 ring-slate-400/30";
          return (
            <motion.div
              key={ev.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className="relative"
            >
              <span className={`absolute -left-[18px] top-1.5 h-3 w-3 rounded-full ${dotColor} ring-4`} />
              <div className="rounded-xl border border-border/60 bg-card px-4 py-3 hover:border-amber-500/40 hover:shadow-md transition-all">
                <div className="flex items-baseline gap-2 flex-wrap mb-1">
                  <span className="text-[11px] font-mono font-bold text-amber-700 dark:text-amber-300">{ev.date}</span>
                  <Badge variant="outline" className="text-[9px] h-4">{ev.category}</Badge>
                  {ev.importance === "high" && <Badge className="text-[9px] h-4 bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30">★ Majeur</Badge>}
                </div>
                <h4 className="text-sm font-bold">{ev.title}</h4>
                <p className="text-[12px] text-foreground/80 mt-1 leading-relaxed">{ev.description}</p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

function CasesView({ items }: { items: CaseItem[] }) {
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  if (!items.length) return <EmptySpecialized icon="📋" label="cas pratiques" />;
  return (
    <div className="space-y-3 max-w-3xl">
      {items.map((c, i) => {
        const open = openId === c.id;
        const showAnswer = revealed[c.id];
        return (
          <motion.div
            key={c.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
            className="rounded-2xl border border-violet-500/25 bg-violet-500/5 overflow-hidden"
          >
            <button
              onClick={() => setOpenId(open ? null : c.id)}
              className="w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-violet-500/5 transition-colors"
            >
              <span className="text-base flex-shrink-0">📋</span>
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-bold leading-tight">{c.title}</h4>
                <div className="flex flex-wrap gap-1 mt-1">
                  {c.tags.map((tag) => (
                    <Badge key={tag} variant="outline" className="text-[9px] h-4 bg-background">{tag}</Badge>
                  ))}
                </div>
              </div>
              <ChevronDownIcon className={`h-4 w-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
            </button>
            <AnimatePresence>
              {open && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="px-4 py-3 space-y-3 border-t border-violet-500/20 bg-card">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Scénario</p>
                      <p className="text-[12.5px] text-foreground/85 leading-relaxed">{c.scenario}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Questions</p>
                      <ol className="list-decimal list-inside space-y-1 text-[12.5px] text-foreground/85">
                        {c.questions.map((q, qi) => (<li key={qi}>{q}</li>))}
                      </ol>
                    </div>
                    {!showAnswer ? (
                      <Button size="sm" variant="outline" className="gap-1.5 text-xs" onClick={() => setRevealed((r) => ({ ...r, [c.id]: true }))}>
                        <LightbulbIcon className="h-3 w-3" />
                        Voir les points clés
                      </Button>
                    ) : (
                      <div className="rounded-lg border-l-2 border-emerald-500 bg-emerald-500/10 px-3 py-2">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 mb-1">Points clés à retenir</p>
                        <ul className="space-y-1 text-[12.5px]">
                          {c.keyLearnings.map((k, ki) => (
                            <li key={ki} className="flex gap-2 text-foreground/85">
                              <CheckIcon className="h-3 w-3 mt-1 flex-shrink-0 text-emerald-600" />
                              <span>{k}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        );
      })}
    </div>
  );
}

function ConceptsView({ items }: { items: ConceptItem[] }) {
  if (!items.length) return <EmptySpecialized icon="🧩" label="concepts" />;
  // Group by category if any
  const groups = new Map<string, ConceptItem[]>();
  items.forEach((c) => {
    const k = c.category ?? "Concepts";
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(c);
  });
  return (
    <div className="space-y-5 max-w-3xl">
      {[...groups.entries()].map(([category, list]) => (
        <div key={category}>
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2">{category}</p>
          <div className="grid gap-2 md:grid-cols-2">
            {list.map((c, i) => (
              <motion.div
                key={c.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="rounded-xl border border-border/60 bg-card px-3 py-3 hover:border-violet-500/40 transition-colors"
              >
                <div className="flex items-start gap-2">
                  <span className="text-base">🧩</span>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-bold">{c.term}</h4>
                    <p className="text-[12px] text-foreground/80 mt-1 leading-relaxed">{c.definition}</p>
                    {c.examples && c.examples.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {c.examples.map((ex) => (
                          <Badge key={ex} variant="outline" className="text-[9px] h-4 italic">{ex}</Badge>
                        ))}
                      </div>
                    )}
                    {c.related && c.related.length > 0 && (
                      <p className="text-[10px] text-muted-foreground mt-2">
                        Voir aussi : <span className="text-foreground/70">{c.related.join(" · ")}</span>
                      </p>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function ReferencesView({ items }: { items: ReferenceItem[] }) {
  if (!items.length) return <EmptySpecialized icon="📚" label="références" />;
  return (
    <div className="grid gap-3 max-w-3xl md:grid-cols-2">
      {items.map((r, i) => (
        <motion.div
          key={r.id}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.03 }}
          className="rounded-xl border border-amber-500/25 bg-amber-500/5 px-3 py-3 hover:border-amber-500/50 transition-colors"
        >
          <div className="flex items-start gap-2">
            <span className="text-lg">{r.type === "artwork" ? "🎨" : r.type === "law" ? "⚖️" : "📖"}</span>
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-bold leading-tight">{r.title}</h4>
              <p className="text-[11px] text-amber-700 dark:text-amber-300 font-medium mt-0.5">{r.author}{r.year ? ` · ${r.year}` : ""}</p>
              {r.note && <p className="text-[11px] text-foreground/75 mt-1.5 leading-relaxed">{r.note}</p>}
              <Badge variant="outline" className="mt-2 text-[9px] h-4 capitalize">{r.type}</Badge>
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

function DrugsView({ items }: { items: DrugItem[] }) {
  if (!items.length) return <EmptySpecialized icon="💊" label="médicaments" />;
  return (
    <div className="space-y-2 max-w-3xl">
      {items.map((d, i) => (
        <motion.div
          key={d.id}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.03 }}
          className="rounded-xl border border-rose-500/25 bg-rose-500/5 px-4 py-3 hover:border-rose-500/50 transition-colors"
        >
          <div className="flex items-start gap-3">
            <span className="text-lg">💊</span>
            <div className="flex-1 min-w-0 grid gap-x-4 gap-y-1 sm:grid-cols-2">
              <div className="sm:col-span-2 flex items-center gap-2">
                <h4 className="text-sm font-bold">{d.name}</h4>
                <Badge variant="outline" className="text-[9px] h-4">{d.family}</Badge>
              </div>
              <div>
                <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Indication</p>
                <p className="text-[12px]">{d.indication}</p>
              </div>
              <div>
                <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Posologie</p>
                <p className="text-[12px] font-mono">{d.posology}</p>
              </div>
              {d.contraindications && (
                <div className="sm:col-span-2">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">⚠ Contre-indications</p>
                  <p className="text-[12px] text-amber-700 dark:text-amber-300">{d.contraindications}</p>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

function ProceduresView({ items }: { items: ProcedureItem[] }) {
  if (!items.length) return <EmptySpecialized icon="📝" label="procédures" />;
  return (
    <div className="space-y-3 max-w-3xl">
      {items.map((p, i) => (
        <motion.div
          key={p.id}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.04 }}
          className="rounded-2xl border border-border/60 bg-card p-4"
        >
          <div className="flex items-center gap-2 mb-3">
            <span className="text-base">📝</span>
            <h4 className="text-sm font-bold">{p.title}</h4>
          </div>
          <ol className="space-y-1.5">
            {p.steps.map((s, si) => (
              <li key={si} className="flex gap-2.5 text-sm">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold flex-shrink-0">{si + 1}</span>
                <span className="text-foreground/85 leading-relaxed">{s}</span>
              </li>
            ))}
          </ol>
          {p.warnings && (
            <div className="mt-3 rounded-lg border-l-2 border-amber-500 bg-amber-500/5 px-3 py-2">
              <p className="text-[11px] text-amber-700 dark:text-amber-300">⚠ {p.warnings}</p>
            </div>
          )}
        </motion.div>
      ))}
    </div>
  );
}

function LegalArticlesView({ items }: { items: LegalArticleItem[] }) {
  if (!items.length) return <EmptySpecialized icon="⚖️" label="articles de loi" />;
  return (
    <div className="space-y-3 max-w-3xl">
      {items.map((a, i) => (
        <motion.div
          key={a.id}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.04 }}
          className="rounded-2xl border border-neutral-500/25 bg-gradient-to-br from-neutral-500/5 to-stone-500/5 overflow-hidden"
        >
          <div className="border-l-4 border-neutral-600 dark:border-neutral-300 px-4 py-3">
            <div className="flex items-baseline gap-2 mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-300 font-mono">⚖ {a.ref}</span>
              <span className="text-[10px] text-muted-foreground">·</span>
              <h4 className="text-sm font-bold">{a.title}</h4>
            </div>
            <blockquote className="text-[13px] italic text-foreground/85 border-l-2 border-neutral-300 dark:border-neutral-700 pl-3 my-2 leading-relaxed">
              « {a.text} »
            </blockquote>
            {a.application && (
              <p className="text-[11px] text-muted-foreground mt-2">
                <span className="font-semibold">Application :</span> {a.application}
              </p>
            )}
          </div>
        </motion.div>
      ))}
    </div>
  );
}

function KpisView({ items }: { items: KpiItem[] }) {
  if (!items.length) return <EmptySpecialized icon="📈" label="indicateurs" />;
  return (
    <div className="grid gap-3 max-w-3xl md:grid-cols-2">
      {items.map((k, i) => (
        <motion.div
          key={k.id}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.04 }}
          className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-4"
        >
          <div className="flex items-start gap-2 mb-2">
            <span className="text-lg">📈</span>
            <h4 className="text-sm font-bold">{k.name}</h4>
          </div>
          <div className="rounded-lg bg-white/70 dark:bg-slate-950/40 border border-emerald-500/30 px-3 py-2 font-mono text-[13px] text-emerald-700 dark:text-emerald-200 my-2">
            {k.formula}
          </div>
          <p className="text-[11px] text-muted-foreground"><span className="font-semibold">Bon niveau : </span>{k.good}</p>
          <p className="text-[11px] text-foreground/75 mt-1"><span className="font-semibold">Ex : </span>{k.example}</p>
        </motion.div>
      ))}
    </div>
  );
}

function EmptySpecialized({ icon, label }: { icon: string; label: string }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-border/50 py-16 text-center max-w-2xl mx-auto">
      <p className="text-3xl">{icon}</p>
      <p className="mt-3 text-sm font-semibold">Pas encore de {label}</p>
      <p className="mt-1 text-xs text-muted-foreground max-w-md mx-auto">
        L&apos;IA peut générer ce contenu à partir de la transcription en quelques secondes.
      </p>
      <Button size="sm" className="mt-4 gap-1.5 bg-violet-600 hover:opacity-90" onClick={() => toast.success(`Génération de ${label} lancée…`)}>
        <SparklesIcon className="h-3.5 w-3.5" /> Générer
      </Button>
    </div>
  );
}

// ─── Asset router ─────────────────────────────────────────────────────────────

function AssetContent({
  asset,
  data,
  duration,
  compact,
}: {
  asset: AssetId;
  data: MockAssets;
  duration: string;
  compact?: boolean;
}) {
  switch (asset) {
    case "transcription":   return <TranscriptionList segments={data.transcription} compact={compact} />;
    case "summary":         return <SummaryView points={data.summary} />;
    case "mindmap":         return <MindMapExplorer root={data.mindMap} />;
    case "quiz":            return <QuizPanel quiz={data.quiz} compact={compact} />;
    case "tasks":           return <TasksView initial={data.tasks} />;
    case "translation":     return <TranslationView data={data.translation} duration={duration} compact={compact} />;
    // Specialized
    case "formulas":        return <FormulasView         items={data.formulas       ?? []} />;
    case "exercises":       return <ExercisesView        items={data.exercises      ?? []} />;
    case "lab":             return <LabView              items={data.lab            ?? []} />;
    case "flashcards":      return <FlashcardsView       items={data.flashcards     ?? []} />;
    case "vocabulary":      return <VocabularyView       items={data.vocabulary     ?? []} />;
    case "timeline":        return <TimelineView         items={data.timeline       ?? []} />;
    case "cases":           return <CasesView            items={data.cases          ?? []} />;
    case "concepts":        return <ConceptsView         items={data.concepts       ?? []} />;
    case "references":      return <ReferencesView       items={data.references     ?? []} />;
    case "drugs":           return <DrugsView            items={data.drugs          ?? []} />;
    case "procedures":      return <ProceduresView       items={data.procedures     ?? []} />;
    case "legal_articles":  return <LegalArticlesView    items={data.legalArticles  ?? []} />;
    case "kpis":            return <KpisView             items={data.kpis           ?? []} />;
    case "anatomy":         return <EmptySpecialized icon="🫀" label="schémas anatomiques" />;
    default:                return null;
  }
  void duration;
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────

// ─── Asset metadata catalog ───────────────────────────────────────────────────
// Each asset id maps to its visual identity (label/icon/tone) and a function
// that derives the "metric" tag-line from the actual data. The subject
// profile decides which assets show up — this catalog just decorates them.

interface AssetCatalogEntry {
  label: string;
  icon: LucideIcon;
  tone: ToneKey;
  /** Returns the small metric tag for the card view (e.g. "23 nœuds", "12 q."). */
  metric: (data: MockAssets) => string;
  /** Is the asset usable with the current data? */
  available: (data: MockAssets) => boolean;
}

const ASSET_CATALOG: Record<AssetId, AssetCatalogEntry> = {
  transcription:  { label: "Transcription", icon: FileTextIcon, tone: "blue",    metric: (d) => `${d.metrics.durationMin} m`,         available: () => true },
  summary:        { label: "Résumé",    icon: StickyNoteIcon,  tone: "emerald", metric: (d) => `${d.metrics.summaryMin} min`,        available: () => true },
  mindmap:        { label: "MindMap",   icon: NetworkIcon,     tone: "violet",  metric: (d) => `${d.metrics.mindNodes} nœuds`,       available: () => true },
  quiz:           { label: "Quiz",      icon: HelpCircleIcon,  tone: "pink",    metric: (d) => `${d.metrics.quizCount} q.`,          available: () => true },
  tasks:          { label: "Tâches",    icon: ListChecksIcon,  tone: "amber",   metric: (d) => `${d.metrics.taskCount} tâches`,      available: () => true },
  translation:    { label: "Traduction",   icon: GlobeIcon,    tone: "indigo",  metric: (d) => d.metrics.translationLang,            available: () => true },
  // Specialized
  formulas:       { label: "Formules",  icon: FileTextIcon,    tone: "blue",    metric: (d) => `${d.formulas?.length ?? 0} formules`,    available: (d) => !!d.formulas?.length },
  exercises:      { label: "Exercices", icon: ListChecksIcon,  tone: "indigo",  metric: (d) => `${d.exercises?.length ?? 0} résolus`,    available: (d) => !!d.exercises?.length },
  lab:            { label: "TP",        icon: HelpCircleIcon,  tone: "emerald", metric: (d) => `${d.lab?.length ?? 0} protocoles`,       available: (d) => !!d.lab?.length },
  flashcards:     { label: "Flashcards",icon: NetworkIcon,     tone: "rose",    metric: (d) => `${d.flashcards?.length ?? 0} cartes`,    available: (d) => !!d.flashcards?.length },
  vocabulary:     { label: "Vocab",     icon: FileTextIcon,    tone: "rose",    metric: (d) => `${d.vocabulary?.length ?? 0} mots`,      available: (d) => !!d.vocabulary?.length },
  timeline:       { label: "Timeline",  icon: NetworkIcon,     tone: "amber",   metric: (d) => `${d.timeline?.length ?? 0} dates`,       available: (d) => !!d.timeline?.length },
  cases:          { label: "Cas",       icon: StickyNoteIcon,  tone: "violet",  metric: (d) => `${d.cases?.length ?? 0} cas`,            available: (d) => !!d.cases?.length },
  concepts:       { label: "Concepts",  icon: NetworkIcon,     tone: "violet",  metric: (d) => `${d.concepts?.length ?? 0} concepts`,    available: (d) => !!d.concepts?.length },
  references:     { label: "Œuvres",    icon: FileTextIcon,    tone: "amber",   metric: (d) => `${d.references?.length ?? 0} réfs`,      available: (d) => !!d.references?.length },
  drugs:          { label: "Médicaments", icon: PlusIcon,      tone: "rose",    metric: (d) => `${d.drugs?.length ?? 0} médicaments`,    available: (d) => !!d.drugs?.length },
  procedures:     { label: "Procédures", icon: ListChecksIcon, tone: "emerald", metric: (d) => `${d.procedures?.length ?? 0} protocoles`, available: (d) => !!d.procedures?.length },
  legal_articles: { label: "Articles",  icon: FileTextIcon,    tone: "slate",   metric: (d) => `${d.legalArticles?.length ?? 0} articles`, available: (d) => !!d.legalArticles?.length },
  kpis:           { label: "KPIs",      icon: NetworkIcon,     tone: "emerald", metric: (d) => `${d.kpis?.length ?? 0} indicateurs`,     available: (d) => !!d.kpis?.length },
  anatomy:        { label: "Anatomie",  icon: NetworkIcon,     tone: "rose",    metric: () => "Générer",                                  available: () => false },
};

function buildAssetsForProfile(profile: SubjectProfile, data: MockAssets): AssetMeta[] {
  return profile.menu.map((id) => {
    const meta = ASSET_CATALOG[id];
    return {
      id,
      label: meta.label,
      metric: meta.metric(data),
      available: meta.available(data),
      icon: meta.icon,
      tone: meta.tone,
    };
  });
}

/** Long-form label for sidebar/header (e.g. "Trans" → "Transcription"). */
function longLabel(asset: AssetMeta): string {
  switch (asset.id) {
    case "transcription":   return "Transcription";
    case "summary":         return "Résumé";
    case "mindmap":         return "Mind Map";
    case "quiz":            return "Quiz";
    case "tasks":           return "Tâches";
    case "translation":     return "Traduction";
    case "formulas":        return "Formules clés";
    case "exercises":       return "Exercices résolus";
    case "lab":             return "Travaux pratiques";
    case "flashcards":      return "Flashcards";
    case "vocabulary":      return "Vocabulaire";
    case "timeline":        return "Frise chronologique";
    case "cases":           return "Cas pratiques";
    case "concepts":        return "Concepts clés";
    case "references":      return "Œuvres & auteurs";
    case "drugs":           return "Médicaments";
    case "procedures":      return "Procédures";
    case "legal_articles":  return "Articles de loi";
    case "kpis":            return "Indicateurs (KPIs)";
    case "anatomy":         return "Anatomie";
    default:                return asset.label;
  }
}

interface StudentStudyWorkspaceProps {
  open: boolean;
  initialMode: StudyMode;
  transcription: StudyTranscription;
  onClose: () => void;
  onChangeMode?: () => void;
}

export function StudentStudyWorkspace({
  open,
  initialMode,
  transcription,
  onClose,
  onChangeMode,
}: StudentStudyWorkspaceProps) {
  const [mode, setMode] = useState<StudyMode>(initialMode);
  const [activeAsset, setActiveAsset] = useState<AssetId>("quiz");

  // Keep mode in sync when re-opened
  useEffect(() => {
    if (open) setMode(initialMode);
  }, [open, initialMode]);

  // Keyboard: Esc to close, M to cycle mode
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key.toLowerCase() === "m") {
        e.preventDefault();
        setMode((m) => (m === "card" ? "studio" : m === "studio" ? "slider" : "card"));
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  // Resolve the profile (math, history, medicine, …) so the menu and the
  // mock content match the discipline of the recording.
  const profile = useMemo(() => getSubjectProfile(transcription.courseSubjectId), [transcription.courseSubjectId]);

  const data = useMemo(() => generateMockAssets(transcription.text, profile), [transcription.text, profile]);

  // Build the assets list from the profile's menu — the order, contents and
  // counters are entirely subject-driven.
  const assets: AssetMeta[] = useMemo(
    () => buildAssetsForProfile(profile, data),
    [profile, data]
  );

  // If the default `activeAsset` ("quiz") isn't in this profile's menu,
  // jump to the first available asset of the menu instead.
  useEffect(() => {
    if (!assets.some((a) => a.id === activeAsset)) {
      const first = assets.find((a) => a.available) ?? assets[0];
      if (first) setActiveAsset(first.id);
    }
  }, [assets, activeAsset]);

  if (!open) return null;

  return (
    <AnimatePresence>
      <motion.div
        key="ws-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <motion.div
        key="ws-panel"
        initial={{ y: 18, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 18, opacity: 0 }}
        transition={{ type: "spring", stiffness: 280, damping: 26 }}
        className="fixed inset-0 z-50 m-2 sm:m-4 lg:m-6 rounded-2xl border border-border/60 bg-background shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Header — 3 columns: left (course info), center (mode switcher),
            right (utility actions). Both side groups use flex-1 so the
            center pill is visually centered regardless of title length. */}
        <div className="flex items-center gap-3 px-3 sm:px-5 py-3 border-b border-border/60 bg-violet-500/5">
          {/* Left */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <Button variant="ghost" size="sm" onClick={onClose} className="gap-1.5 h-8 -ml-1 flex-shrink-0">
              <ArrowLeftIcon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Mes cours</span>
            </Button>
            <span className="text-muted-foreground/40 hidden sm:inline">·</span>
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-base">📚</span>
              <div className="min-w-0">
                <h1 className="text-sm font-bold truncate">{transcription.subject || "Cours sans titre"}</h1>
                <p className="text-[10px] text-muted-foreground truncate hidden sm:block">
                  {transcription.courseSubjectLabel && (
                    <span className="text-violet-600 dark:text-violet-300 font-medium">{transcription.courseSubjectLabel} · </span>
                  )}
                  {transcription.date} · {transcription.duration} · {transcription.language.toUpperCase()}
                </p>
              </div>
            </div>
          </div>

          {/* Center — mode switcher */}
          <div className="hidden md:flex items-center gap-1 rounded-full border border-border/60 bg-muted/30 p-0.5 flex-shrink-0">
            {([
              { id: "card",   label: "Carte",  icon: LayoutDashboardIcon },
              { id: "studio", label: "Studio", icon: LayoutPanelLeftIcon },
              { id: "slider", label: "Slider", icon: GalleryHorizontalEndIcon },
            ] as const).map((opt) => {
              const Icon = opt.icon;
              const active = mode === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => setMode(opt.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all ${
                    active
                      ? "bg-violet-600 text-white shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  title={`Passer en mode ${opt.label} — touche M`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Right */}
          <div className="flex items-center gap-2 flex-1 justify-end">
            <Button size="sm" variant="ghost" onClick={onClose} className="h-8 w-8 p-0">
              <XIcon className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* ── Body — switched by mode ───────────────────────────────────── */}
        <div className="flex-1 min-h-0 overflow-hidden">
          {mode === "card" && (
            <CardLayout
              transcription={transcription}
              assets={assets}
              onOpenAsset={(id) => {
                setActiveAsset(id);
                setMode("studio");
              }}
              onSwitchToStudio={() => setMode("studio")}
            />
          )}
          {mode === "studio" && (
            <StudioLayout
              data={data}
              assets={assets}
              activeAsset={activeAsset}
              setActiveAsset={setActiveAsset}
              transcription={transcription}
            />
          )}
          {mode === "slider" && (
            <SliderLayout
              data={data}
              assets={assets}
              activeAsset={activeAsset}
              setActiveAsset={setActiveAsset}
              transcription={transcription}
            />
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

// ─── LAYOUT 1 — CARD ──────────────────────────────────────────────────────────

function CardLayout({
  transcription,
  assets,
  onOpenAsset,
  onSwitchToStudio,
}: {
  transcription: StudyTranscription;
  assets: AssetMeta[];
  onOpenAsset: (id: AssetId) => void;
  onSwitchToStudio: () => void;
}) {
  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-5xl mx-auto px-4 sm:px-8 py-6 space-y-6">
        {/* Course hero — animated gradient + stats chips */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl border border-violet-500/25 bg-gradient-to-br from-violet-500/[0.10] via-fuchsia-500/[0.06] to-pink-500/[0.08] p-5 sm:p-6"
        >
          {/* Animated background blobs */}
          <motion.div
            animate={{ x: [0, 24, 0], y: [0, -10, 0], scale: [1, 1.1, 1] }}
            transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-violet-500/25 blur-3xl"
          />
          <motion.div
            animate={{ x: [0, -16, 0], y: [0, 12, 0], scale: [1, 1.15, 1] }}
            transition={{ duration: 14, repeat: Infinity, ease: "easeInOut", delay: 2 }}
            className="pointer-events-none absolute -left-16 -bottom-16 h-56 w-56 rounded-full bg-pink-500/20 blur-3xl"
          />
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.05]"
            style={{
              backgroundImage: "radial-gradient(circle, currentColor 1px, transparent 1px)",
              backgroundSize: "22px 22px",
            }}
          />

          <div className="relative flex items-start gap-4 flex-wrap">
            <motion.div
              whileHover={{ rotate: -6, scale: 1.05 }}
              transition={{ type: "spring", stiffness: 280, damping: 14 }}
              className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-600 text-white shadow-lg shadow-violet-500/30 flex-shrink-0"
            >
              <GraduationCapIcon className="h-7 w-7" />
            </motion.div>

            <div className="flex-1 min-w-[200px]">
              <div className="flex items-center gap-1.5 flex-wrap mb-2">
                <Badge className="bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30 gap-1 text-[10px]">
                  <GraduationCapIcon className="h-2.5 w-2.5" /> Cours
                </Badge>
                {transcription.courseSubjectLabel && (
                  <Badge className="bg-violet-600 text-white border-transparent text-[10px]">
                    {transcription.courseSubjectLabel}
                  </Badge>
                )}
                <Badge variant="outline" className="text-[10px]">{transcription.language.toUpperCase()}</Badge>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                <span className="text-violet-700">
                  {transcription.subject || "Cours sans titre"}
                </span>
              </h2>
              <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1.5 flex-wrap">
                <span className="inline-flex items-center gap-1 font-medium">
                  <ClockIcon className="h-3 w-3" />
                  {transcription.duration}
                </span>
                <span className="opacity-40">·</span>
                <span className="inline-flex items-center gap-1 font-medium">
                  <SparklesIcon className="h-3 w-3 text-amber-500" />
                  {transcription.date}
                </span>
              </div>
            </div>

            <motion.div whileHover={{ scale: 1.04, y: -2 }} whileTap={{ scale: 0.96 }} className="flex-shrink-0">
              <Button
                onClick={onSwitchToStudio}
                size="lg"
                className="gap-2 bg-violet-600 hover:opacity-90 shadow-lg shadow-violet-500/30 hover:shadow-violet-500/50 transition-shadow"
              >
                <ZapIcon className="h-4 w-4" />
                Ouvrir Studio
                <ChevronRightIcon className="h-4 w-4" />
              </Button>
            </motion.div>
          </div>
        </motion.div>

        {/* Assets section */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <SparklesIcon className="h-3.5 w-3.5 text-amber-500" />
              Assets générés par l'IA
            </h3>
            <span className="text-[10px] text-muted-foreground">
              {assets.filter((a) => a.available).length} / {assets.length} disponibles
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {assets.map((a, i) => (
              <motion.div
                key={a.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 + i * 0.03 }}
              >
                <AssetTile
                  asset={a}
                  large
                  onClick={() => (a.available ? onOpenAsset(a.id) : toast.success(`Génération de "${a.label}" lancée…`))}
                />
              </motion.div>
            ))}
          </div>
        </div>

        {/* Tip */}
        <div className="rounded-xl border border-violet-500/20 bg-violet-500/5 px-4 py-3 text-xs flex items-start gap-2">
          <LightbulbIcon className="h-4 w-4 text-violet-500 flex-shrink-0 mt-0.5" />
          <p className="text-foreground/80">
            <span className="font-semibold">Astuce&nbsp;:</span> clique sur un asset pour basculer en mode Studio et te concentrer dessus.
            Tu peux aussi presser <kbd className="rounded border border-border bg-muted px-1 text-[10px] mx-0.5">M</kbd>
            pour cycler entre les modes.
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── LAYOUT 2 — STUDIO ────────────────────────────────────────────────────────

function StudioLayout({
  data,
  assets,
  activeAsset,
  setActiveAsset,
  transcription,
}: {
  data: MockAssets;
  assets: AssetMeta[];
  activeAsset: AssetId;
  setActiveAsset: (a: AssetId) => void;
  transcription: StudyTranscription;
}) {
  const active = assets.find((a) => a.id === activeAsset) ?? assets[0];
  const ActiveIcon = active.icon;
  const tone = TONE[active.tone];

  return (
    <div className="flex h-full">
      {/* Sidebar */}
      <aside className="hidden md:flex w-56 flex-col border-r border-border/60 bg-muted/30">
        <div className="px-3 pt-3 pb-2">
          <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Assets</p>
        </div>
        <nav className="flex-1 overflow-y-auto px-2 space-y-0.5">
          {assets.map((a) => {
            const Icon = a.icon;
            const t = TONE[a.tone];
            const isActive = a.id === activeAsset;
            return (
              <button
                key={a.id}
                onClick={() => a.available ? setActiveAsset(a.id) : toast.success(`Génération de "${a.label}" lancée…`)}
                className={`group/item w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium transition-all relative ${
                  isActive
                    ? `bg-gradient-to-r ${t.gradient} text-white shadow-md`
                    : a.available
                      ? "text-foreground/80 hover:bg-background"
                      : "text-muted-foreground/70 hover:bg-background/50"
                }`}
              >
                <span className={`flex h-6 w-6 items-center justify-center rounded-md ${
                  isActive ? "bg-white/20" : a.available ? `${t.bg} ${t.text}` : "bg-muted text-muted-foreground"
                }`}>
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span className="flex-1 text-left">{longLabel(a)}</span>
                {!a.available && (
                  <SparklesIcon className="h-3 w-3 opacity-60" />
                )}
              </button>
            );
          })}
        </nav>
        <div className="border-t border-border/60 p-3 space-y-1">
          <p className="text-[10px] font-mono text-muted-foreground">
            Score quiz : <span className="font-bold text-foreground">—</span>
          </p>
          <p className="text-[10px] font-mono text-muted-foreground">
            Tâches : <span className="font-bold text-foreground">{data.tasks.filter((t) => t.done).length}/{data.tasks.length}</span>
          </p>
        </div>
      </aside>

      {/* Main */}
      <section className="flex-1 min-w-0 flex flex-col">
        {/* Mobile asset tabs */}
        <div className="md:hidden flex gap-1 overflow-x-auto px-3 py-2 border-b border-border/60 bg-muted/20">
          {assets.map((a) => (
            <button
              key={a.id}
              onClick={() => a.available && setActiveAsset(a.id)}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold whitespace-nowrap transition-all ${
                a.id === activeAsset ? "bg-foreground text-background" : "bg-muted/60 text-muted-foreground"
              }`}
            >
              <a.icon className="h-3 w-3" />
              {a.label}
            </button>
          ))}
        </div>

        {/* Active asset header */}
        <div className={`flex items-center gap-3 px-5 py-3 border-b border-border/60 bg-gradient-to-r ${tone.gradient}/0`}>
          <span className={`flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${tone.gradient} text-white shadow-md`}>
            <ActiveIcon className="h-4 w-4" />
          </span>
          <div className="flex-1 min-w-0">
            <h2 className="text-sm font-bold">{longLabel(active)}</h2>
            <p className="text-[10px] text-muted-foreground">{active.metric}</p>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          <AssetContent asset={activeAsset} data={data} duration={transcription.duration} />
        </div>
      </section>
    </div>
  );
}

// ─── LAYOUT 3 — SLIDER (full-screen card carousel) ────────────────────────────
//
// One asset shown big and central at a time. Navigation:
//   • Arrows on the sides (visible at all breakpoints)
//   • Dot indicators below
//   • Thumbnail strip at the bottom
//   • Keyboard ← / → / Home / End
//   • Swipe (drag) on touch + mouse via motion.div drag
//
// Replaces the old "Split" layout (audio | asset side-by-side) with something
// more focus-friendly — exactly one asset at a time, no distractions.

function SliderLayout({
  data,
  assets,
  activeAsset,
  setActiveAsset,
  transcription,
}: {
  data: MockAssets;
  assets: AssetMeta[];
  activeAsset: AssetId;
  setActiveAsset: (a: AssetId) => void;
  transcription: StudyTranscription;
}) {
  // Constrain to available assets — un-available ones can't be navigated to
  // via the slider (they keep the "Générer" affordance on the Carte mode).
  const availableAssets = useMemo(() => assets.filter((a) => a.available), [assets]);
  const idx = Math.max(
    0,
    availableAssets.findIndex((a) => a.id === activeAsset),
  );
  const active = availableAssets[idx] ?? availableAssets[0];
  const ActiveIcon = active.icon;
  const tone = TONE[active.tone];

  const goTo = (newIdx: number) => {
    const wrapped = ((newIdx % availableAssets.length) + availableAssets.length) % availableAssets.length;
    setActiveAsset(availableAssets[wrapped].id);
  };
  const prev = () => goTo(idx - 1);
  const next = () => goTo(idx + 1);

  // Keyboard navigation
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName ?? "";
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        prev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        next();
      } else if (e.key === "Home") {
        e.preventDefault();
        goTo(0);
      } else if (e.key === "End") {
        e.preventDefault();
        goTo(availableAssets.length - 1);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, availableAssets.length]);

  // Swipe-to-navigate via drag
  const handleDragEnd = (_: unknown, info: { offset: { x: number } }) => {
    const threshold = 80;
    if (info.offset.x < -threshold) next();
    else if (info.offset.x > threshold) prev();
  };

  return (
    <div className="flex h-full flex-col bg-background">
      {/* Top bar: position + active asset header */}
      <div className="flex items-center gap-3 px-5 py-3 border-b border-border/60">
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${tone.gradient} text-white shadow-md flex-shrink-0`}>
          <ActiveIcon className="h-4 w-4" />
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Carte {idx + 1} / {availableAssets.length}
          </p>
          <h2 className="text-sm font-bold leading-tight truncate">{longLabel(active)}</h2>
        </div>
        <span className={`hidden sm:inline-flex items-center gap-1 rounded-full ${tone.bg} ${tone.text} border ${tone.border} px-2 py-0.5 text-[10px] font-bold tabular-nums`}>
          {active.metric}
        </span>
      </div>

      {/* Slider area */}
      <div className="relative flex-1 min-h-0 overflow-hidden">
        {/* Prev arrow */}
        <button
          type="button"
          onClick={prev}
          aria-label="Asset précédent"
          className="absolute top-1/2 left-3 -translate-y-1/2 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background/95 backdrop-blur-sm shadow-lg hover:bg-muted transition-colors disabled:opacity-30"
          disabled={availableAssets.length <= 1}
        >
          <ChevronLeftIcon className="h-5 w-5" />
        </button>
        {/* Next arrow */}
        <button
          type="button"
          onClick={next}
          aria-label="Asset suivant"
          className="absolute top-1/2 right-3 -translate-y-1/2 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background/95 backdrop-blur-sm shadow-lg hover:bg-muted transition-colors disabled:opacity-30"
          disabled={availableAssets.length <= 1}
        >
          <ChevronRightIcon className="h-5 w-5" />
        </button>

        {/* Card */}
        <div className="h-full overflow-y-auto px-4 sm:px-12 py-5">
          <div className="max-w-3xl mx-auto">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={active.id}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.25}
                onDragEnd={handleDragEnd}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ type: "spring", stiffness: 220, damping: 26 }}
                className="relative overflow-hidden rounded-3xl border border-border/60 bg-card shadow-xl cursor-grab active:cursor-grabbing"
              >
                {/* Decorative gradient strip — subtle accent */}
                <div className={`h-1 bg-gradient-to-r ${tone.gradient}`} />
                {/* Card body */}
                <div className="px-5 sm:px-6 py-5">
                  <AssetContent asset={active.id} data={data} duration={transcription.duration} />
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Dot indicators + thumbnail strip */}
      <div className="border-t border-border/60 bg-muted/20 px-3 py-2.5">
        {/* Dots */}
        <div className="flex items-center justify-center gap-1.5 mb-2">
          {availableAssets.map((a, i) => (
            <button
              key={a.id}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Aller à ${longLabel(a)}`}
              className={`rounded-full transition-all ${
                i === idx
                  ? `h-1.5 w-6 bg-gradient-to-r ${TONE[a.tone].gradient}`
                  : "h-1.5 w-1.5 bg-muted-foreground/30 hover:bg-muted-foreground/50"
              }`}
            />
          ))}
        </div>

        {/* Thumbnails */}
        <div className="flex items-center justify-center gap-1.5 overflow-x-auto px-1">
          {availableAssets.map((a, i) => {
            const Icon = a.icon;
            const t = TONE[a.tone];
            const isActive = i === idx;
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => goTo(i)}
                className={`group/thumb inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition-all ${
                  isActive
                    ? `border-transparent bg-gradient-to-r ${t.gradient} text-white shadow-md`
                    : "border-border/60 bg-background hover:bg-muted text-muted-foreground hover:text-foreground"
                }`}
                title={`${longLabel(a)} · ${a.metric}`}
              >
                <Icon className="h-3 w-3" />
                {a.label}
              </button>
            );
          })}
        </div>

        {/* Keyboard hint */}
        <p className="hidden sm:block text-center text-[9px] text-muted-foreground mt-2">
          <kbd className="rounded border border-border bg-background px-1 py-0.5 font-mono text-[9px]">←</kbd>
          <span className="mx-1">·</span>
          <kbd className="rounded border border-border bg-background px-1 py-0.5 font-mono text-[9px]">→</kbd>
          <span className="ml-1.5 opacity-80">naviguer</span>
          <span className="mx-2">·</span>
          glisser le card pour changer
        </p>
      </div>
    </div>
  );
}
