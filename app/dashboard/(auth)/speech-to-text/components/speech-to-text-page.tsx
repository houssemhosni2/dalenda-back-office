"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { usePermissions } from "@/hooks/use-permissions";
import { motion, AnimatePresence } from "motion/react";
import { useVoiceToText } from "@/hooks/use-voice-to-text";
import {
  MicIcon,
  SquareIcon,
  CopyIcon,
  DownloadIcon,
  MailIcon,
  SparklesIcon,
  GlobeIcon,
  FileTextIcon,
  UploadCloudIcon,
  Trash2Icon,
  SearchIcon,
  StickyNoteIcon,
  SquareKanbanIcon,
  HistoryIcon,
  Volume2Icon,
  FileAudioIcon,
  CheckIcon,
  ClockIcon,
  StarIcon,
  BookOpenIcon,
  ListChecksIcon,
  BrainCircuitIcon,
  HighlighterIcon,
  UserIcon,
  UsersIcon,
  ChevronDownIcon,
  NetworkIcon,
  BadgeCheckIcon,
  ZapIcon,
  PencilIcon,
  EyeIcon,
  XIcon,
  CalendarIcon,
  FolderInputIcon,
  PlusIcon,
  LaptopIcon,
  SmartphoneIcon,
  HardDriveIcon,
  CloudIcon,
  ServerIcon,
  ShieldIcon,
  RefreshCwIcon,
  WifiOffIcon,
  UsersRoundIcon,
  PauseIcon,
  GaugeIcon,
  PlayIcon,
  GraduationCapIcon,
  ClipboardCheckIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { TranscriptionViewer } from "./transcription-viewer";
import {
  StudentModePicker,
  type StudyMode,
} from "./student-mode-picker";
import {
  StudentStudyWorkspace,
  type StudyTranscription,
} from "./student-study-workspace";
import {
  EvaluationPicker,
  EvaluationRunner,
  type EvalMode,
  type EvalTarget,
} from "./evaluation-modes";
import { StudentLibraryTab } from "./student-library-tab";
import { MatiereBubble } from "./matiere-bubble";
import { useAppSelector } from "@/store/hooks";
import { CATEGORIES } from "@/app/dashboard/(auth)/settings/connectivity/services-data";
import { allLanguages } from "@/hooks/use-preferred-language";
import { settingsService } from "@/lib/services/settings-service";
import { format as dfFormat } from "date-fns";
import { usePreferences } from "@/hooks/use-preferences";
import { timePattern } from "@/lib/time-format";

const RAG_API = "/api/brain";

// Cloud service IDs from the settings_connectivity.cat_cloud category
const CLOUD_SERVICE_IDS = new Set(
  CATEGORIES.find((c) => c.id === "cloud")?.services.map((s) => s.id) ?? []
);

// Visual mapping for known cloud providers
const CLOUD_PROVIDER_META: Record<string, { icon: string; color: string }> = {
  google_drive: { icon: "🟢", color: "bg-[#4285F4]" },
  onedrive:     { icon: "🔵", color: "bg-blue-500" },
  dropbox:      { icon: "🔷", color: "bg-[#0061FF]" },
  notion:       { icon: "⬛", color: "bg-gray-800" },
  box:          { icon: "🟦", color: "bg-[#0061D5]" },
  confluence:   { icon: "🔹", color: "bg-[#172B4D]" },
};

interface CloudProvider {
  id: string;
  provider: string;
  name: string;
  desc: string;
  icon: string;
  connected: boolean;
}

// ─── Types ────────────────────────────────────────────────────────────────────

type FolderStorage = "local" | "mcp";

interface Folder {
  id: string;
  name: string;
  description: string;
  color: string;
  icon: string;
  count: number;
  storage: FolderStorage;
  mcpPath?: string;
}

interface Highlight {
  time: number;
  text: string;
}

interface ExtractedTask {
  id: string;
  text: string;
  done: boolean;
  assignee?: string;
  dueDate?: string;
}

const teamMembers = [
  { id: "m1", name: "Toby Belhome", initials: "TB", color: "bg-violet-500" },
  { id: "m2", name: "Sofia Martin", initials: "SM", color: "bg-rose-500" },
  { id: "m3", name: "Karim Benzaoui", initials: "KB", color: "bg-emerald-500" },
  { id: "m4", name: "Nadia Boukhris", initials: "NB", color: "bg-teal-500" },
  { id: "m5", name: "Mattias Renard", initials: "MR", color: "bg-indigo-500" },
  { id: "m6", name: "Lisa Kowalski", initials: "LK", color: "bg-pink-500" },
];

interface Transcription {
  id: string;
  text: string;
  language: string;
  duration: string;
  date: string;
  source: "mic" | "file";
  fileName?: string;
  highlights?: Highlight[];
  folderId?: string;
  subject?: string;
  storageType?: "local" | "mcp";
  storagePath?: string;
  storageMcp?: string;
  storageMcpPath?: string;
  /** Academic subject when the folder is a "formation" type. */
  courseSubjectId?: string;
  /** Free-form label — used for "custom" or to display the subject without re-looking it up. */
  courseSubjectLabel?: string;
}

// ─── Audio Visualizer ─────────────────────────────────────────────────────────

function AudioVisualizer({ isActive, bars = 40 }: { isActive: boolean; bars?: number }) {
  return (
    <div className="flex items-end justify-center gap-[2px] h-20">
      {Array.from({ length: bars }).map((_, i) => (
        <motion.div key={i}
          animate={isActive ? { height: [4, 10 + Math.random() * 60, 4 + Math.random() * 25, 10 + Math.random() * 50, 4] } : { height: 4 }}
          transition={isActive ? { duration: 0.35 + Math.random() * 0.35, repeat: Infinity, repeatType: "reverse", delay: i * 0.015 } : { duration: 0.3 }}
          className={`w-[3px] rounded-full ${isActive ? "bg-violet-500" : "bg-muted-foreground/15"}`}
          style={{ minHeight: 4 }}
        />
      ))}
    </div>
  );
}

// ─── Mic Button ───────────────────────────────────────────────────────────────

function MicButton({ isRecording, onClick, disabled, isPaused }: { isRecording: boolean; onClick: () => void; disabled?: boolean; isPaused?: boolean }) {
  return (
    <div className="relative">
      {isRecording && !isPaused && (
        <>
          <motion.div animate={{ scale: [1, 1.8], opacity: [0.3, 0] }} transition={{ duration: 1.5, repeat: Infinity }} className="absolute inset-0 rounded-full bg-violet-500 pointer-events-none" />
          <motion.div animate={{ scale: [1, 2.2], opacity: [0.2, 0] }} transition={{ duration: 1.5, repeat: Infinity, delay: 0.3 }} className="absolute inset-0 rounded-full bg-pink-500 pointer-events-none" />
        </>
      )}
      <motion.button onClick={onClick}
        whileHover={!disabled ? { scale: 1.05 } : {}}
        whileTap={disabled ? { scale: 0.92 } : { scale: 0.95 }}
        className={`relative z-10 flex h-24 w-24 items-center justify-center rounded-full shadow-2xl transition-all ${
          isRecording
            ? isPaused
              ? "bg-amber-600 shadow-amber-500/30"
              : "bg-red-600 shadow-red-500/30"
            : disabled
              ? "bg-muted/80 shadow-none"
              : "bg-violet-600 shadow-violet-500/30"
        }`}>
        {isRecording ? <SquareIcon className={`h-8 w-8 text-white ${isPaused ? "opacity-60" : ""}`} /> : <MicIcon className={`h-10 w-10 ${disabled ? "text-muted-foreground" : "text-white"}`} />}
      </motion.button>
    </div>
  );
}

// ─── Timer ────────────────────────────────────────────────────────────────────

function Timer({ isRunning }: { isRunning: boolean }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => { if (!isRunning) { setSeconds(0); return; } const t = setInterval(() => setSeconds(s => s + 1), 1000); return () => clearInterval(t); }, [isRunning]);
  return <span className="font-mono text-lg text-muted-foreground">{String(Math.floor(seconds / 60)).padStart(2, "0")}:{String(seconds % 60).padStart(2, "0")}</span>;
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

const simulatedPhrases = [
  "Bonjour à tous, ",
  "on commence la réunion. ",
  "Premier point : ",
  "le budget marketing du Q2. ",
  "Sofia, tu peux nous présenter les chiffres ? ",
  "Oui bien sûr. ",
  "On a dépensé 15K ce trimestre, ",
  "soit une augmentation de 20%. ",
  "Le ROI est positif à 3.2x. ",
  "Il faut qu'on augmente le budget pub de 5K. ",
  "Karim, tu t'occupes de contacter l'agence. ",
  "Prochaine réunion vendredi à 10h.",
];

// ─── Summary Templates ────────────────────────────────────────────────────────

const summaryTemplatesDef = [
  { id: "meeting", labelKey: "tpl_meeting_summary", icon: UsersIcon, color: "text-blue-500", bg: "bg-blue-500/10", descKey: "tpl_meeting_summary_desc" },
  { id: "project", labelKey: "tpl_project_report", icon: SquareKanbanIcon, color: "text-violet-500", bg: "bg-violet-500/10", descKey: "tpl_project_report_desc" },
  { id: "commercial", labelKey: "tpl_commercial_summary", icon: BadgeCheckIcon, color: "text-emerald-500", bg: "bg-emerald-500/10", descKey: "tpl_commercial_summary_desc" },
  { id: "course", labelKey: "tpl_course_notes", icon: BookOpenIcon, color: "text-amber-500", bg: "bg-amber-500/10", descKey: "tpl_course_notes_desc" },
  { id: "brainstorm", labelKey: "tpl_brainstorming", icon: BrainCircuitIcon, color: "text-pink-500", bg: "bg-pink-500/10", descKey: "tpl_brainstorming_desc" },
  { id: "interview", labelKey: "tpl_interview", icon: UserIcon, color: "text-cyan-500", bg: "bg-cyan-500/10", descKey: "tpl_interview_desc" },
];

// ─── Mock Data ────────────────────────────────────────────────────────────────

// ─── Folders ──────────────────────────────────────────────────────────────────

const FOLDER_EMOJIS = [
  "📁", "📂", "🗂️", "📋", "📌", "🎯", "💡", "🔖",
  "👤", "👥", "📚", "💼", "🎓", "🎤", "🎧", "📞",
  "💬", "📝", "✏️", "📊", "📈", "🧠", "⚡", "🔥",
  "⭐", "🚀", "🏆", "🌟", "🎨", "🛠️", "🔧", "🧩",
];

// Curated catalog of academic subjects shown when a "formation" folder is
// selected. Grouped so the picker reads as a quick mental sweep.
interface CourseSubject {
  id: string;
  label: string;
  icon: string;
  /** tailwind color used for the chip (matches the existing palette) */
  color: string;
}
interface CourseSubjectGroup {
  id: string;
  label: string;
  subjects: CourseSubject[];
}

const COURSE_SUBJECT_GROUPS: CourseSubjectGroup[] = [
  {
    id: "stem",
    label: "Sciences & Tech",
    subjects: [
      { id: "math",        label: "Mathématiques",  icon: "📐", color: "blue" },
      { id: "physics",     label: "Physique",       icon: "⚛️", color: "indigo" },
      { id: "chemistry",   label: "Chimie",         icon: "🧪", color: "violet" },
      { id: "biology",     label: "Biologie",       icon: "🧬", color: "emerald" },
      { id: "informatics", label: "Informatique",   icon: "💻", color: "cyan" },
      { id: "engineering", label: "Ingénierie",     icon: "⚙️", color: "slate" },
      { id: "stats",       label: "Statistiques",   icon: "📊", color: "sky" },
    ],
  },
  {
    id: "letters",
    label: "Langues & Lettres",
    subjects: [
      { id: "literature",  label: "Littérature",    icon: "📖", color: "amber" },
      { id: "languages",   label: "Langues",        icon: "🗣️", color: "rose" },
      { id: "philosophy",  label: "Philosophie",    icon: "🏛️", color: "stone" },
      { id: "history",     label: "Histoire-Géo",   icon: "🌍", color: "orange" },
      { id: "arts",        label: "Arts",           icon: "🎨", color: "pink" },
    ],
  },
  {
    id: "social",
    label: "Économie & Société",
    subjects: [
      { id: "economy",     label: "Économie",       icon: "💹", color: "emerald" },
      { id: "management",  label: "Gestion",        icon: "💼", color: "teal" },
      { id: "law",         label: "Droit",          icon: "⚖️", color: "neutral" },
      { id: "psychology",  label: "Psychologie",    icon: "🧠", color: "fuchsia" },
      { id: "sociology",   label: "Sociologie",     icon: "👥", color: "purple" },
    ],
  },
  {
    id: "health",
    label: "Santé",
    subjects: [
      { id: "medicine",    label: "Médecine",       icon: "⚕️", color: "red" },
      { id: "nursing",     label: "Soins infirmiers", icon: "🩺", color: "rose" },
      { id: "pharmacy",    label: "Pharmacie",      icon: "💊", color: "lime" },
    ],
  },
];

// Tailwind class lookups (kept inline so no purge issues)
const SUBJECT_COLOR: Record<string, { chip: string; chipActive: string; ring: string }> = {
  blue:     { chip: "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/30",         chipActive: "bg-blue-600 text-white border-transparent",       ring: "ring-blue-500/40" },
  indigo:   { chip: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/30", chipActive: "bg-gradient-to-r from-indigo-500 to-blue-500 text-white border-transparent",     ring: "ring-indigo-500/40" },
  violet:   { chip: "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/30", chipActive: "bg-violet-600 text-white border-transparent",   ring: "ring-violet-500/40" },
  emerald:  { chip: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30", chipActive: "bg-emerald-600 text-white border-transparent", ring: "ring-emerald-500/40" },
  cyan:     { chip: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/30",         chipActive: "bg-cyan-600 text-white border-transparent",        ring: "ring-cyan-500/40" },
  slate:    { chip: "bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/30",     chipActive: "bg-gradient-to-r from-slate-500 to-slate-700 text-white border-transparent",     ring: "ring-slate-500/40" },
  sky:      { chip: "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30",             chipActive: "bg-gradient-to-r from-sky-500 to-blue-500 text-white border-transparent",        ring: "ring-sky-500/40" },
  amber:    { chip: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30",     chipActive: "bg-amber-600 text-white border-transparent",   ring: "ring-amber-500/40" },
  rose:     { chip: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30",         chipActive: "bg-rose-600 text-white border-transparent",       ring: "ring-rose-500/40" },
  stone:    { chip: "bg-stone-500/10 text-stone-700 dark:text-stone-300 border-stone-500/30",     chipActive: "bg-gradient-to-r from-stone-500 to-stone-700 text-white border-transparent",     ring: "ring-stone-500/40" },
  orange:   { chip: "bg-orange-500/10 text-orange-700 dark:text-orange-300 border-orange-500/30", chipActive: "bg-gradient-to-r from-orange-500 to-red-500 text-white border-transparent",      ring: "ring-orange-500/40" },
  pink:     { chip: "bg-pink-500/10 text-pink-700 dark:text-pink-300 border-pink-500/30",         chipActive: "bg-pink-600 text-white border-transparent",    ring: "ring-pink-500/40" },
  teal:     { chip: "bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/30",         chipActive: "bg-gradient-to-r from-teal-500 to-emerald-500 text-white border-transparent",    ring: "ring-teal-500/40" },
  neutral:  { chip: "bg-neutral-500/10 text-neutral-700 dark:text-neutral-300 border-neutral-500/30", chipActive: "bg-gradient-to-r from-neutral-500 to-neutral-700 text-white border-transparent", ring: "ring-neutral-500/40" },
  fuchsia:  { chip: "bg-fuchsia-500/10 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-500/30", chipActive: "bg-pink-600 text-white border-transparent", ring: "ring-fuchsia-500/40" },
  purple:   { chip: "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/30", chipActive: "bg-gradient-to-r from-purple-500 to-violet-500 text-white border-transparent",   ring: "ring-purple-500/40" },
  red:      { chip: "bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/30",             chipActive: "bg-gradient-to-r from-red-500 to-rose-500 text-white border-transparent",        ring: "ring-red-500/40" },
  lime:     { chip: "bg-lime-500/10 text-lime-700 dark:text-lime-300 border-lime-500/30",         chipActive: "bg-gradient-to-r from-lime-500 to-emerald-500 text-white border-transparent",    ring: "ring-lime-500/40" },
};

/** Look up a subject by id (returns undefined for "custom" or unknown ids). */
function findCourseSubject(id: string): CourseSubject | undefined {
  for (const g of COURSE_SUBJECT_GROUPS) {
    const found = g.subjects.find((s) => s.id === id);
    if (found) return found;
  }
  return undefined;
}

/** Decide whether a folder counts as "formation" — surfaces the student mode. */
function isFormationFolder(folder?: Folder | null): boolean {
  if (!folder) return false;
  if (folder.id === "f3") return true;
  return /cours|formation|[ée]tud|education|apprent|[ée]cole|tuto/i.test(folder.name);
}

// Single default folder — the back-office STT module is scoped to academic
// courses (formation). Users can still create additional folders via the
// "+ Dossier" button.
const initialFolders: Folder[] = [
  { id: "f3", name: "Cours & Formations", description: "Notes de cours et sessions de formation. L'IA doit extraire : concepts clés, définitions, exemples, points à retenir.", color: "bg-amber-500", icon: "📚", count: 1, storage: "local" },
];

// localStorage keys — namespaced under jaido:stt:* so they don't collide
// with other modules. Bump the suffix if the schema ever changes in a way
// that would break loading old payloads.
const STORAGE_KEYS = {
  history: "jaido:stt:history:v1",
  // v2 — schema bump after restricting the default catalog to "Cours & Formations" only.
  // Old v1 keys are left in localStorage but ignored; the new code re-seeds from initialFolders.
  folders: "jaido:stt:folders:v2",
} as const;

// Mock history — only formation-flavoured entries since the back-office STT
// scope is limited to "Cours & Formations".
const mockHistory: Transcription[] = [
  { id: "t6", text: "Cours sur les architectures microservices. Docker, Kubernetes, API Gateway, service mesh.", language: "fr", duration: "45:00", date: "Il y a 2 jours", source: "file", fileName: "cours-microservices.mp3", folderId: "f3", subject: "Formation Microservices — Module 3", storageType: "mcp", storageMcp: "AWS S3",       storageMcpPath: "jaido-bucket / formations / microservices /", courseSubjectId: "informatics", courseSubjectLabel: "Informatique" },
];

// ═══════════════════════════════════════════════════════════════════════════════
//  MAIN PAGE
// ═══════════════════════════════════════════════════════════════════════════════

export function SpeechToTextPage() {
  const { t } = useTranslation();
  const { dateFnsDatePattern, timeFormat } = usePreferences();
  const { hasPermission } = usePermissions();
  const canParticipants = hasPermission("speech-to-text", "participants");
  const [activeTab, setActiveTab] = useState<"record" | "upload" | "history" | "library">("record");
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [language, setLanguage] = useState("auto");
  const [transcriptionText, setTranscriptionText] = useState("");
  const [showFullTranscription, setShowFullTranscription] = useState(false);
  const [lastRecordingInfo, setLastRecordingInfo] = useState<{ duration: string; date: string; folder: string; subject: string } | null>(null);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [history, setHistory] = useState<Transcription[]>(mockHistory);
  // Tracks whether we've finished the initial hydration from localStorage —
  // we use this to avoid overwriting persisted data with the default mocks
  // during the first render (before the load effect has run).
  const [storageHydrated, setStorageHydrated] = useState(false);
  const [searchHistory, setSearchHistory] = useState("");
  const [uploadFile, setUploadFile] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [showTemplates, setShowTemplates] = useState(false);
  const [extractedTasks, setExtractedTasks] = useState<ExtractedTask[]>([]);
  const [showTasks, setShowTasks] = useState(false);
  // Folders & Subject
  const [folders, setFolders] = useState<Folder[]>(initialFolders);
  const [selectedFolderId, setSelectedFolderId] = useState<string>("");
  const [subject, setSubject] = useState("");
  // Course subject (only used when the chosen folder is a "formation" folder)
  // Free-text "matière" — typed by the user, suggested from existing entries.
  // Persisted on each recording as `courseSubjectLabel` so the library can
  // group recordings under the same matière (e.g. "Informatique" gathers
  // "Cours Cloud", "Cours DevOps" etc.). Replaces the old rigid 18-matière
  // picker — friendlier and more flexible.
  const [matiere, setMatiere] = useState<string>("");
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [deletingFolderId, setDeletingFolderId] = useState<string | null>(null);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderDesc, setNewFolderDesc] = useState("");
  const [newFolderEmoji, setNewFolderEmoji] = useState("📁");
  const [newFolderStorage, setNewFolderStorage] = useState<FolderStorage>("local");
  const [localPath, setLocalPath] = useState("");
  const [selectedMcp, setSelectedMcp] = useState("");
  const [showMicError, setShowMicError] = useState(false);
  const [cloudProviders, setCloudProviders] = useState<CloudProvider[]>([]);
  const [preferencesLang, setPreferencesLang] = useState<string | null>(null);

  // ─── localStorage persistence ──────────────────────────────────────────
  // Persists `history` and `folders` so transcriptions survive page refresh.
  // We don't store audio (would blow past the ~5 MB localStorage limit) — for
  // that we'd switch to IndexedDB. Text + metadata is < 10 KB per record so
  // localStorage is more than enough for thousands of recordings.
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const rawHistory = window.localStorage.getItem(STORAGE_KEYS.history);
      if (rawHistory) {
        const parsed = JSON.parse(rawHistory);
        if (Array.isArray(parsed)) setHistory(parsed);
      }
      const rawFolders = window.localStorage.getItem(STORAGE_KEYS.folders);
      if (rawFolders) {
        const parsed = JSON.parse(rawFolders);
        if (Array.isArray(parsed) && parsed.length > 0) setFolders(parsed);
      }
    } catch (err) {
      console.error("[STT] Failed to load from localStorage:", err);
    } finally {
      setStorageHydrated(true);
    }
  }, []);

  // Persist whenever history or folders change — but only after hydration to
  // avoid overwriting freshly-loaded data with the React defaults on mount.
  useEffect(() => {
    if (!storageHydrated || typeof window === "undefined") return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history));
    } catch (err) {
      if (err instanceof DOMException && (err.name === "QuotaExceededError" || err.code === 22)) {
        toast.error("Stockage local saturé", {
          description: "Supprime quelques anciens enregistrements pour libérer de l'espace.",
        });
      } else {
        console.error("[STT] Failed to save history:", err);
      }
    }
  }, [history, storageHydrated]);

  useEffect(() => {
    if (!storageHydrated || typeof window === "undefined") return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.folders, JSON.stringify(folders));
    } catch (err) {
      console.error("[STT] Failed to save folders:", err);
    }
  }, [folders, storageHydrated]);

  // Load the user's preferred transcription language from /settings/preferences
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await settingsService.getPreferences();
        if (!cancelled && res?.data?.language) {
          setPreferencesLang(res.data.language);
        }
      } catch (err) {
        console.error("Failed to fetch transcription language preference:", err);
      }
    })();
    return () => { cancelled = true; };
  }, []);
  const userId = useAppSelector((s) => s.userWorkspace.userId);
  const tenantId = useAppSelector((s) => s.userWorkspace.tenantId);

  // Fetch cloud providers from API filtered by cat_cloud services
  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const res = await fetch(
          `${RAG_API}/rag/cloud/providers?user_id=${userId}&tenant_id=${tenantId}`,
          { headers: { accept: "application/json" }, signal: controller.signal }
        );
        if (!res.ok) return;
        const json = await res.json();
        const providers: any[] = json.data?.providers ?? [];
        const cloudOnly = providers
          .filter((p) => CLOUD_SERVICE_IDS.has(p.provider))
          .map((p) => {
            const meta = CLOUD_PROVIDER_META[p.provider] ?? { icon: "☁️", color: "bg-violet-500" };
            const serviceDef = CATEGORIES.find((c) => c.id === "cloud")?.services.find((s) => s.id === p.provider);
            return {
              id: p.provider,
              provider: p.provider,
              name: serviceDef?.name ?? p.provider,
              desc: p.account_label ?? "default",
              icon: meta.icon,
              connected: p.connected ?? false,
            };
          });
        setCloudProviders(cloudOnly);
        if (cloudOnly.length > 0 && !cloudOnly.find((p) => p.id === selectedMcp)) {
          const firstConnected = cloudOnly.find((p) => p.connected);
          if (firstConnected) setSelectedMcp(firstConnected.id);
        }
      } catch (err: any) {
        if (err.name !== "AbortError") console.error("Failed to fetch cloud providers:", err);
      }
    })();
    return () => controller.abort();
  }, [userId, tenantId]);
  // Speakers
  const [speakerMode, setSpeakerMode] = useState<"auto" | "2" | "3" | "4+">("auto");
  const [speakerNames, setSpeakerNames] = useState<string[]>(["", "", ""]);
  const [detectedSpeakers, setDetectedSpeakers] = useState<{ id: string; name: string; color: string; duration: number }[]>([]);
  const [activeSpeakerIdx, setActiveSpeakerIdx] = useState(0);
  const [isEditing, setIsEditing] = useState(false);
  const [openAssignDropdown, setOpenAssignDropdown] = useState<string | null>(null);
  const [movingTranscription, setMovingTranscription] = useState<string | null>(null);
  const [filterFolderId, setFilterFolderId] = useState<string>("all");
  // Student mode (formation folder click → mode picker → study workspace)
  const [studyTarget, setStudyTarget] = useState<Transcription | null>(null);
  const [studyPickerOpen, setStudyPickerOpen] = useState(false);
  const [studyMode, setStudyMode] = useState<StudyMode | null>(null);
  // Evaluation mode (formation card → "S'évaluer" → picker → 6 modes)
  const [evalTarget, setEvalTarget] = useState<Transcription | null>(null);
  const [evalPickerOpen, setEvalPickerOpen] = useState(false);
  const [evalMode, setEvalMode] = useState<EvalMode | null>(null);
  // Lightweight audio preview — just listen + read, no workspace.
  const [previewTarget, setPreviewTarget] = useState<Transcription | null>(null);
  const phraseIndex = useRef(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const spkTimerRef = useRef<NodeJS.Timeout | null>(null);
  // Audio recording refs & state
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const mimeTypeRef = useRef("");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const transcriptionTextRef = useRef("");

  // ─── Voice-to-Text Hook ─────────────────────────────────────────────────────

  // "auto" mode uses the user's saved preference from /settings/preferences.
  // While the preference is loading we default to "en" — never read i18n/localStorage.
  const resolvedLang = language === "auto"
    ? (preferencesLang ?? "en")
    : language;
  const voiceLang = resolvedLang === "fr" ? "fr-FR"
    : resolvedLang === "en" ? "en-US"
    : resolvedLang === "de" ? "de-DE"
    : `${resolvedLang}-${resolvedLang.toUpperCase()}`;

  const { isListening, isSupported, interim, analyser, start: voiceStart, stop: voiceStop } = useVoiceToText({
    lang: voiceLang,
    onResult: (transcript) => {
      setTranscriptionText(prev => {
        const newText = prev ? prev + " " + transcript : transcript;
        transcriptionTextRef.current = newText;
        return newText;
      });
    },
  });

  // ─── Recording ──────────────────────────────────────────────────────────────

  const startRecording = useCallback(async () => {
    setIsRecording(true);
    setTranscriptionText("");
    transcriptionTextRef.current = "";
    setHighlights([]);
    setExtractedTasks([]);
    setShowTasks(false);
    setShowTemplates(false);
    setDetectedSpeakers([]);
    setActiveSpeakerIdx(0);
    setRecordingSeconds(0);
    setAudioUrl(null);
    setIsPlaying(false);
    phraseIndex.current = 0;

    // Start real voice recognition (speech-to-text)
    voiceStart();

    // Start MediaRecorder to capture the audio file
    try {
      const getUserMedia: ((c: MediaStreamConstraints) => Promise<MediaStream>) | undefined =
        navigator.mediaDevices?.getUserMedia?.bind(navigator.mediaDevices) ??
        (navigator as any).getUserMedia?.bind(navigator) ??
        (navigator as any).webkitGetUserMedia?.bind(navigator);

      if (getUserMedia) {
        const stream = await getUserMedia({ audio: true });
        streamRef.current = stream;

        const types = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"];
        let mime = "";
        for (const t of types) {
          if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t)) { mime = t; break; }
        }
        mimeTypeRef.current = mime;

        const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
        mediaRecorderRef.current = recorder;
        audioChunksRef.current = [];

        recorder.ondataavailable = (e: BlobEvent) => {
          if (e.data && e.data.size > 0) audioChunksRef.current.push(e.data);
        };

        recorder.onstop = () => {
          const blob = new Blob(audioChunksRef.current, { type: mime || "audio/webm" });
          if (blob.size > 0) {
            const reader = new FileReader();
            reader.onloadend = () => {
              if (typeof reader.result === "string") setAudioUrl(reader.result);
            };
            reader.readAsDataURL(blob);
          }
          stream.getTracks().forEach(track => track.stop());
          streamRef.current = null;
        };

        recorder.onerror = () => {
          toast.error("Recording error");
          stream.getTracks().forEach(track => track.stop());
          streamRef.current = null;
        };

        recorder.start();
      }
    } catch {
      // Audio recording not available — voice recognition still works
    }

    timerRef.current = setInterval(() => setRecordingSeconds(s => s + 1), 1000);

    // Simulate transcription phrases
    intervalRef.current = setInterval(() => {
      if (phraseIndex.current < simulatedPhrases.length) {
        const phrase = simulatedPhrases[phraseIndex.current];
        setTranscriptionText(prev => {
          const newText = prev + phrase;
          transcriptionTextRef.current = newText;
          return newText;
        });
        phraseIndex.current++;
      } else {
        if (intervalRef.current) clearInterval(intervalRef.current);
      }
    }, 900);

    // Simulate speaker detection
    const spkColors = ["bg-violet-500", "bg-blue-500", "bg-emerald-500"];
    const spkNames = speakerMode !== "auto"
      ? speakerNames.filter(n => n.trim()).map((n, i) => n || t("speech_to_text.speaker_default", { index: i + 1 }))
      : [t("speech_to_text.speaker_default", { index: 1 }), t("speech_to_text.speaker_default", { index: 2 }), t("speech_to_text.speaker_default", { index: 3 })];
    setTimeout(() => {
      setDetectedSpeakers([{ id: "spk-1", name: spkNames[0] || t("speech_to_text.speaker_default", { index: 1 }), color: spkColors[0], duration: 0 }]);
      toast.success(spkNames[0] ? t("speech_to_text.speaker_detected_name", { index: 1, name: spkNames[0] }) : t("speech_to_text.speaker_detected", { index: 1 }));
    }, 2000);
    setTimeout(() => {
      setDetectedSpeakers(prev => [...prev, { id: "spk-2", name: spkNames[1] || t("speech_to_text.speaker_default", { index: 2 }), color: spkColors[1], duration: 0 }]);
      setActiveSpeakerIdx(1);
      toast.success(spkNames[1] ? t("speech_to_text.speaker_detected_name", { index: 2, name: spkNames[1] }) : t("speech_to_text.speaker_detected", { index: 2 }));
    }, 5000);
    setTimeout(() => {
      setDetectedSpeakers(prev => [...prev, { id: "spk-3", name: spkNames[2] || t("speech_to_text.speaker_default", { index: 3 }), color: spkColors[2], duration: 0 }]);
      setActiveSpeakerIdx(2);
      toast.success(spkNames[2] ? t("speech_to_text.speaker_detected_name", { index: 3, name: spkNames[2] }) : t("speech_to_text.speaker_detected", { index: 3 }));
    }, 8000);

    // Update speaker durations every second
    spkTimerRef.current = setInterval(() => {
      setDetectedSpeakers(prev => prev.map((s, i) => ({
        ...s,
        duration: s.duration + (i === Math.floor(Math.random() * prev.length) ? 1 : 0),
      })));
      setActiveSpeakerIdx(Math.floor(Math.random() * 3));
    }, 1000);
  }, [speakerMode, speakerNames, voiceStart]);

  const stopRecording = useCallback(() => {
    setIsRecording(false);
    setIsPaused(false);
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (timerRef.current) clearInterval(timerRef.current);
    if (spkTimerRef.current) clearInterval(spkTimerRef.current);

    // Stop voice recognition — this commits any pending text via onResult
    voiceStop();

    // Ensure we have text (use simulation fallback if voice recognition produced nothing)
    if (!transcriptionTextRef.current.trim()) {
      const fallback = simulatedPhrases.join("");
      setTranscriptionText(fallback);
      transcriptionTextRef.current = fallback;
    }

    // Stop MediaRecorder — this triggers recorder.onstop which sets audioUrl
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      mediaRecorderRef.current.requestData();
      mediaRecorderRef.current.stop();
    }

    // Wait for React to process the voiceStop → onResult → setTranscriptionText update,
    // then read the committed text from the ref (avoids nested setState anti-pattern)
    setTimeout(() => {
      const finalText = transcriptionTextRef.current.trim();
      if (finalText) {
        const folder = folders.find(f => f.id === selectedFolderId);
        const dur = `${Math.floor(recordingSeconds / 60)}:${String(recordingSeconds % 60).padStart(2, "0")}`;
        const newT: Transcription = {
          id: `t-${Date.now()}`, text: finalText, language, duration: dur,
          date: t("speech_to_text.now"), source: "mic", highlights: highlights.length > 0 ? highlights : undefined,
          folderId: selectedFolderId || undefined, subject: subject.trim() || undefined,
          storageType: folder?.storage || "local",
          storagePath: folder?.storage === "local" ? localPath || "C:\\Users\\Documents\\Dalenda\\" : undefined,
          storageMcp: folder?.storage === "mcp" ? selectedMcp.replace("-", " ").replace(/\b\w/g, l => l.toUpperCase()) : undefined,
          storageMcpPath: folder?.storage === "mcp" ? `${folder.name} / ${subject.trim()} /` : undefined,
          // Free-text matière chosen via the bubble (e.g. "Informatique").
          // Only attach when the folder is a formation one — otherwise the
          // bubble wasn't shown, so matière is meaningless.
          ...(isFormationFolder(folder) && matiere ? { courseSubjectLabel: matiere } : {}),
        };
        setHistory(h => [newT, ...h]);
        if (selectedFolderId) {
          setFolders(f => f.map(fd => fd.id === selectedFolderId ? { ...fd, count: fd.count + 1 } : fd));
        }
        setLastRecordingInfo({ duration: dur, date: t("speech_to_text.now"), folder: folder?.name || "", subject: subject.trim() });
      }
      setShowFullTranscription(true);
    }, 150);
  }, [language, recordingSeconds, highlights, voiceStop, folders, selectedFolderId, subject, localPath, selectedMcp, matiere]);

  // ─── Highlight ──────────────────────────────────────────────────────────────

  const addHighlight = useCallback(() => {
    if (!isRecording) return;
    const currentText = interim || transcriptionText.split(/[.!?]+/).filter(s => s.trim()).pop() || "";
    const hl: Highlight = { time: recordingSeconds, text: currentText.trim() };
    setHighlights(prev => [...prev, hl]);
    toast.success(t("speech_to_text.moment_marked"), { description: t("speech_to_text.at_time", { time: `${Math.floor(recordingSeconds / 60)}:${String(recordingSeconds % 60).padStart(2, "0")}` }) });
  }, [isRecording, recordingSeconds, interim, transcriptionText]);
  const [mcpPath, setMcpPath] = useState("");

  // ─── Folder edit / delete helpers ───────────────────────────────────────────
  const resetFolderForm = useCallback(() => {
    setNewFolderName("");
    setNewFolderDesc("");
    setNewFolderEmoji("📁");
    setNewFolderStorage("local");
    setMcpPath("");
    setLocalPath("");
  }, []);

  const closeFolderModal = useCallback(() => {
    setShowNewFolder(false);
    setEditingFolderId(null);
    resetFolderForm();
  }, [resetFolderForm]);

  const openEditFolder = useCallback((folderId: string) => {
    const f = folders.find(fd => fd.id === folderId);
    if (!f) return;
    setEditingFolderId(folderId);
    setNewFolderName(f.name);
    setNewFolderDesc(f.description);
    setNewFolderEmoji(f.icon);
    setNewFolderStorage(f.storage);
    setMcpPath(f.mcpPath ?? "");
    setShowNewFolder(true);
  }, [folders]);

  const confirmDeleteFolder = useCallback(() => {
    if (!deletingFolderId) return;
    const folder = folders.find(f => f.id === deletingFolderId);
    setHistory(prev => prev.map(tr => tr.folderId === deletingFolderId ? { ...tr, folderId: undefined } : tr));
    setFolders(prev => prev.filter(f => f.id !== deletingFolderId));
    if (selectedFolderId === deletingFolderId) setSelectedFolderId("");
    if (filterFolderId === deletingFolderId) setFilterFolderId("all");
    toast.success(t("speech_to_text.folder_deleted_toast", { name: folder?.name ?? "" }));
    setDeletingFolderId(null);
  }, [deletingFolderId, folders, selectedFolderId, filterFolderId, t]);

  // ─── Extract Tasks ──────────────────────────────────────────────────────────

  const extractTasks = useCallback(() => {
    const taskPatterns = [
      "Il faut qu'on augmente le budget pub de 5K.",
      "Karim, tu t'occupes de contacter l'agence.",
      "Prochaine réunion vendredi à 10h.",
    ];
    const tasks: ExtractedTask[] = taskPatterns.map((t, i) => ({ id: `task-${i}`, text: t, done: false }));
    setExtractedTasks(tasks);
    setShowTasks(true);
    toast.success(t("speech_to_text.tasks_extracted_toast", { count: tasks.length }));
  }, []);

  const sendTasksToKanban = useCallback(() => {
    toast.success(t("speech_to_text.tasks_sent_kanban", { count: extractedTasks.filter(t => !t.done).length }));
    setExtractedTasks(prev => prev.map(t => ({ ...t, done: true })));
  }, [extractedTasks]);

  // ─── File Upload ────────────────────────────────────────────────────────────

  const [uploadFileInfo, setUploadFileInfo] = useState<{ name: string; size: string; type: string } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback((file: File) => {
    const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
    setUploadFileInfo({ name: file.name, size: `${sizeMB} MB`, type: file.type.split("/")[1]?.toUpperCase() || "AUDIO" });
    setUploadFile(file.name);
    setUploadProgress(0);
    setIsTranscribing(true);
    setExtractedTasks([]);
    setShowTasks(false);
    setShowTemplates(false);

    const uploadTimer = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 100) {
          clearInterval(uploadTimer);
          setIsTranscribing(false);
          const text = "Discussion sur les objectifs trimestriels. Le directeur commercial a présenté les résultats du Q1 avec une croissance de 23%. Il faut mettre à jour le pipeline de vente. L'équipe technique a confirmé le lancement de la V2 pour fin avril. On doit recruter 2 développeurs front-end. Budget marketing augmenté de 15K. Prochaine étape : Sofia envoie le brief à l'agence.";
          setTranscriptionText(text);
          const uploadFolder = folders.find(f => f.id === selectedFolderId);
          const newT: Transcription = {
            id: `t-${Date.now()}`, text, language, duration: "5:32",
            date: t("speech_to_text.now"), source: "file", fileName: file.name,
            folderId: selectedFolderId || undefined, subject: subject.trim() || undefined,
            ...(isFormationFolder(uploadFolder) && matiere ? { courseSubjectLabel: matiere } : {}),
          };
          setHistory(prev => [newT, ...prev]);
          toast.success(t("speech_to_text.transcribed_success", { name: file.name }));
          return 100;
        }
        return prev + 2;
      });
    }, 50);
  }, [language, selectedFolderId, subject, folders, t, matiere]);

  const handleFileUpload = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowedTypes = ["audio/mpeg", "audio/wav", "audio/ogg", "audio/webm", "audio/flac", "audio/aac", "audio/mp4", "audio/x-m4a", "video/mp4"];
    if (!allowedTypes.includes(file.type) && !file.name.match(/\.(mp3|wav|m4a|ogg|webm|flac|aac|mp4)$/i)) {
      toast.error(t("speech_to_text.format_not_supported_detail"));
      return;
    }
    if (file.size > 100 * 1024 * 1024) {
      toast.error(t("speech_to_text.file_too_large_detail"));
      return;
    }
    processFile(file);
    e.target.value = "";
  }, [processFile]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  }, [processFile]);


  // ─── Export PDF ─────────────────────────────────────────────────────────────

  const handleExportPDF = async () => {
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    const pageW = doc.internal.pageSize.getWidth();
    const date = dfFormat(new Date(), `${dateFnsDatePattern} ${timePattern(timeFormat)}`);

    doc.setFillColor(99, 102, 241);
    doc.rect(0, 0, pageW, 25, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text(t("speech_to_text.jaido_transcription_pdf"), 14, 12);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(`${date} | ${t("speech_to_text.lang_label_pdf")}: ${language.toUpperCase()}`, 14, 19);

    if (highlights.length > 0) {
      doc.text(t("speech_to_text.important_moments_count", { count: highlights.length }), pageW - 14, 12, { align: "right" });
    }

    let y = 35;
    doc.setTextColor(30, 30, 40);
    doc.setFontSize(10);
    const lines = doc.splitTextToSize(transcriptionText, pageW - 28);
    lines.forEach((line: string) => {
      if (y > doc.internal.pageSize.getHeight() - 20) { doc.addPage(); y = 20; }
      doc.text(line, 14, y);
      y += 5;
    });

    if (highlights.length > 0) {
      y += 10;
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(99, 102, 241);
      doc.text(t("speech_to_text.important_moments_pdf"), 14, y);
      y += 6;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(60, 60, 70);
      highlights.forEach(hl => {
        doc.text(`[${Math.floor(hl.time / 60)}:${String(hl.time % 60).padStart(2, "0")}] ${hl.text}`, 14, y);
        y += 5;
      });
    }

    if (extractedTasks.length > 0) {
      y += 10;
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(16, 185, 129);
      doc.text(t("speech_to_text.extracted_tasks_pdf"), 14, y);
      y += 6;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(60, 60, 70);
      extractedTasks.forEach(t => { doc.text(`- ${t.text}`, 14, y); y += 5; });
    }

    const ph = doc.internal.pageSize.getHeight();
    doc.setDrawColor(230, 230, 235);
    doc.line(14, ph - 12, pageW - 14, ph - 12);
    doc.setTextColor(160, 160, 170);
    doc.setFontSize(7);
    doc.text(t("speech_to_text.jaido_speech_to_text_pdf"), 14, ph - 7);

    doc.save(`transcription-${new Date().toISOString().slice(0, 10)}.pdf`);
    toast.success(t("speech_to_text.pdf_downloaded"));
  };

  // ─── Export SRT ─────────────────────────────────────────────────────────────

  const handleExportSRT = () => {
    const sentences = transcriptionText.split(/[.!?]+/).filter(s => s.trim());
    let srt = "";
    sentences.forEach((s, i) => {
      const start = i * 3;
      const end = start + 3;
      srt += `${i + 1}\n${String(Math.floor(start / 60)).padStart(2, "0")}:${String(start % 60).padStart(2, "0")}:00,000 --> ${String(Math.floor(end / 60)).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}:00,000\n${s.trim()}\n\n`;
    });
    const blob = new Blob([srt], { type: "text/srt;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `transcription-${new Date().toISOString().slice(0, 10)}.srt`; a.click();
    toast.success(t("speech_to_text.srt_subtitle_downloaded"));
  };

  const handleCopy = () => { navigator.clipboard.writeText(transcriptionText); toast.success(t("speech_to_text.copied")); };
  const handleDownloadTxt = () => {
    const blob = new Blob([transcriptionText], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `transcription-${new Date().toISOString().slice(0, 10)}.txt`; a.click();
    toast.success(t("speech_to_text.txt_downloaded_toast"));
  };

  const canRecord = !!selectedFolderId && selectedFolderId !== "none" && subject.trim().length > 0;
  const missingFields = [
    ...(!selectedFolderId || selectedFolderId === "none" ? [t("speech_to_text.folder_label")] : []),
    ...(!subject.trim() ? [t("speech_to_text.subject_label")] : []),
  ];

  const filteredHistory = history.filter(t => {
    if (searchHistory && !t.text.toLowerCase().includes(searchHistory.toLowerCase()) && !(t.subject || "").toLowerCase().includes(searchHistory.toLowerCase())) return false;
    if (filterFolderId !== "all" && t.folderId !== filterFolderId) return false;
    return true;
  });

  // Distinct list of matières the user has already used + count per matière.
  // Drives the autocomplete chips + the badge counts in MatiereBubble.
  const matiereCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const tr of history) {
      const label = tr.courseSubjectLabel?.trim();
      if (!label) continue;
      counts[label] = (counts[label] ?? 0) + 1;
    }
    return counts;
  }, [history]);
  const existingMatieres = useMemo(() => Object.keys(matiereCounts), [matiereCounts]);

  // ─── Student Study Mode ────────────────────────────────────────────────
  // The folder-type detection lives at module level (`isFormationFolder`)
  // so it can be used safely both in JSX above and in stable useCallback deps.
  const openStudyForTranscription = useCallback(
    (tr: Transcription) => {
      const folder = folders.find(f => f.id === tr.folderId);
      if (!isFormationFolder(folder)) return false;
      setStudyTarget(tr);
      // Skip the 3-card picker — go straight into Studio. Students can still
      // switch via the "Carte / Studio / Split" tabs in the workspace header.
      setStudyMode("studio");
      setStudyPickerOpen(false);
      return true;
    },
    [folders]
  );

  const closeStudy = useCallback(() => {
    setStudyMode(null);
    setStudyPickerOpen(false);
    setStudyTarget(null);
  }, []);

  const studyTargetForWorkspace: StudyTranscription | null = studyTarget
    ? {
        id: studyTarget.id,
        subject: studyTarget.subject,
        text: studyTarget.text,
        language: studyTarget.language,
        duration: studyTarget.duration,
        date: studyTarget.date,
        fileName: studyTarget.fileName,
        courseSubjectId: studyTarget.courseSubjectId,
        courseSubjectLabel: studyTarget.courseSubjectLabel,
      }
    : null;

  // ─── Evaluation flow ────────────────────────────────────────────────────
  const openEvaluationPicker = useCallback((tr: Transcription) => {
    setEvalTarget(tr);
    setEvalMode(null);
    setEvalPickerOpen(true);
  }, []);

  const closeEvaluation = useCallback(() => {
    setEvalPickerOpen(false);
    setEvalMode(null);
    setEvalTarget(null);
  }, []);

  const evalTargetForRunner: EvalTarget | null = evalTarget
    ? {
        id: evalTarget.id,
        subject: evalTarget.subject,
        language: evalTarget.language,
        duration: evalTarget.duration,
        date: evalTarget.date,
        text: evalTarget.text,
        courseSubjectId: evalTarget.courseSubjectId,
        courseSubjectLabel: evalTarget.courseSubjectLabel,
      }
    : null;

  const tabs = [
    { id: "record" as const, label: t("speech_to_text.record_tab"), icon: MicIcon },
    { id: "upload" as const, label: t("speech_to_text.upload_tab"), icon: UploadCloudIcon },
    { id: "history" as const, label: t("speech_to_text.history_tab"), icon: HistoryIcon, badge: String(history.length) },
    { id: "library" as const, label: "Mes enregistrements", icon: GraduationCapIcon, badge: String(history.filter(h => isFormationFolder(folders.find(f => f.id === h.folderId))).length) },
  ];

  return (
    <div className="space-y-5">

      {/* ══ HERO HEADER ══════════════════════════════════════════════ */}
      <div className="relative overflow-hidden rounded-2xl bg-violet-700 p-6 text-white shadow-xl">
        {/* Background blobs */}
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-10 left-10 h-40 w-40 rounded-full bg-pink-400/20 blur-2xl" />
        {/* Animated dots grid */}
        <div className="pointer-events-none absolute inset-0 opacity-10"
          style={{ backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)", backgroundSize: "24px 24px" }} />

        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-4">
            <motion.div animate={{ rotate: isRecording ? [0, 5, -5, 0] : 0 }} transition={{ duration: 0.5, repeat: isRecording ? Infinity : 0 }}
              className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm shadow-lg border border-white/30">
              <Volume2Icon className="h-7 w-7 text-white" />
            </motion.div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">{t("speech_to_text.recording_studio")}</h1>
              <p className="text-sm text-white/70 mt-0.5">{t("speech_to_text.recording_studio_desc")}</p>
            </div>
          </div>
          {/* Stats */}
          <div className="hidden md:flex items-center gap-6">
            {[
              { label: t("speech_to_text.transcriptions"), value: history.length, icon: "🎙️" },
              { label: t("speech_to_text.folders"), value: folders.length, icon: "📁" },
              { label: t("speech_to_text.in_progress"), value: isRecording ? 1 : 0, icon: "⚡" },
            ].map(s => (
              <div key={s.label} className="text-center">
                <div className="text-2xl font-bold">{s.value}</div>
                <div className="text-[10px] text-white/60 flex items-center gap-1 justify-center">{s.icon} {s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Recording live indicator */}
        {isRecording && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            className={`mt-4 flex items-center gap-2 rounded-xl backdrop-blur-sm border px-4 py-2.5 w-fit ${isPaused ? "bg-amber-500/15 border-amber-400/20" : "bg-white/15 border-white/20"}`}>
            {isPaused ? (
              <motion.span animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1.2, repeat: Infinity }}
                className="h-2 w-2 rounded-full bg-amber-400" />
            ) : (
              <motion.span animate={{ scale: [1, 1.3, 1], opacity: [1, 0.5, 1] }} transition={{ duration: 1, repeat: Infinity }}
                className="h-2 w-2 rounded-full bg-red-400 shadow-lg shadow-red-400/50" />
            )}
            <span className="text-sm font-semibold text-white">{isPaused ? t("speech_to_text.paused") : t("speech_to_text.recording_in_progress")}</span>
            <span className="text-white/60 text-xs">· <Timer isRunning={isRecording && !isPaused} /></span>
          </motion.div>
        )}
      </div>

      {/* ══ TABS ═════════════════════════════════════════════════════ */}
      <div className="flex items-center gap-2 rounded-2xl border border-border/60 bg-muted/30 p-1.5">
        {tabs.map(tab => (
          <motion.button key={tab.id} onClick={() => setActiveTab(tab.id)}
            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
            className={`relative flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all ${
              activeTab === tab.id
                ? "bg-violet-600 text-white shadow-lg shadow-violet-500/25"
                : "text-muted-foreground hover:text-foreground hover:bg-background/60"
            }`}>
            <tab.icon className="h-4 w-4" />
            <span>{tab.label}</span>
            {tab.badge && (
              <span className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${
                activeTab === tab.id ? "bg-white/20 text-white" : "bg-primary/10 text-primary"
              }`}>{tab.badge}</span>
            )}
          </motion.button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={activeTab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.25, ease: "easeOut" }}>

          {/* ══ TAB: RECORD ════════════════════════════════════════════ */}
          {activeTab === "record" && (
            <div className="space-y-5">

              {/* ══ FULL TRANSCRIPTION VIEW (after recording) ══════════ */}
              {showFullTranscription && !isRecording ? (
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: "easeOut" }}>
                  {/* Result header */}
                  <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }}
                    className="rounded-2xl bg-emerald-500/10 border border-emerald-500/20 p-5 mb-5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.2 }}
                          className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500 shadow-lg shadow-emerald-500/30">
                          <CheckIcon className="h-6 w-6 text-white" />
                        </motion.div>
                        <div>
                          <h2 className="font-bold text-lg">{t("speech_to_text.transcription_complete")}</h2>
                          <div className="flex items-center gap-3 mt-1">
                            {lastRecordingInfo?.folder && (
                              <span className="text-[11px] text-muted-foreground flex items-center gap-1">📁 {lastRecordingInfo.folder}</span>
                            )}
                            {lastRecordingInfo?.subject && (
                              <span className="text-[11px] text-muted-foreground flex items-center gap-1">📝 {lastRecordingInfo.subject}</span>
                            )}
                            {lastRecordingInfo?.duration && (
                              <span className="text-[11px] text-muted-foreground flex items-center gap-1"><ClockIcon className="h-3 w-3" /> {lastRecordingInfo.duration}</span>
                            )}
                            <span className="text-[11px] text-muted-foreground">{t("speech_to_text.words_count_label", { count: transcriptionText.split(" ").filter(Boolean).length })}</span>
                          </div>
                        </div>
                      </div>
                      <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 }}>
                        <Button onClick={() => {
                          setShowFullTranscription(false);
                          setTranscriptionText("");
                          setRecordingSeconds(0);
                          setHighlights([]);
                          setExtractedTasks([]);
                          setShowTasks(false);
                          setShowTemplates(false);
                          setSubject("");
                          setSelectedFolderId("");
                          setLastRecordingInfo(null);
                          setAudioUrl(null);
                          setIsPlaying(false);
                          if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
                        }}
                          className="gap-2 bg-violet-600 border-0 shadow-lg shadow-violet-500/20">
                          <MicIcon className="h-4 w-4" /> {t("speech_to_text.new_recording")}
                        </Button>
                      </motion.div>
                    </div>
                  </motion.div>

                  {/* Audio Player */}
                  {audioUrl && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
                      className="rounded-2xl border border-border/60 bg-muted/30 p-4 mb-5">
                      <div className="flex items-center gap-3">
                        <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                          onClick={() => {
                            if (isPlaying && audioRef.current) {
                              audioRef.current.pause();
                              setIsPlaying(false);
                            } else {
                              const audio = new Audio(audioUrl);
                              audioRef.current = audio;
                              audio.onended = () => setIsPlaying(false);
                              audio.play();
                              setIsPlaying(true);
                            }
                          }}
                          className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-600 shadow-lg shadow-violet-500/25 flex-shrink-0">
                          {isPlaying ? <PauseIcon className="h-4 w-4 text-white" /> : <PlayIcon className="h-4 w-4 text-white ml-0.5" />}
                        </motion.button>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <FileAudioIcon className="h-4 w-4 text-violet-500 flex-shrink-0" />
                            <span className="text-sm font-medium truncate">{t("speech_to_text.recorded_audio")}</span>
                            {lastRecordingInfo?.duration && (
                              <span className="text-[11px] text-muted-foreground flex items-center gap-1"><ClockIcon className="h-3 w-3" /> {lastRecordingInfo.duration}</span>
                            )}
                          </div>
                        </div>
                        <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8" onClick={() => {
                          const a = document.createElement("a");
                          a.href = audioUrl;
                          a.download = `recording-${new Date().toISOString().slice(0, 10)}.webm`;
                          a.click();
                          toast.success(t("speech_to_text.audio_downloaded"));
                        }}>
                          <DownloadIcon className="h-3 w-3" /> {t("speech_to_text.download")}
                        </Button>
                      </div>
                    </motion.div>
                  )}

                  {/* Transcription Viewer */}
                  {transcriptionText && (
                    <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.4 }}>
                      <TranscriptionViewer text={transcriptionText} onTextChange={setTranscriptionText} isRecording={false} audioFile={uploadFile || undefined} />
                    </motion.div>
                  )}
                </motion.div>
              ) : (
              <>

              {/* ── Two-column layout: Context left | Recording right ── */}
              <div className={`grid gap-5 ${isRecording ? "grid-cols-1" : "lg:grid-cols-[1fr_1.2fr]"}`}>

                {/* LEFT: Context card */}
                <AnimatePresence>
                  {!isRecording && (
                    <motion.div initial={{ opacity: 0, x: -15 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -15 }}>
                      <Card className="h-full border-border/60 shadow-sm">
                        <CardContent className="p-5 space-y-4">
                          {/* Header */}
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/10">
                              <BrainCircuitIcon className="h-4 w-4 text-violet-500" />
                            </div>
                            <div>
                              <h3 className="text-sm font-semibold">{t("speech_to_text.ai_context")}</h3>
                              <p className="text-[10px] text-muted-foreground">{t("speech_to_text.fields_required")}</p>
                            </div>
                          </div>

                          {/* Folder */}
                          <div>
                            <label className="text-xs font-medium mb-1.5 flex items-center gap-1">
                              📁 {t("speech_to_text.folder_label")} <span className="text-red-500">*</span>
                              {(!selectedFolderId || selectedFolderId === "none") && (
                                <span className="ml-auto text-[10px] text-red-500 font-normal animate-pulse">{t("speech_to_text.required")}</span>
                              )}
                            </label>
                            <div className="flex gap-2">
                              <Select value={selectedFolderId} onValueChange={setSelectedFolderId}>
                                <SelectTrigger className={`flex-1 ${(!selectedFolderId || selectedFolderId === "none") ? "border-red-500/40" : "border-emerald-500/30"}`}>
                                  <SelectValue placeholder={t("speech_to_text.choose_folder")} />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="none">{t("speech_to_text.no_folder")}</SelectItem>
                                  {folders.map(f => (
                                    <SelectItem key={f.id} value={f.id}>
                                      <div className="flex items-center gap-2"><span>{f.icon}</span><span>{f.name}</span><span className="text-[10px] text-muted-foreground">({f.count})</span></div>
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              {selectedFolderId && selectedFolderId !== "none" && (
                                <>
                                  <Button variant="outline" size="icon" className="h-9 w-9 shrink-0" title={t("speech_to_text.edit_folder")} onClick={() => openEditFolder(selectedFolderId)}>
                                    <PencilIcon className="h-3.5 w-3.5 text-blue-500" />
                                  </Button>
                                  <Button variant="outline" size="icon" className="h-9 w-9 shrink-0" title={t("speech_to_text.delete_folder")} onClick={() => setDeletingFolderId(selectedFolderId)}>
                                    <Trash2Icon className="h-3.5 w-3.5 text-red-500" />
                                  </Button>
                                </>
                              )}
                              <Button variant="outline" size="sm" onClick={() => setShowNewFolder(true)} className="text-xs whitespace-nowrap gap-1">{t("speech_to_text.new_folder_btn")}</Button>
                            </div>
                            {selectedFolderId && selectedFolderId !== "none" && (
                              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                                className="mt-2 rounded-xl bg-violet-500/5 border border-violet-500/20 p-3">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="text-lg">{folders.find(f => f.id === selectedFolderId)?.icon}</span>
                                  <span className="text-xs font-semibold">{folders.find(f => f.id === selectedFolderId)?.name}</span>
                                  <span className="ml-auto text-[9px] bg-emerald-500/10 text-emerald-600 px-2 py-0.5 rounded-full">{t("speech_to_text.selected_check")}</span>
                                </div>
                                <p className="text-[10px] text-muted-foreground leading-relaxed line-clamp-2">
                                  {folders.find(f => f.id === selectedFolderId)?.description}
                                </p>
                              </motion.div>
                            )}

                            {/* Matière bubble — only when a "formation" folder is chosen.
                                Free-text, autocompleted from already-used matières. */}
                            <AnimatePresence>
                              {isFormationFolder(folders.find(f => f.id === selectedFolderId)) && (
                                <MatiereBubble
                                  key="matiere-bubble"
                                  value={matiere}
                                  onChange={setMatiere}
                                  existingMatieres={existingMatieres}
                                  counts={matiereCounts}
                                  currentSubject={subject}
                                />
                              )}
                            </AnimatePresence>
                          </div>

                          {/* Subject */}
                          <div>
                            <label className="text-xs font-medium mb-1.5 flex items-center gap-1">
                              ✏️ {t("speech_to_text.subject_label")} <span className="text-red-500">*</span>
                              {!subject.trim() && (
                                <span className="ml-auto text-[10px] text-red-500 font-normal animate-pulse">{t("speech_to_text.required")}</span>
                              )}
                            </label>
                            <Input value={subject} onChange={e => setSubject(e.target.value)}
                              placeholder={t("speech_to_text.subject_placeholder")}
                              className={`text-sm ${!subject.trim() ? "border-red-500/40" : "border-emerald-500/30"}`} />
                            <p className="text-[10px] text-muted-foreground mt-1">{t("speech_to_text.subject_help")}</p>
                          </div>

                          {/* Speaker mode */}
                          <div>
                            <label className="text-xs font-medium mb-1.5 flex items-center gap-1">
                              👥 {t("speech_to_text.participants_label")}
                            </label>
                            <div className="flex items-center gap-1.5 rounded-xl border border-border/60 bg-muted/20 p-1">
                              {([
                                { id: "auto" as const, label: t("speech_to_text.auto_detection"), icon: "🤖" },
                                { id: "2" as const, label: "2", icon: "👤" },
                                { id: "3" as const, label: "3", icon: "👥" },
                                { id: "4+" as const, label: "4+", icon: "🏢" },
                              ]).map(opt => (
                                <button key={opt.id} onClick={() => {
                                  setSpeakerMode(opt.id);
                                  if (opt.id !== "auto") {
                                    const count = opt.id === "4+" ? 4 : Number(opt.id);
                                    setSpeakerNames(Array.from({ length: count }, (_, i) => speakerNames[i] || ""));
                                  }
                                }}
                                  className={`flex-1 flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium transition-all ${speakerMode === opt.id
                                    ? "bg-background shadow-sm text-foreground border border-border/60"
                                    : "text-muted-foreground hover:text-foreground"}`}>
                                  <span>{opt.icon}</span> {opt.label}
                                </button>
                              ))}
                            </div>

                            {/* Participant names */}
                            <AnimatePresence>
                              {speakerMode !== "auto" && (
                                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                                  className="mt-2 space-y-1.5">
                                  {speakerNames.map((name, i) => {
                                    const colors = ["bg-violet-500", "bg-blue-500", "bg-emerald-500", "bg-rose-500", "bg-amber-500", "bg-cyan-500", "bg-indigo-500", "bg-teal-500"];
                                    return (
                                      <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                                        className="flex items-center gap-2">
                                        <div className={`h-6 w-6 rounded-full ${colors[i % colors.length]} flex items-center justify-center text-[8px] font-bold text-white flex-shrink-0`}>
                                          {name ? name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase() : `P${i + 1}`}
                                        </div>
                                        <Input value={name} onChange={e => setSpeakerNames(prev => prev.map((n, idx) => idx === i ? e.target.value : n))}
                                          placeholder={t("speech_to_text.participant_optional", { index: i + 1 })}
                                          className="h-7 text-xs flex-1" />
                                        {speakerNames.length > 2 && (
                                          <button onClick={() => setSpeakerNames(prev => prev.filter((_, idx) => idx !== i))}
                                            className="h-6 w-6 rounded-full flex items-center justify-center text-muted-foreground/40 hover:text-red-500 hover:bg-red-500/10 transition-all flex-shrink-0">
                                            <XIcon className="h-3 w-3" />
                                          </button>
                                        )}
                                      </motion.div>
                                    );
                                  })}
                                  {speakerMode === "4+" && (
                                    <motion.button initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                                      onClick={() => setSpeakerNames(prev => [...prev, ""])}
                                      className="flex items-center gap-2 w-full rounded-lg border-2 border-dashed border-border/50 py-1.5 px-3 text-[11px] font-medium text-muted-foreground hover:border-primary/30 hover:text-primary transition-all">
                                      <PlusIcon className="h-3.5 w-3.5" /> {t("speech_to_text.add_participant")}
                                    </motion.button>
                                  )}
                                  <p className="text-[9px] text-muted-foreground">{t("speech_to_text.participant_count", { count: speakerNames.length })}</p>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>

                          {/* Completion indicator */}
                          <div className={`rounded-xl border p-3 flex items-center gap-3 transition-all ${canRecord ? "border-emerald-500/30 bg-emerald-500/5" : "border-border/50 bg-muted/20"}`}>
                            <div className={`h-8 w-8 rounded-full flex items-center justify-center flex-shrink-0 ${canRecord ? "bg-emerald-500" : "bg-muted"}`}>
                              <CheckIcon className={`h-4 w-4 ${canRecord ? "text-white" : "text-muted-foreground"}`} />
                            </div>
                            <div>
                              <p className={`text-xs font-semibold ${canRecord ? "text-emerald-600" : "text-muted-foreground"}`}>
                                {canRecord ? t("speech_to_text.ready_to_record") : t("speech_to_text.complete_required")}
                              </p>
                              <p className="text-[10px] text-muted-foreground">
                                {canRecord ? t("speech_to_text.click_mic_start") : t("speech_to_text.missing_fields", { fields: missingFields.join(", ") })}
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* RIGHT: Recording zone */}
                <motion.div layout>
                  <Card className={`overflow-hidden border-0 shadow-xl transition-all duration-500 ${isRecording ? "bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900" : "bg-gradient-to-br from-slate-950 to-purple-950"}`}>
                    <CardContent className="p-8">
                      <div className="flex flex-col items-center gap-6">

                        {/* Language selector */}
                        <AnimatePresence>
                          {!isRecording && (
                            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                              className="w-full">
                              <div className="flex items-center gap-2 rounded-2xl bg-white/[0.06] border border-white/10 p-1.5">
                                {(() => {
                                  const countryToFlag = (cc: string) => cc.toUpperCase().replace(/./g, c => String.fromCodePoint(0x1F1E6 + c.charCodeAt(0) - 65));
                                  const prefLangDef = allLanguages.find(l => l.code === preferencesLang);
                                  const baseLangs = [
                                    { id: "auto", flag: "🌐", label: t("speech_to_text.auto_detection"), sub: t("speech_to_text.ai_multilingual") },
                                    ...(prefLangDef ? [{ id: prefLangDef.code, flag: countryToFlag(prefLangDef.country), label: prefLangDef.label, sub: null as string | null }] : []),
                                    { id: "fr", flag: "🇫🇷", label: t("speech_to_text.french"), sub: null as string | null },
                                    { id: "en", flag: "🇬🇧", label: t("speech_to_text.english"), sub: null as string | null },
                                  ];
                                  // Deduplicate: preferred language may already be fr or en
                                  const seen = new Set<string>();
                                  return baseLangs.filter(l => { if (seen.has(l.id)) return false; seen.add(l.id); return true; });
                                })().map(lang => (
                                  <motion.button key={lang.id} onClick={() => setLanguage(lang.id)}
                                    whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                                    className={`relative flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-medium transition-all flex-1 justify-center ${language === lang.id
                                      ? "bg-violet-600 text-white shadow-lg shadow-violet-500/30"
                                      : "text-white/40 hover:text-white/70 hover:bg-white/5"}`}>
                                    <span className="text-lg leading-none">{lang.flag}</span>
                                    <span className="hidden sm:inline uppercase">{lang.label}</span>
                                  </motion.button>
                                ))}
                              </div>
                              {/* Active description */}
                              {language === "auto" && (
                                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                                  className="text-[10px] text-white/30 text-center mt-2 flex items-center justify-center gap-1.5">
                                  <motion.span animate={{ scale: [1, 1.3, 1] }} transition={{ duration: 2, repeat: Infinity }}
                                    className="h-1.5 w-1.5 rounded-full bg-emerald-400 inline-block" />
                                  {t("speech_to_text.ai_auto_detect")}
                                </motion.p>
                              )}
                              {language !== "auto" && (
                                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                                  className="text-[10px] text-white/30 text-center mt-2">
                                  {t("speech_to_text.transcription_in", { language: allLanguages.find(l => l.code === language)?.label ?? language })}
                                </motion.p>
                              )}
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {/* Visualizer */}
                        <div className="w-full">
                          <AudioVisualizer isActive={isRecording && !isPaused} />
                        </div>


                        {/* Status + Live Speaker Detection */}
                        <AnimatePresence mode="wait">
                          {isRecording ? (
                            <motion.div key="rec" className="flex flex-col items-center gap-3 w-full">
                              {/* Live speaker pills */}
                              {detectedSpeakers.length > 0 && (
                                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                                  className="flex items-center gap-2 flex-wrap justify-center">
                                  {detectedSpeakers.map((spk, i) => {
                                    const isActive = i === activeSpeakerIdx;
                                    const mins = Math.floor(spk.duration / 60);
                                    const secs = spk.duration % 60;
                                    return (
                                      <motion.div key={spk.id} initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                                        className={`relative flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition-all ${isActive ? "bg-white/15 border-white/30 text-white" : "bg-white/5 border-white/10 text-white/50"}`}>
                                        {isActive && (
                                          <motion.span animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0, 0.5] }} transition={{ duration: 1.2, repeat: Infinity }}
                                            className={`absolute inset-0 rounded-full ${spk.color}/30`} />
                                        )}
                                        <div className={`relative h-5 w-5 rounded-full ${spk.color} flex items-center justify-center text-[7px] font-bold text-white`}>
                                          {spk.name.split(" ").map(w => w[0]).join("").slice(0, 2)}
                                        </div>
                                        <span>{spk.name}</span>
                                        <span className="text-white/30 text-[9px]">{mins}:{String(secs).padStart(2, "0")}</span>
                                      </motion.div>
                                    );
                                  })}
                                </motion.div>
                              )}
                              {/* Status bar */}
                              <div className={`flex items-center gap-2.5 rounded-full border px-4 py-2 ${isPaused ? "bg-amber-500/10 border-amber-500/20" : "bg-white/5 border-white/10"}`}>
                                {isPaused ? (
                                  <motion.span animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1.2, repeat: Infinity }}
                                    className="h-2 w-2 rounded-full bg-amber-400" />
                                ) : (
                                  <motion.span animate={{ scale: [1, 1.4, 1], opacity: [1, 0.4, 1] }} transition={{ duration: 1, repeat: Infinity }}
                                    className="h-2 w-2 rounded-full bg-red-400 shadow-lg shadow-red-400/50" />
                                )}
                                <span className="text-sm font-medium text-white/80">{isPaused ? t("speech_to_text.paused") : t("speech_to_text.transcription_active")}</span>
                                <span className="text-[10px] text-white/40 border-l border-white/10 pl-2.5 flex items-center gap-1">
                                  {language === "auto" ? "🌐 Auto" : language === "fr" ? "🇫🇷 FR" : language === "en" ? "🇬🇧 EN" : "🇩🇪 DE"}
                                </span>
                                <span className="text-[10px] text-white/40 border-l border-white/10 pl-2.5 flex items-center gap-1">
                                  👥 {t("speech_to_text.speakers_badge", { count: detectedSpeakers.length })}
                                </span>
                              </div>
                            </motion.div>
                          ) : canRecord ? (
                            <motion.p key="ready" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                              className="text-xs text-emerald-400 font-medium">
                              {t("speech_to_text.ready_press_mic")}
                            </motion.p>
                          ) : (
                            <motion.div key="locked" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                              className="flex flex-col items-center gap-3 w-full">
                              <AnimatePresence mode="wait">
                                {showMicError ? (
                                  /* ── Full error after mic click ── */
                                  <motion.div key="error" initial={{ opacity: 0, y: 10, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.95 }}
                                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                                    className="w-full max-w-xs">
                                    <motion.div animate={{ x: [0, -6, 6, -4, 4, 0] }} transition={{ duration: 0.4 }}
                                      className="rounded-2xl border border-red-500/30 bg-red-500/10 backdrop-blur-sm p-4 text-center">
                                      <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.1 }}
                                        className="flex h-10 w-10 items-center justify-center rounded-full bg-red-500/20 mx-auto mb-2">
                                        <XIcon className="h-5 w-5 text-red-400" />
                                      </motion.div>
                                      <p className="text-sm font-semibold text-red-300 mb-2">{t("speech_to_text.cannot_start")}</p>
                                      <div className="flex flex-col gap-1.5">
                                        {missingFields.map((field, fi) => (
                                          <motion.div key={field} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + fi * 0.1 }}
                                            className="flex items-center gap-2 rounded-lg bg-red-500/10 border border-red-500/20 px-3 py-1.5 mx-auto w-fit">
                                            <motion.span animate={{ scale: [1, 1.3, 1] }} transition={{ duration: 0.6, delay: 0.3 + fi * 0.1 }}
                                              className="h-2 w-2 rounded-full bg-red-400 flex-shrink-0" />
                                            <span className="text-xs text-red-300 font-medium">{t("speech_to_text.field_missing", { field })}</span>
                                          </motion.div>
                                        ))}
                                      </div>
                                      <motion.div initial={{ width: "100%" }} animate={{ width: "0%" }} transition={{ duration: 4, ease: "linear" }}
                                        className="h-0.5 bg-red-400/50 rounded-full mt-3 mx-auto" />
                                    </motion.div>
                                  </motion.div>
                                ) : (
                                  /* ── Dynamic status showing what's filled / missing ── */
                                  <motion.div key="status" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                    className="flex flex-col items-center gap-2">
                                    <div className="flex items-center gap-2">
                                      {/* Dossier status */}
                                      <div className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium border ${selectedFolderId && selectedFolderId !== "none"
                                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                                        : "border-red-500/30 bg-red-500/10 text-red-400"}`}>
                                        {selectedFolderId && selectedFolderId !== "none"
                                          ? <><CheckIcon className="h-3 w-3" /> {t("speech_to_text.folder_label")}</>
                                          : <><motion.span animate={{ scale: [1, 1.3, 1] }} transition={{ duration: 1, repeat: Infinity }} className="h-1.5 w-1.5 rounded-full bg-red-400 inline-block" /> {t("speech_to_text.folder_label")}</>
                                        }
                                      </div>
                                      {/* Sujet status */}
                                      <div className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium border ${subject.trim()
                                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                                        : "border-red-500/30 bg-red-500/10 text-red-400"}`}>
                                        {subject.trim()
                                          ? <><CheckIcon className="h-3 w-3" /> {t("speech_to_text.subject_label")}</>
                                          : <><motion.span animate={{ scale: [1, 1.3, 1] }} transition={{ duration: 1, repeat: Infinity, delay: 0.3 }} className="h-1.5 w-1.5 rounded-full bg-red-400 inline-block" /> {t("speech_to_text.subject_label")}</>
                                        }
                                      </div>
                                    </div>
                                    <p className="text-[10px] text-white/25">{t("speech_to_text.click_mic_details")}</p>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </motion.div>
                          )}
                        </AnimatePresence>
                        {/* Mic + controls */}
                        <div className="flex items-center gap-6">
                          {/* Left: Highlight */}
                          {isRecording && (
                            <motion.div initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }}>
                              <motion.button whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}
                                onClick={addHighlight}
                                className="flex h-14 w-14 flex-col items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 gap-1 hover:bg-amber-500/20 transition-all">
                                <HighlighterIcon className="h-5 w-5 text-amber-400" />
                                <span className="text-[8px] text-amber-400 font-medium">{t("speech_to_text.mark")}</span>
                              </motion.button>
                            </motion.div>
                          )}

                          {/* Center: Mic */}
                          <MicButton isRecording={isRecording} isPaused={isPaused} disabled={!isRecording && !canRecord}
                            onClick={isRecording ? stopRecording : (!canRecord ? () => { setShowMicError(true); setTimeout(() => setShowMicError(false), 4000); } : startRecording)} />

                          {/* Right: Pause + Timer */}
                          {isRecording && (
                            <motion.div initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }}
                              className="flex flex-col items-center gap-2">
                              {/* Pause / Resume button */}
                              <motion.button whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}
                                onClick={() => {
                                  setIsPaused(!isPaused);
                                  if (!isPaused) {
                                    voiceStop();
                                    if (intervalRef.current) clearInterval(intervalRef.current);
                                    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
                                      mediaRecorderRef.current.pause();
                                    }
                                    if (timerRef.current) clearInterval(timerRef.current);
                                    toast.info(t("speech_to_text.recording_paused_toast"));
                                  } else {
                                    voiceStart();
                                    intervalRef.current = setInterval(() => {
                                      if (phraseIndex.current < simulatedPhrases.length) {
                                        const phrase = simulatedPhrases[phraseIndex.current];
                                        setTranscriptionText(prev => {
                                          const newText = prev + phrase;
                                          transcriptionTextRef.current = newText;
                                          return newText;
                                        });
                                        phraseIndex.current++;
                                      } else { if (intervalRef.current) clearInterval(intervalRef.current); }
                                    }, 900);
                                    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "paused") {
                                      mediaRecorderRef.current.resume();
                                    }
                                    timerRef.current = setInterval(() => setRecordingSeconds(s => s + 1), 1000);
                                    toast.success(t("speech_to_text.recording_resumed_toast"));
                                  }
                                }}
                                className={`relative flex h-14 w-14 flex-col items-center justify-center rounded-2xl border gap-1 transition-all ${isPaused
                                  ? "border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20"
                                  : "border-white/20 bg-white/5 hover:bg-white/10"}`}>
                                {isPaused ? (
                                  <>
                                    <PlayIcon className="h-5 w-5 text-emerald-400" />
                                    <span className="text-[8px] text-emerald-400 font-medium">{t("speech_to_text.resume")}</span>
                                  </>
                                ) : (
                                  <>
                                    <PauseIcon className="h-5 w-5 text-white/70" />
                                    <span className="text-[8px] text-white/50 font-medium">{t("speech_to_text.pause")}</span>
                                  </>
                                )}
                                {isPaused && (
                                  <motion.span animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1.5, repeat: Infinity }}
                                    className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-amber-400 border-2 border-slate-950" />
                                )}
                              </motion.button>
                              {/* Timer */}
                              <div className="text-center">
                                <Timer isRunning={isRecording && !isPaused} />
                                {isPaused && (
                                  <motion.p animate={{ opacity: [1, 0.4, 1] }} transition={{ duration: 1.2, repeat: Infinity }}
                                    className="text-[9px] text-amber-400 font-medium mt-0.5">
                                    {t("speech_to_text.paused")}
                                  </motion.p>
                                )}
                                {!isPaused && highlights.length > 0 && (
                                  <p className="text-[10px] text-amber-400 mt-0.5 flex items-center gap-1 justify-center">
                                    <StarIcon className="h-3 w-3" /> {highlights.length}
                                  </p>
                                )}
                              </div>
                            </motion.div>
                          )}
                        </div>

                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              </div>

              {/* New Folder Modal */}
              <AnimatePresence>
                {showNewFolder && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={closeFolderModal}>
                    <motion.div initial={{ scale: 0.95, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 10 }}
                      onClick={e => e.stopPropagation()} className="w-full max-w-md rounded-2xl border bg-background shadow-2xl overflow-hidden">
                      <div className="bg-violet-500/10 border-b px-6 py-4 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/20"><span className="text-base">📁</span></div>
                          <h2 className="font-semibold">{editingFolderId ? t("speech_to_text.edit_folder") : t("speech_to_text.new_folder")}</h2>
                        </div>
                        <Button variant="ghost" size="icon" onClick={closeFolderModal}><XIcon className="h-4 w-4" /></Button>
                      </div>
                      <div className="p-6 space-y-4">
                        <div>
                          <label className="text-xs font-medium text-muted-foreground">{t("speech_to_text.folder_name")} <span className="text-red-500">*</span></label>
                          <div className="mt-1.5 flex gap-2">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border/60 bg-muted/40 text-lg" aria-hidden>
                              {newFolderEmoji}
                            </div>
                            <Input value={newFolderName} onChange={e => setNewFolderName(e.target.value)} placeholder={t("speech_to_text.folder_name_placeholder")} className="flex-1" />
                          </div>
                        </div>
                        <div>
                          <label className="text-xs font-medium text-muted-foreground mb-1.5 block">{t("speech_to_text.folder_icon")}</label>
                          <div className="grid grid-cols-8 gap-1.5 rounded-xl border border-border/60 bg-muted/20 p-2">
                            {FOLDER_EMOJIS.map(emoji => (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => setNewFolderEmoji(emoji)}
                                className={`flex h-8 w-8 items-center justify-center rounded-md text-base transition-all ${newFolderEmoji === emoji ? "bg-violet-500/20 ring-2 ring-violet-500" : "hover:bg-background"}`}
                                aria-label={emoji}
                                aria-pressed={newFolderEmoji === emoji}
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div>
                          <label className="text-xs font-medium text-muted-foreground">{t("speech_to_text.ai_description")}</label>
                          <Textarea value={newFolderDesc} onChange={e => setNewFolderDesc(e.target.value)}
                            placeholder={t("speech_to_text.ai_description_placeholder")}
                            className="mt-1.5 resize-none" rows={3} />
                          <p className="text-[10px] text-muted-foreground mt-1">{t("speech_to_text.ai_description_help")}</p>
                        </div>

                        {/* Storage selector */}
                        <div>
                          <label className="text-xs font-medium text-muted-foreground mb-2 block">{t("speech_to_text.where_store")}</label>

                          {/* Toggle: Local vs MCP */}
                          <div className="flex items-center gap-1 rounded-xl border border-border/60 bg-muted/20 p-1 mb-3">
                            <button type="button" onClick={() => setNewFolderStorage("local")}
                              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-medium transition-all ${newFolderStorage === "local" ? "bg-background shadow-sm text-foreground border border-border/60" : "text-muted-foreground hover:text-foreground"}`}>
                              <LaptopIcon className="h-4 w-4" /> {t("speech_to_text.on_my_device")}
                            </button>
                            <button type="button" onClick={() => setNewFolderStorage("mcp")}
                              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-medium transition-all ${newFolderStorage === "mcp" ? "bg-background shadow-sm text-foreground border border-border/60" : "text-muted-foreground hover:text-foreground"}`}>
                              <CloudIcon className="h-4 w-4" /> Connecteur
                            </button>
                          </div>

                          <AnimatePresence mode="wait">
                            {/* LOCAL — Browse path */}
                            {newFolderStorage === "local" && (
                              <motion.div key="local" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }}
                                className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4 space-y-3">
                                <div className="flex items-center gap-2">
                                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/15">
                                    <HardDriveIcon className="h-4 w-4 text-blue-500" />
                                  </div>
                                  <div>
                                    <p className="text-xs font-semibold">{t("speech_to_text.local_storage")}</p>
                                    <p className="text-[10px] text-muted-foreground">{t("speech_to_text.files_stay_device")}</p>
                                  </div>
                                </div>

                                {/* Path input with browse button */}
                                <div>
                                  <label className="text-[10px] font-medium text-muted-foreground mb-1 block">{t("speech_to_text.folder_location")}</label>
                                  <div className="flex gap-2">
                                    <div className="flex-1 relative">
                                      <HardDriveIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/40" />
                                      <Input value={localPath} onChange={e => setLocalPath(e.target.value)}
                                        placeholder={typeof navigator !== "undefined" && /Mobi|Android/i.test(navigator.userAgent) ? "/storage/Dalenda/Enregistrements/" : "C:\\Users\\Dalenda\\Enregistrements\\"}
                                        className="pl-8 text-xs font-mono h-8 bg-background" />
                                    </div>
                                    <Button type="button" variant="outline" size="sm" className="text-[10px] h-8 gap-1 whitespace-nowrap"
                                      onClick={() => {
                                        setLocalPath(typeof navigator !== "undefined" && /Mobi|Android/i.test(navigator.userAgent) ? "/storage/emulated/0/Dalenda/" : "C:\\Users\\Documents\\Dalenda\\");
                                        toast.success(t("speech_to_text.folder_selected_toast"));
                                      }}>
                                      <HardDriveIcon className="h-3 w-3" /> {t("speech_to_text.browse")}
                                    </Button>
                                  </div>
                                </div>

                                {/* Device type */}
                                <div className="flex gap-2">
                                  {[
                                    { icon: LaptopIcon, label: t("speech_to_text.pc_mac"), path: "C:\\Users\\Documents\\Dalenda\\" },
                                    { icon: SmartphoneIcon, label: t("speech_to_text.mobile_label"), path: "/storage/emulated/0/Dalenda/" },
                                  ].map(device => (
                                    <button key={device.label} type="button"
                                      onClick={() => setLocalPath(device.path)}
                                      className={`flex-1 flex items-center gap-2 rounded-lg border p-2 text-[10px] font-medium transition-all ${localPath.includes("storage") === (device.label === "Mobile") ? "border-blue-500/40 bg-blue-500/10 text-blue-600" : "border-border/50 text-muted-foreground hover:border-border"}`}>
                                      <device.icon className="h-3.5 w-3.5" /> {device.label}
                                    </button>
                                  ))}
                                </div>

                                <div className="flex items-center gap-1.5 text-[9px] text-muted-foreground">
                                  <ShieldIcon className="h-3 w-3 text-blue-400" />
                                  <span>{t("speech_to_text.private_offline")}</span>
                                </div>
                              </motion.div>
                            )}

                            {/* MCP — Server selection */}
                            {newFolderStorage === "mcp" && (
                              <motion.div key="mcp" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }}
                                className="rounded-xl border border-violet-500/20 bg-violet-500/5 p-4 space-y-3">
                                <div className="flex items-center gap-2">
                                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/15">
                                    <CloudIcon className="h-4 w-4 text-violet-500" />
                                  </div>
                                  <div>
                                    <p className="text-xs font-semibold">{t("speech_to_text.mcp_server")}</p>
                                    <p className="text-[10px] text-muted-foreground">{t("speech_to_text.choose_cloud_storage")}</p>
                                  </div>
                                </div>

                                {/* MCP providers list */}
                                <div className="space-y-1.5">
                                  {/* MCP Folder Path */}
                                  <AnimatePresence>
                                    {selectedMcp && (
                                      <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}>
                                        <label className="text-[10px] font-medium text-muted-foreground mb-1 block">
                                          {t("speech_to_text.folder_location")}
                                        </label>
                                        <div className="flex gap-2">
                                          <div className="flex-1 relative">
                                            <CloudIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/40" />
                                            <Input
                                              value={mcpPath}
                                              onChange={e => setMcpPath(e.target.value)}
                                              placeholder={
                                                selectedMcp === "google_drive"  ? "My Drive / Dalenda / Enregistrements /" :
                                                selectedMcp === "onedrive"      ? "Documents / Dalenda / Enregistrements /" :
                                                selectedMcp === "dropbox"       ? "Dropbox / Dalenda / Enregistrements /" :
                                                selectedMcp === "notion"        ? "Notion / Workspace / Dalenda /" :
                                                selectedMcp === "box"           ? "Box / Dalenda / Enregistrements /" :
                                                selectedMcp === "confluence"    ? "Confluence / Dalenda / Enregistrements /" :
                                                                                "provider / folder / subfolder /"
                                              }
                                              className="pl-8 text-xs font-mono h-8 bg-background"
                                            />
                                          </div>
                                          <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="text-[10px] h-8 gap-1 whitespace-nowrap"
                                            onClick={() => {
                                              const defaults: Record<string, string> = {
                                                google_drive: "My Drive / Dalenda / Enregistrements /",
                                                onedrive:     "Documents / Dalenda / Enregistrements /",
                                                dropbox:      "Dropbox / Dalenda / Enregistrements /",
                                                notion:       "Notion / Workspace / Dalenda /",
                                                box:          "Box / Dalenda / Enregistrements /",
                                                confluence:   "Confluence / Dalenda / Enregistrements /",
                                              };
                                              setMcpPath(defaults[selectedMcp] ?? "provider / Dalenda / Enregistrements /");
                                              toast.success(t("speech_to_text.folder_selected_toast"));
                                            }}
                                          >
                                            <CloudIcon className="h-3 w-3" /> {t("speech_to_text.browse")}
                                          </Button>
                                        </div>
                                        {mcpPath && (
                                          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                                            className="mt-1.5 flex items-center gap-1.5 rounded-md border border-violet-200 dark:border-violet-900 bg-violet-50 dark:bg-violet-950/40 px-2.5 py-1.5 text-[11px] font-mono text-violet-700 dark:text-violet-300 overflow-hidden">
                                            <CloudIcon className="h-3 w-3 flex-shrink-0 text-violet-400" />
                                            <span className="text-violet-400 dark:text-violet-500 flex-shrink-0">
                                              {cloudProviders.find(p => p.id === selectedMcp)?.name ?? selectedMcp}
                                            </span>
                                            <span className="text-violet-300 dark:text-violet-600 flex-shrink-0">/</span>
                                            <span className="truncate">{mcpPath}</span>
                                          </motion.div>
                                        )}
                                      </motion.div>
                                    )}
                                  </AnimatePresence>
                                  {cloudProviders.length === 0 && (
                                    <div className="flex items-center gap-2 rounded-xl border border-dashed border-border/50 p-4 text-center">
                                      <WifiOffIcon className="h-4 w-4 text-muted-foreground" />
                                      <p className="text-xs text-muted-foreground">{t("speech_to_text.no_cloud_providers")}</p>
                                    </div>
                                  )}
                                  {cloudProviders.map(mcp => (
                                    <motion.button key={mcp.id} type="button" whileTap={{ scale: 0.98 }}
                                      onClick={() => { if (mcp.connected) setSelectedMcp(mcp.id); else toast.error(t("speech_to_text.mcp_not_connected", { name: mcp.name })); }}
                                      className={`flex items-center gap-3 w-full rounded-xl border p-3 text-left transition-all ${selectedMcp === mcp.id
                                        ? "border-violet-500/50 bg-violet-500/10 shadow-sm"
                                        : mcp.connected
                                          ? "border-border/50 hover:border-violet-500/30 hover:bg-violet-500/5"
                                          : "border-border/30 opacity-50"}`}>
                                      <span className="text-lg">{mcp.icon}</span>
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                          <p className="text-xs font-semibold">{mcp.name}</p>
                                          <span className={`text-[9px] ${mcp.connected ? "text-emerald-500" : "text-muted-foreground"} flex items-center gap-0.5`}>
                                            {mcp.connected && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 inline-block" />}
                                            {mcp.connected ? t("speech_to_text.connected") : t("speech_to_text.not_connected")}
                                          </span>
                                        </div>
                                        <p className="text-[9px] text-muted-foreground">{mcp.desc}</p>
                                      </div>
                                      {selectedMcp === mcp.id && (
                                        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}
                                          className="flex h-5 w-5 items-center justify-center rounded-full bg-violet-500 flex-shrink-0">
                                          <CheckIcon className="h-3 w-3 text-white" />
                                        </motion.div>
                                      )}
                                    </motion.button>
                                  ))}
                                </div>

                                <div className="flex items-center gap-1.5 text-[9px] text-muted-foreground">
                                  <RefreshCwIcon className="h-3 w-3 text-violet-400" />
                                  <span>{t("speech_to_text.synced_shared")}</span>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>
                      <div className="flex justify-end gap-3 border-t px-6 py-4">
                        <Button variant="outline" onClick={closeFolderModal}>{t("speech_to_text.cancel")}</Button>
                        <Button onClick={() => {
                          if (!newFolderName.trim()) { toast.error(t("speech_to_text.name_required")); return; }
                          if (editingFolderId) {
                            const trimmedName = newFolderName.trim();
                            setFolders(prev => prev.map(f => f.id === editingFolderId ? {
                              ...f,
                              name: trimmedName,
                              description: newFolderDesc.trim(),
                              icon: newFolderEmoji,
                              storage: newFolderStorage,
                              mcpPath: newFolderStorage === "mcp" ? mcpPath.trim() || undefined : undefined,
                            } : f));
                            toast.success(t("speech_to_text.folder_updated_toast", { name: trimmedName }));
                            closeFolderModal();
                            return;
                          }
                          const colors = ["bg-blue-500", "bg-violet-500", "bg-amber-500", "bg-emerald-500", "bg-pink-500", "bg-cyan-500", "bg-orange-500", "bg-indigo-500"];
                          const newFolder: Folder = {
                            id: `f-${Date.now()}`, name: newFolderName.trim(), description: newFolderDesc.trim(),
                            color: colors[folders.length % colors.length], icon: newFolderEmoji, count: 0,
                            storage: newFolderStorage,
                            mcpPath: newFolderStorage === "mcp" ? mcpPath.trim() || undefined : undefined,
                          };
                          setFolders(prev => [...prev, newFolder]);
                          setSelectedFolderId(newFolder.id);
                          toast.success(t("speech_to_text.folder_created_toast", { name: newFolder.name }));
                          closeFolderModal();
                        }} className="gap-1.5 bg-violet-600 border-0">
                          <CheckIcon className="h-4 w-4" /> {editingFolderId ? t("speech_to_text.save_folder") : t("speech_to_text.create_folder")}
                        </Button>
                      </div>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Highlights bar */}
              <AnimatePresence>
                {highlights.length > 0 && !isRecording && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
                    <Card className="border-amber-500/20 bg-amber-500/5">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 mb-3">
                          <StarIcon className="h-4 w-4 text-amber-500" />
                          <h4 className="text-sm font-semibold text-amber-700 dark:text-amber-400">{t("speech_to_text.moments_marked", { count: highlights.length })}</h4>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {highlights.map((hl, i) => (
                            <Badge key={i} variant="outline" className="gap-1.5 border-amber-500/30 text-amber-700 dark:text-amber-400 text-[10px]">
                              <ClockIcon className="h-2.5 w-2.5" />
                              {Math.floor(hl.time / 60)}:{String(hl.time % 60).padStart(2, "0")} — {hl.text.slice(0, 25)}{hl.text.length > 25 ? "…" : ""}
                            </Badge>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Transcription Viewer */}
              {(transcriptionText || interim) && (
                <TranscriptionViewer text={transcriptionText + (interim ? (transcriptionText ? " " : "") + interim : "")} onTextChange={setTranscriptionText} isRecording={isRecording} audioFile={uploadFile || undefined} />
              )}

              {/* Summary Templates */}
              <AnimatePresence>
                {showTemplates && transcriptionText && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
                    <Card className="border-violet-500/20 bg-violet-500/5">
                      <CardContent className="p-5">
                        <h4 className="text-sm font-semibold flex items-center gap-2 mb-3"><SparklesIcon className="h-4 w-4 text-violet-500" /> {t("speech_to_text.choose_summary_template")}</h4>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                          {summaryTemplatesDef.map(tpl => (
                            <button key={tpl.id} onClick={() => { toast.success(t("speech_to_text.summary_generated_toast", { label: t(`speech_to_text.${tpl.labelKey}`) })); setShowTemplates(false); }}
                              className="flex items-start gap-3 rounded-xl border border-border/50 bg-background p-3 text-left hover:border-violet-500/30 hover:bg-violet-500/5 transition-all group">
                              <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${tpl.bg} flex-shrink-0 group-hover:scale-110 transition-transform`}>
                                <tpl.icon className={`h-4 w-4 ${tpl.color}`} />
                              </div>
                              <div>
                                <p className="text-xs font-semibold">{t(`speech_to_text.${tpl.labelKey}`)}</p>
                                <p className="text-[10px] text-muted-foreground mt-0.5">{t(`speech_to_text.${tpl.descKey}`)}</p>
                              </div>
                            </button>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Extracted Tasks */}
              <AnimatePresence>
                {showTasks && extractedTasks.length > 0 && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
                    <Card className="border-emerald-500/20 bg-emerald-500/5">
                      <CardContent className="p-5">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="text-sm font-semibold flex items-center gap-2">
                            <ListChecksIcon className="h-4 w-4 text-emerald-500" />
                            {t("speech_to_text.tasks_extracted", { count: extractedTasks.length })}
                          </h4>
                          <Button size="sm" className="gap-1.5 text-xs h-7 bg-emerald-600 hover:bg-emerald-700" onClick={sendTasksToKanban}>
                            <SquareKanbanIcon className="h-3 w-3" /> {t("speech_to_text.send_to_kanban")}
                          </Button>
                        </div>
                        <div className="space-y-2">
                          {extractedTasks.map((task, i) => {
                            const assignedMember = teamMembers.find(m => m.name === task.assignee);
                            return (
                              <motion.div key={task.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}
                                className={`rounded-lg border bg-background overflow-hidden ${task.done ? "opacity-50" : ""}`}>
                                {/* Row 1: checkbox + text + delete */}
                                <div className="flex items-start gap-3 p-3 pb-1">
                                  <button onClick={() => setExtractedTasks(prev => prev.map(t => t.id === task.id ? { ...t, done: !t.done } : t))}
                                    className={`flex h-5 w-5 items-center justify-center rounded-md border-2 flex-shrink-0 mt-0.5 transition-colors ${task.done ? "bg-emerald-500 border-emerald-500" : "border-muted-foreground/30"}`}>
                                    {task.done && <CheckIcon className="h-3 w-3 text-white" />}
                                  </button>
                                  <input type="text" value={task.text}
                                    onChange={e => setExtractedTasks(prev => prev.map(t => t.id === task.id ? { ...t, text: e.target.value } : t))}
                                    className={`flex-1 text-xs leading-relaxed bg-transparent outline-none ${task.done ? "line-through text-muted-foreground" : ""}`} />
                                  <button onClick={() => setExtractedTasks(prev => prev.filter(t => t.id !== task.id))}
                                    className="text-muted-foreground/20 hover:text-red-500 transition-colors flex-shrink-0">
                                    <XIcon className="h-3 w-3" />
                                  </button>
                                </div>
                                {/* Row 2: assignee + date buttons */}
                                <div className="flex items-center gap-2 px-3 pb-2.5 pt-1 ml-8">
                                  <button onClick={() => setOpenAssignDropdown(task.id)}
                                    className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] transition-all hover:border-primary/30 hover:bg-primary/5 ${task.assignee ? "border-primary/20 bg-primary/5" : "border-dashed border-muted-foreground/20"}`}>
                                    {assignedMember ? (
                                      <><div className={`h-4 w-4 rounded-full ${assignedMember.color} flex items-center justify-center text-[7px] font-bold text-white`}>{assignedMember.initials}</div><span>{assignedMember.name.split(" ")[0]}</span></>
                                    ) : (
                                      <><UserIcon className="h-3 w-3 text-muted-foreground/40" /><span className="text-muted-foreground/40">{t("speech_to_text.assign")}</span></>
                                    )}
                                  </button>
                                  <div className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] ${task.dueDate ? "border-blue-500/20 bg-blue-500/5 text-blue-600" : "border-dashed border-muted-foreground/20"}`}>
                                    <CalendarIcon className="h-3 w-3" />
                                    <input type="date" value={task.dueDate || ""}
                                      onChange={e => setExtractedTasks(prev => prev.map(t => t.id === task.id ? { ...t, dueDate: e.target.value || undefined } : t))}
                                      className="bg-transparent outline-none text-[10px] w-[90px] cursor-pointer" />
                                  </div>
                                </div>
                              </motion.div>
                            );
                          })}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )}
              </AnimatePresence>
              </>
              )}
            </div>
          )}

          {/* ══ TAB: UPLOAD ════════════════════════════════════════════ */}
          {activeTab === "upload" && (
            <div className="space-y-5">
              {/* Hidden file input */}
              <input ref={fileInputRef} type="file" accept=".mp3,.wav,.m4a,.ogg,.webm,.flac,.aac,.mp4" className="hidden" onChange={handleFileInputChange} />

              {/* Context for AI */}
              <Card className="border-border/50 border-violet-500/10 bg-violet-500/[0.02]">
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-center gap-2 mb-1">
                    <BrainCircuitIcon className="h-4 w-4 text-violet-500" />
                    <h3 className="text-sm font-semibold">{t("speech_to_text.ai_context")}</h3>
                    <span className="text-[10px] text-muted-foreground ml-auto">{t("speech_to_text.ai_context_help")}</span>
                  </div>

                  {/* Dossier en premier */}
                  <div>
                    <label className="text-xs font-medium mb-1 flex items-center gap-1">
                      {t("speech_to_text.folder_label")} <span className="text-red-500">*</span>
                      {(!selectedFolderId || selectedFolderId === "none") && (
                        <span className="ml-auto text-[10px] text-red-500 font-normal">{t("speech_to_text.required")}</span>
                      )}
                    </label>
                    <div className="flex gap-2">
                      <Select value={selectedFolderId} onValueChange={setSelectedFolderId}>
                        <SelectTrigger className="flex-1"><SelectValue placeholder={t("speech_to_text.choose_folder")} /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">{t("speech_to_text.no_folder")}</SelectItem>
                          {folders.map(f => (
                            <SelectItem key={f.id} value={f.id}>
                              <div className="flex items-center gap-2">
                                <span>{f.icon}</span>
                                <span>{f.name}</span>
                                <span className="text-[10px] text-muted-foreground">({f.count})</span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {selectedFolderId && selectedFolderId !== "none" && (
                        <>
                          <Button variant="outline" size="icon" className="h-9 w-9 shrink-0" title={t("speech_to_text.edit_folder")} onClick={() => openEditFolder(selectedFolderId)}>
                            <PencilIcon className="h-3.5 w-3.5 text-blue-500" />
                          </Button>
                          <Button variant="outline" size="icon" className="h-9 w-9 shrink-0" title={t("speech_to_text.delete_folder")} onClick={() => setDeletingFolderId(selectedFolderId)}>
                            <Trash2Icon className="h-3.5 w-3.5 text-red-500" />
                          </Button>
                        </>
                      )}
                      <Button variant="outline" size="sm" onClick={() => setShowNewFolder(true)} className="text-xs whitespace-nowrap">{t("speech_to_text.new_folder_btn")}</Button>
                    </div>
                    {selectedFolderId && selectedFolderId !== "none" && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                        className="mt-2 rounded-lg bg-muted/30 border border-border/50 p-3">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-base">{folders.find(f => f.id === selectedFolderId)?.icon}</span>
                          <span className="text-xs font-semibold">{folders.find(f => f.id === selectedFolderId)?.name}</span>
                        </div>
                        <p className="text-[10px] text-muted-foreground leading-relaxed">{folders.find(f => f.id === selectedFolderId)?.description}</p>
                      </motion.div>
                    )}
                  </div>

                  {/* Sujet en second */}
                  <div>
                    <label className="text-xs font-medium mb-1 flex items-center gap-1">
                      {t("speech_to_text.transcription_subject")} <span className="text-red-500">*</span>
                      {!subject.trim() && (
                        <span className="ml-auto text-[10px] text-red-500 font-normal">{t("speech_to_text.required")}</span>
                      )}
                    </label>
                    <Input value={subject} onChange={e => setSubject(e.target.value)}
                      placeholder={t("speech_to_text.subject_upload_placeholder")}
                      className={`text-sm ${!subject.trim() ? "border-red-500/40 focus-visible:ring-red-500/30" : ""}`} />
                    <p className="text-[10px] text-muted-foreground mt-1">{t("speech_to_text.subject_upload_help")}</p>
                  </div>
                </CardContent>
              </Card>

              {/* Drop zone */}
              <div
                onDragOver={e => { e.preventDefault(); if (canRecord) setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={e => { if (canRecord) handleDrop(e); else { e.preventDefault(); toast.error(t("speech_to_text.fill_fields", { fields: missingFields.join(", ") })); } }}
                className={`relative overflow-hidden rounded-2xl border-2 border-dashed transition-all duration-300 ${!canRecord ? "opacity-50 pointer-events-none border-border/30" : isDragging ? "border-violet-500 scale-[1.01] shadow-xl shadow-violet-500/20" : "border-violet-500/30 hover:border-violet-500/60 hover:shadow-lg hover:shadow-violet-500/10 cursor-pointer"}`}
                onClick={() => canRecord && handleFileUpload()}>
                {/* Gradient background */}
                <div className="absolute inset-0 bg-gradient-to-br from-violet-500/5 via-transparent to-pink-500/5 pointer-events-none" />
                {isDragging && <div className="absolute inset-0 bg-violet-500/10 animate-pulse pointer-events-none" />}

                <div className="relative p-12 flex flex-col items-center text-center gap-4">
                  {/* Icon */}
                  <motion.div animate={isDragging ? { scale: 1.2, y: -8 } : { y: [0, -6, 0] }} transition={{ duration: isDragging ? 0.3 : 3, repeat: isDragging ? 0 : Infinity }}>
                    <div className={`relative flex h-20 w-20 items-center justify-center rounded-3xl transition-all ${isDragging ? "bg-violet-500 shadow-2xl shadow-violet-500/50" : "bg-violet-500/12 border border-violet-500/20"}`}>
                      <UploadCloudIcon className={`h-10 w-10 transition-colors ${isDragging ? "text-white" : "text-violet-500"}`} />
                      {!isDragging && (
                        <motion.div className="absolute -right-1 -top-1 h-4 w-4 rounded-full bg-violet-600"
                          animate={{ scale: [1, 1.3, 1] }} transition={{ duration: 2, repeat: Infinity }} />
                      )}
                    </div>
                  </motion.div>

                  <div>
                    <h3 className="text-lg font-bold mb-1">
                      {isDragging ? t("speech_to_text.drop_file_here") : t("speech_to_text.drag_audio_file")}
                    </h3>
                    <p className="text-sm text-muted-foreground">{t("speech_to_text.or_click_browse")}</p>
                  </div>

                  <div className="flex flex-wrap justify-center gap-1.5">
                    {["MP3", "WAV", "M4A", "OGG", "FLAC", "AAC", "MP4"].map(f => (
                      <span key={f} className="rounded-lg border border-border/60 bg-muted/40 px-2 py-0.5 text-[10px] font-mono font-medium text-muted-foreground">{f}</span>
                    ))}
                    <span className="rounded-lg border border-border/60 bg-muted/40 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">{t("speech_to_text.max_file_size")}</span>
                  </div>

                  {!canRecord ? (
                    <div className="flex items-center gap-1.5">
                      {missingFields.map(f => (
                        <span key={f} className="inline-flex items-center gap-1 rounded-full border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-[10px] font-medium text-red-500">
                          <span className="h-1.5 w-1.5 rounded-full bg-red-500 inline-block" /> {t("speech_to_text.field_required", { field: f })}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.97 }}
                      className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/30 hover:shadow-violet-500/50 transition-shadow"
                      onClick={e => { e.stopPropagation(); handleFileUpload(); }}>
                      <FileAudioIcon className="h-4 w-4" /> {t("speech_to_text.choose_file")}
                    </motion.button>
                  )}
                </div>
              </div>

              {uploadFile && (
                <motion.div initial={{ opacity: 0, y: 15, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 200 }}>
                  <Card className={`overflow-hidden border-0 shadow-xl ${isTranscribing ? "bg-gradient-to-br from-slate-950 via-purple-950 to-slate-950" : "bg-emerald-500/5 border border-emerald-500/20"}`}>
                    <CardContent className="p-0">
                      {isTranscribing ? (
                        /* ── Upload + Transcription animation ── */
                        <div className="p-8 flex flex-col items-center gap-6 text-center relative">
                          {/* Background effects */}
                          <div className="pointer-events-none absolute inset-0 opacity-10" style={{ backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)", backgroundSize: "32px 32px" }} />
                          <div className="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full bg-violet-500/20 blur-3xl" />
                          <div className="pointer-events-none absolute -left-20 -bottom-20 h-48 w-48 rounded-full bg-pink-500/15 blur-3xl" />

                          {/* Circular progress */}
                          <div className="relative">
                            <svg viewBox="0 0 120 120" className="h-28 w-28">
                              <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="6" />
                              <motion.circle cx="60" cy="60" r="52" fill="none" stroke="url(#progressGrad)" strokeWidth="6" strokeLinecap="round"
                                strokeDasharray={`${uploadProgress * 3.27} 327`}
                                className="-rotate-90 origin-center"
                                initial={{ strokeDasharray: "0 327" }}
                                animate={{ strokeDasharray: `${uploadProgress * 3.27} 327` }} />
                              <defs>
                                <linearGradient id="progressGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                  <stop offset="0%" stopColor="#8b5cf6" />
                                  <stop offset="100%" stopColor="#ec4899" />
                                </linearGradient>
                              </defs>
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                              <span className="text-2xl font-bold text-white">{uploadProgress}%</span>
                              <span className="text-[9px] text-white/40 font-medium">
                                {uploadProgress < 40 ? t("speech_to_text.upload_step") : uploadProgress < 70 ? t("speech_to_text.ai_analysis") : t("speech_to_text.transcription_label")}
                              </span>
                            </div>
                          </div>

                          {/* Step indicators */}
                          <div className="flex items-center gap-3 w-full max-w-sm">
                            {[
                              { label: t("speech_to_text.upload_step"), threshold: 0 },
                              { label: t("speech_to_text.speaker_detection"), threshold: 35 },
                              { label: t("speech_to_text.ai_transcription"), threshold: 70 },
                            ].map((step, si) => (
                              <div key={si} className="flex-1 flex flex-col items-center gap-1.5">
                                <motion.div animate={uploadProgress > step.threshold ? { scale: [1, 1.2, 1] } : {}}
                                  transition={{ duration: 0.3 }}
                                  className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${uploadProgress > step.threshold + 30
                                    ? "bg-emerald-500 text-white"
                                    : uploadProgress > step.threshold
                                      ? "bg-violet-600 text-white shadow-lg shadow-violet-500/30"
                                      : "bg-white/10 text-white/30"}`}>
                                  {uploadProgress > step.threshold + 30 ? <CheckIcon className="h-4 w-4" /> : si + 1}
                                </motion.div>
                                <span className={`text-[9px] font-medium ${uploadProgress > step.threshold ? "text-white/80" : "text-white/25"}`}>{step.label}</span>
                              </div>
                            ))}
                          </div>

                          {/* File info */}
                          <div className="flex items-center gap-3 rounded-xl bg-white/5 border border-white/10 px-4 py-3 w-full max-w-sm">
                            <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                              className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/20 flex-shrink-0">
                              <FileAudioIcon className="h-5 w-5 text-violet-400" />
                            </motion.div>
                            <div className="flex-1 min-w-0 text-left">
                              <p className="text-sm font-medium text-white truncate">{uploadFile}</p>
                              <div className="flex items-center gap-2 mt-0.5">
                                {uploadFileInfo && (
                                  <>
                                    <span className="text-[9px] text-white/40 bg-white/10 px-1.5 py-0.5 rounded">{uploadFileInfo.type}</span>
                                    <span className="text-[9px] text-white/40">{uploadFileInfo.size}</span>
                                  </>
                                )}
                              </div>
                            </div>
                            <motion.span animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1.5, repeat: Infinity }}
                              className="text-xs font-mono text-violet-400">{uploadProgress}%</motion.span>
                          </div>

                          {/* Progress bar */}
                          <div className="w-full max-w-sm">
                            <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                              <motion.div initial={{ width: 0 }} animate={{ width: `${uploadProgress}%` }}
                                className="h-full rounded-full bg-violet-600" />
                            </div>
                          </div>
                        </div>
                      ) : (
                        /* ── Upload complete ── */
                        <div className="p-6">
                          <div className="flex items-center gap-4">
                            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.1 }}
                              className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500 shadow-lg shadow-emerald-500/30 flex-shrink-0">
                              <CheckIcon className="h-7 w-7 text-white" />
                            </motion.div>
                            <div className="flex-1">
                              <motion.p initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}
                                className="text-base font-bold text-emerald-700 dark:text-emerald-400">{t("speech_to_text.transcription_complete_excl")}</motion.p>
                              <div className="flex items-center gap-2 mt-1">
                                <p className="text-sm text-muted-foreground">{uploadFile}</p>
                                {uploadFileInfo && (
                                  <>
                                    <Badge variant="outline" className="text-[9px] h-4">{uploadFileInfo.type}</Badge>
                                    <Badge variant="outline" className="text-[9px] h-4">{uploadFileInfo.size}</Badge>
                                  </>
                                )}
                              </div>
                            </div>
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}
                              className="flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-3 py-1">
                              <CheckIcon className="h-3 w-3 text-emerald-500" />
                              <span className="text-[10px] text-emerald-600 font-medium">100%</span>
                            </motion.div>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              )}

              {transcriptionText && !isTranscribing && (
                <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}>
                  <Card className="border-border/50">
                    <CardContent className="p-5">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-semibold flex items-center gap-2"><FileTextIcon className="h-4 w-4 text-violet-500" /> {t("speech_to_text.transcription_label")}</h3>
                        <Button variant={isEditing ? "default" : "outline"} size="sm" className="gap-1.5 text-xs h-7" onClick={() => setIsEditing(!isEditing)}>
                          {isEditing ? <><EyeIcon className="h-3 w-3" /> {t("speech_to_text.reading")}</> : <><PencilIcon className="h-3 w-3" /> {t("speech_to_text.edit")}</>}
                        </Button>
                      </div>
                      {isEditing ? (
                        <Textarea value={transcriptionText} onChange={e => setTranscriptionText(e.target.value)} className="min-h-[120px] text-sm leading-relaxed bg-muted/30 resize-y" />
                      ) : (
                        <div className="rounded-lg bg-muted/20 p-4 min-h-[120px] text-sm leading-relaxed text-foreground/80 whitespace-pre-wrap">{transcriptionText}</div>
                      )}
                      <p className="text-[10px] text-muted-foreground mt-2">{t("speech_to_text.words_count_label", { count: transcriptionText.split(" ").filter(Boolean).length })} · {t("speech_to_text.characters_count_label", { count: transcriptionText.length })}</p>
                      <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t">
                        <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8" onClick={handleCopy}><CopyIcon className="h-3 w-3" /> {t("speech_to_text.copy")}</Button>
                        <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8" onClick={handleDownloadTxt}><DownloadIcon className="h-3 w-3" /> TXT</Button>
                        <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8" onClick={handleExportPDF}><DownloadIcon className="h-3 w-3" /> PDF</Button>
                        <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8" onClick={handleExportSRT}><DownloadIcon className="h-3 w-3" /> SRT</Button>
                        <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8" onClick={() => setShowTemplates(!showTemplates)}><SparklesIcon className="h-3 w-3 text-violet-500" /> {t("speech_to_text.summarize_ai")}</Button>
                        <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8" onClick={extractTasks}><ListChecksIcon className="h-3 w-3 text-emerald-500" /> {t("speech_to_text.extract_tasks")}</Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )}

              {/* Templates & Tasks (same as record tab) */}
              <AnimatePresence>
                {showTemplates && transcriptionText && !isTranscribing && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
                    <Card className="border-violet-500/20 bg-violet-500/5">
                      <CardContent className="p-5">
                        <h4 className="text-sm font-semibold flex items-center gap-2 mb-3"><SparklesIcon className="h-4 w-4 text-violet-500" /> {t("speech_to_text.summary_template")}</h4>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                          {summaryTemplatesDef.map(tpl => (
                            <button key={tpl.id} onClick={() => { toast.success(t("speech_to_text.summary_generated_upload_toast", { label: t(`speech_to_text.${tpl.labelKey}`) })); setShowTemplates(false); }}
                              className="flex items-start gap-3 rounded-xl border border-border/50 bg-background p-3 text-left hover:border-violet-500/30 transition-all group">
                              <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${tpl.bg} flex-shrink-0`}><tpl.icon className={`h-4 w-4 ${tpl.color}`} /></div>
                              <div><p className="text-xs font-semibold">{t(`speech_to_text.${tpl.labelKey}`)}</p><p className="text-[10px] text-muted-foreground mt-0.5">{t(`speech_to_text.${tpl.descKey}`)}</p></div>
                            </button>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )}
              </AnimatePresence>
              <AnimatePresence>
                {showTasks && extractedTasks.length > 0 && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
                    <Card className="border-emerald-500/20 bg-emerald-500/5">
                      <CardContent className="p-5">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="text-sm font-semibold flex items-center gap-2"><ListChecksIcon className="h-4 w-4 text-emerald-500" /> {t("speech_to_text.tasks_count", { count: extractedTasks.length })}</h4>
                          <Button size="sm" className="gap-1.5 text-xs h-7 bg-emerald-600 hover:bg-emerald-700" onClick={sendTasksToKanban}><SquareKanbanIcon className="h-3 w-3" /> Kanban</Button>
                        </div>
                        <div className="space-y-2">
                          {extractedTasks.map((task) => {
                            const am = teamMembers.find(m => m.name === task.assignee);
                            return (
                              <div key={task.id} className={`rounded-lg border bg-background overflow-hidden ${task.done ? "opacity-50" : ""}`}>
                                <div className="flex items-start gap-3 p-3 pb-1">
                                  <button onClick={() => setExtractedTasks(prev => prev.map(t => t.id === task.id ? { ...t, done: !t.done } : t))}
                                    className={`flex h-5 w-5 items-center justify-center rounded-md border-2 flex-shrink-0 mt-0.5 ${task.done ? "bg-emerald-500 border-emerald-500" : "border-muted-foreground/30"}`}>
                                    {task.done && <CheckIcon className="h-3 w-3 text-white" />}
                                  </button>
                                  <input type="text" value={task.text}
                                    onChange={e => setExtractedTasks(prev => prev.map(t => t.id === task.id ? { ...t, text: e.target.value } : t))}
                                    className={`flex-1 text-xs bg-transparent outline-none ${task.done ? "line-through text-muted-foreground" : ""}`} />
                                  <button onClick={() => setExtractedTasks(prev => prev.filter(t => t.id !== task.id))}
                                    className="text-muted-foreground/20 hover:text-red-500 transition-colors flex-shrink-0">
                                    <XIcon className="h-3 w-3" />
                                  </button>
                                </div>
                                <div className="flex items-center gap-2 px-3 pb-2.5 pt-1 ml-8">
                                  <button onClick={() => setOpenAssignDropdown(task.id)}
                                    className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] transition-all hover:border-primary/30 hover:bg-primary/5 ${task.assignee ? "border-primary/20 bg-primary/5" : "border-dashed border-muted-foreground/20"}`}>
                                    {am ? (<><div className={`h-4 w-4 rounded-full ${am.color} flex items-center justify-center text-[7px] font-bold text-white`}>{am.initials}</div><span>{am.name.split(" ")[0]}</span></>) : (<><UserIcon className="h-3 w-3 text-muted-foreground/40" /><span className="text-muted-foreground/40">{t("speech_to_text.assign")}</span></>)}
                                  </button>
                                  <div className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] ${task.dueDate ? "border-blue-500/20 bg-blue-500/5 text-blue-600" : "border-dashed border-muted-foreground/20"}`}>
                                    <CalendarIcon className="h-3 w-3" />
                                    <input type="date" value={task.dueDate || ""} onChange={e => setExtractedTasks(prev => prev.map(t => t.id === task.id ? { ...t, dueDate: e.target.value || undefined } : t))} className="bg-transparent outline-none text-[10px] w-[90px] cursor-pointer" />
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* ══ TAB: HISTORY ═══════════════════════════════════════════ */}
          {activeTab === "history" && (
            <div className="space-y-4">
              {/* Local-storage indicator + reset action */}
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/5 px-2.5 py-1 text-emerald-700 dark:text-emerald-300">
                  <span className="relative inline-flex h-1.5 w-1.5">
                    <span className="absolute inset-0 rounded-full bg-emerald-500 animate-ping opacity-50" />
                    <span className="relative h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  </span>
                  Sauvegardé localement
                </span>
                <span className="hidden sm:inline">·&nbsp;Tes enregistrements survivent au refresh dans ce navigateur.</span>
                <button
                  onClick={() => {
                    if (confirm("Réinitialiser tout l'historique local ? Cette action est irréversible.")) {
                      try {
                        window.localStorage.removeItem(STORAGE_KEYS.history);
                        window.localStorage.removeItem(STORAGE_KEYS.folders);
                      } catch { /* ignore */ }
                      setHistory(mockHistory);
                      setFolders(initialFolders);
                      toast.success("Historique local réinitialisé");
                    }
                  }}
                  className="ml-auto text-muted-foreground/70 hover:text-rose-500 underline-offset-2 hover:underline transition-colors"
                  title="Effacer toutes les données locales et restaurer les exemples"
                >
                  Réinitialiser
                </button>
              </div>

              {/* Folder pills */}
              <div className="flex gap-2 overflow-x-auto pb-1">
                <button onClick={() => setFilterFolderId("all")}
                  className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium whitespace-nowrap transition-all ${filterFolderId === "all" ? "bg-primary text-primary-foreground shadow-sm" : "bg-muted/50 text-muted-foreground hover:bg-muted"}`}>
                  {t("speech_to_text.all")} ({history.length})
                </button>
                {folders.map(f => (
                  <button key={f.id} onClick={() => setFilterFolderId(f.id)}
                    className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium whitespace-nowrap transition-all ${filterFolderId === f.id ? "bg-primary text-primary-foreground shadow-sm" : "bg-muted/50 text-muted-foreground hover:bg-muted"}`}>
                    <span>{f.icon}</span> {f.name} ({history.filter(t => t.folderId === f.id).length})
                  </button>
                ))}
                <button onClick={() => setFilterFolderId("none")}
                  className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium whitespace-nowrap transition-all ${filterFolderId === "none" ? "bg-primary text-primary-foreground shadow-sm" : "bg-muted/50 text-muted-foreground hover:bg-muted"}`}>
                  {t("speech_to_text.no_folder_label")} ({history.filter(t => !t.folderId).length})
                </button>
              </div>

              {/* Search */}
              <div className="flex items-center gap-3">
                <div className="relative flex-1 max-w-md">
                  <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input value={searchHistory} onChange={e => setSearchHistory(e.target.value)} placeholder={t("speech_to_text.search_placeholder")} className="pl-9" />
                </div>
                <span className="text-xs text-muted-foreground">{t("speech_to_text.transcriptions_count", { count: filteredHistory.length })}</span>
              </div>

              {/* Folder description */}
              {filterFolderId !== "all" && filterFolderId !== "none" && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}>
                  <Card className="border-border/50 bg-muted/20">
                    <CardContent className="p-3 flex items-center gap-3">
                      <span className="text-lg">{folders.find(f => f.id === filterFolderId)?.icon}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold">{folders.find(f => f.id === filterFolderId)?.name}</p>
                        <p className="text-[10px] text-muted-foreground truncate">{folders.find(f => f.id === filterFolderId)?.description}</p>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )}

              {/* Transcription list */}
              <div className="space-y-3">
                {filteredHistory.map((tr, i) => {
                  const folder = folders.find(f => f.id === tr.folderId);
                  const isFormation = isFormationFolder(folder);
                  return (
                    <motion.div key={tr.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                      <Card
                        className="border-border/50 group transition-all hover:shadow-md"
                      >
                        <CardContent className="p-4">
                          <div className="flex items-start gap-3">
                            <div className={`flex h-9 w-9 items-center justify-center rounded-xl flex-shrink-0 ${tr.source === "mic" ? "bg-violet-500/10" : "bg-amber-500/10"}`}>
                              {tr.source === "mic" ? <MicIcon className="h-4 w-4 text-violet-500" /> : <FileAudioIcon className="h-4 w-4 text-amber-500" />}
                            </div>
                            <div className="flex-1 min-w-0">
                              {/* Subject line */}
                              {tr.subject && (
                                <p className="text-xs font-semibold text-foreground mb-1">{tr.subject}</p>
                              )}
                              {/* Badges */}
                              <div className="flex items-center gap-2 mb-1 flex-wrap">
                                {folder && (
                                  <Badge className={`${folder.color}/10 text-[9px] h-4 gap-1`}>
                                    <span className="text-[8px]">{folder.icon}</span> {folder.name}
                                  </Badge>
                                )}
                                {isFormation && (
                                  <Badge className="h-4 gap-1 text-[9px] border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300">
                                    <GraduationCapIcon className="h-2.5 w-2.5" />
                                    Mode étude
                                  </Badge>
                                )}
                                {isFormation && tr.courseSubjectLabel && (() => {
                                  const sub = tr.courseSubjectId ? findCourseSubject(tr.courseSubjectId) : undefined;
                                  const c = sub ? SUBJECT_COLOR[sub.color] ?? SUBJECT_COLOR.violet : SUBJECT_COLOR.violet;
                                  return (
                                    <Badge className={`h-4 gap-1 text-[9px] border ${c.chip}`}>
                                      <span className="text-[10px] leading-none">{sub?.icon ?? "📘"}</span>
                                      {tr.courseSubjectLabel}
                                    </Badge>
                                  );
                                })()}
                                <Badge variant="outline" className="text-[9px] h-4">{tr.language.toUpperCase()}</Badge>
                                <Badge variant="outline" className="text-[9px] h-4 gap-1"><ClockIcon className="h-2.5 w-2.5" />{tr.duration}</Badge>
                                {tr.highlights && tr.highlights.length > 0 && <Badge className="bg-amber-500/10 text-amber-600 text-[9px] h-4 gap-1"><StarIcon className="h-2.5 w-2.5" />{tr.highlights.length}</Badge>}
                                {tr.fileName && <Badge variant="outline" className="text-[9px] h-4 gap-1"><FileAudioIcon className="h-2.5 w-2.5" />{tr.fileName}</Badge>}
                                <Badge variant="outline" className="text-[9px] h-4 gap-1">
                                  <span className="flex -space-x-1">
                                    <span className="h-2.5 w-2.5 rounded-full bg-violet-500 border border-background" />
                                    <span className="h-2.5 w-2.5 rounded-full bg-blue-500 border border-background" />
                                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 border border-background" />
                                  </span>
                                  {t("speech_to_text.speakers_badge", { count: 3 })}
                                </Badge>
                                {/* Storage location badge */}
                                
                              </div>
                              <p className="text-xs text-foreground/70 leading-relaxed line-clamp-2">{tr.text}</p>
                            {/* Storage path bar */}
                              {tr.storageType === "local" && tr.storagePath && (
                                <div className="mt-2 flex items-center gap-1.5 rounded-md border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/40 px-2.5 py-1.5 text-[11px] font-mono text-blue-700 dark:text-blue-300 max-w-full overflow-hidden">
                                  {tr.storagePath.includes("storage") ? (
                                    <SmartphoneIcon className="h-3 w-3 flex-shrink-0 text-blue-500" />
                                  ) : (
                                    <LaptopIcon className="h-3 w-3 flex-shrink-0 text-blue-500" />
                                  )}
                                  <span className="truncate">{tr.storagePath}</span>
                                </div>
                              )}
                              {tr.storageType === "mcp" && tr.storageMcp && (
                                <div className="mt-2 flex items-center gap-1.5 rounded-md border border-violet-200 dark:border-violet-900 bg-violet-50 dark:bg-violet-950/40 px-2.5 py-1.5 text-[11px] font-mono text-violet-700 dark:text-violet-300 max-w-full overflow-hidden">
                                  <CloudIcon className="h-3 w-3 flex-shrink-0 text-violet-500" />
                                  <span className="text-violet-400 dark:text-violet-500 flex-shrink-0">{tr.storageMcp}</span>
                                  <span className="text-violet-300 dark:text-violet-600 flex-shrink-0">/</span>
                                  <span className="truncate">
                                    {tr.storageMcpPath ?? folders.find(f => f.id === tr.folderId)?.mcpPath ?? "—"}
                                  </span>
                                </div>
                              )}
                              <p className="text-[10px] text-muted-foreground mt-1.5">{tr.date}</p>
                            </div>
                            
                            <div className="flex items-center gap-1 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                              {/* Visualiser — opens a lightweight audio
                                  preview (player + transcript), nothing else. */}
                              <Button
                                size="icon"
                                className="h-7 w-7 bg-violet-600 text-white hover:opacity-90 shadow-sm"
                                onClick={(e) => { e.stopPropagation(); setPreviewTarget(tr); }}
                                title="Écouter l'enregistrement"
                              >
                                <EyeIcon className="h-3.5 w-3.5" />
                              </Button>
                              <div className="flex items-center gap-1">
                              <Button variant="ghost" size="icon" className="h-7 w-7" title={t("speech_to_text.copied")} onClick={(e) => { e.stopPropagation(); navigator.clipboard.writeText(tr.text); toast.success(t("speech_to_text.copied")); }}><CopyIcon className="h-3 w-3" /></Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7" title={t("speech_to_text.edit_tooltip")} onClick={(e) => { e.stopPropagation(); setTranscriptionText(tr.text); setSubject(tr.subject || ""); setSelectedFolderId(tr.folderId || ""); setIsEditing(true); setActiveTab("record"); }}><PencilIcon className="h-3 w-3 text-blue-500" /></Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7" title={t("speech_to_text.summarize_tooltip")} onClick={(e) => { e.stopPropagation(); setTranscriptionText(tr.text); setSubject(tr.subject || ""); setSelectedFolderId(tr.folderId || ""); setActiveTab("record"); }}><SparklesIcon className="h-3 w-3 text-violet-500" /></Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7" title={t("speech_to_text.move_tooltip")} onClick={(e) => { e.stopPropagation(); setMovingTranscription(tr.id); }}><FolderInputIcon className="h-3 w-3 text-amber-500" /></Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500" title={t("speech_to_text.deleted")} onClick={(e) => { e.stopPropagation(); setHistory(prev => prev.filter(h => h.id !== tr.id)); toast.success(t("speech_to_text.deleted")); }}><Trash2Icon className="h-3 w-3" /></Button>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
                {filteredHistory.length === 0 && (
                  <div className="rounded-xl border-2 border-dashed py-16 text-center">
                    <HistoryIcon className="mx-auto h-10 w-10 text-muted-foreground/30" />
                    <p className="mt-2 text-sm text-muted-foreground">{t("speech_to_text.no_transcription_folder")}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ══ TAB: MES ENREGISTREMENTS (student library) ════════════ */}
          {activeTab === "library" && (
            <StudentLibraryTab
              history={history.filter((h) => isFormationFolder(folders.find(f => f.id === h.folderId)))}
              onStudy={(tr) => openStudyForTranscription(tr)}
              onEvaluate={(tr) => openEvaluationPicker(tr)}
              onCombinedStudy={(chapters) => {
                // For now: open the first selected chapter and toast the combined intent.
                // Future: build a "merged study session" view that lets the user
                // jump between chapters via the workspace sidebar.
                if (chapters[0]) {
                  openStudyForTranscription(chapters[0]);
                  toast.success(`Mode révision combinée — ${chapters.length} chapitres`, {
                    description: "Ouverture du premier chapitre. Reviens sur cet onglet pour basculer entre les chapitres.",
                  });
                }
              }}
              onCombinedEvaluate={(chapters) => {
                if (chapters[0]) {
                  openEvaluationPicker(chapters[0]);
                  toast.success(`Évaluation combinée — ${chapters.length} chapitres`, {
                    description: "Ouverture sur le premier chapitre.",
                  });
                }
              }}
              onRenameChapter={(id, subject) => {
                setHistory(prev => prev.map(h => h.id === id ? { ...h, subject } : h));
                toast.success(`Chapitre renommé en « ${subject} »`);
              }}
              onDeleteChapter={(id) => {
                // The library tab handles user-facing toasts (with undo) and
                // soft-deletes to its trash. Here we just mutate history.
                setHistory(prev => prev.filter(h => h.id !== id));
              }}
              onRenameMatiere={(oldName, newName) => {
                setHistory(prev => prev.map(h =>
                  h.courseSubjectLabel === oldName ? { ...h, courseSubjectLabel: newName } : h
                ));
                toast.success(`Matière renommée : « ${oldName} » → « ${newName} »`);
              }}
              onDeleteMatiere={(name) => {
                // Always cascade now — the library tab archives every chapter
                // alongside the matière in its own trash. We only mutate history
                // here; toasts and undo come from the library tab.
                const key = name === "_none" ? undefined : name;
                setHistory(prev =>
                  prev.filter(h => (h.courseSubjectLabel?.trim() || undefined) !== key),
                );
              }}
              onRestoreChapter={(tr) => {
                // Push the snapshot back at the head of the history. If the
                // chapter still exists somehow (race / re-entry), don't dup.
                setHistory(prev => (prev.some(h => h.id === tr.id) ? prev : [tr, ...prev]));
              }}
            />
          )}
        </motion.div>
      </AnimatePresence>

      {/* ══ ASSIGN MODAL ═══════════════════════════════════════════ */}
      <AnimatePresence>
        {openAssignDropdown && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onClick={() => setOpenAssignDropdown(null)}>
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border bg-background shadow-2xl overflow-hidden">
              <div className="px-5 pt-5 pb-3">
                <h3 className="font-semibold text-sm">{t("speech_to_text.assign_task")}</h3>
                <p className="text-xs text-muted-foreground mt-0.5">{t("speech_to_text.choose_team_member")}</p>
              </div>
              <div className="px-3 pb-2 space-y-0.5">
                {extractedTasks.find(t => t.id === openAssignDropdown)?.assignee && (
                  <button onClick={() => {
                    setExtractedTasks(prev => prev.map(t => t.id === openAssignDropdown ? { ...t, assignee: undefined } : t));
                    setOpenAssignDropdown(null);
                  }} className="flex items-center gap-3 w-full rounded-xl px-3 py-2.5 text-xs text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                    <div className="h-8 w-8 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center"><XIcon className="h-4 w-4 text-red-500" /></div>
                    {t("speech_to_text.remove_assignment")}
                  </button>
                )}
                {teamMembers.map(m => {
                  const isSelected = extractedTasks.find(t => t.id === openAssignDropdown)?.assignee === m.name;
                  return (
                    <button key={m.id} onClick={() => {
                      setExtractedTasks(prev => prev.map(t => t.id === openAssignDropdown ? { ...t, assignee: m.name } : t));
                      setOpenAssignDropdown(null);
                      toast.success(t("speech_to_text.task_assigned_toast", { name: m.name }));
                    }} className={`flex items-center gap-3 w-full rounded-xl px-3 py-2.5 text-xs transition-colors ${isSelected ? "bg-primary/10 text-primary" : "hover:bg-muted/50"}`}>
                      <div className={`h-8 w-8 rounded-full ${m.color} flex items-center justify-center text-[10px] font-bold text-white`}>{m.initials}</div>
                      <span className="font-medium">{m.name}</span>
                      {isSelected && <CheckIcon className="h-4 w-4 ml-auto text-primary" />}
                    </button>
                  );
                })}
              </div>
              <div className="border-t px-5 py-3">
                <Button variant="outline" size="sm" className="w-full text-xs" onClick={() => setOpenAssignDropdown(null)}>{t("speech_to_text.close")}</Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ══ MOVE TO FOLDER MODAL ═══════════════════════════════════ */}
      <AnimatePresence>
        {movingTranscription && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onClick={() => setMovingTranscription(null)}>
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border bg-background shadow-2xl overflow-hidden">
              <div className="px-5 pt-5 pb-3">
                <h3 className="font-semibold text-sm flex items-center gap-2">
                  <FolderInputIcon className="h-4 w-4 text-amber-500" /> {t("speech_to_text.move_to_folder")}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {history.find(tr => tr.id === movingTranscription)?.subject || t("speech_to_text.transcription_no_subject")}
                </p>
              </div>
              <div className="px-3 pb-2 space-y-0.5">
                {/* Sans dossier option */}
                <button onClick={() => {
                  setHistory(prev => prev.map(t => t.id === movingTranscription ? { ...t, folderId: undefined } : t));
                  toast.success(t("speech_to_text.removed_from_folder_toast"));
                  setMovingTranscription(null);
                }} className={`flex items-center gap-3 w-full rounded-xl px-3 py-2.5 text-xs transition-colors hover:bg-muted/50 ${!history.find(t => t.id === movingTranscription)?.folderId ? "bg-primary/5 text-primary" : ""}`}>
                  <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-sm">📄</div>
                  <div className="flex-1 text-left">
                    <span className="font-medium">{t("speech_to_text.no_folder")}</span>
                  </div>
                  {!history.find(t => t.id === movingTranscription)?.folderId && <CheckIcon className="h-4 w-4 text-primary" />}
                </button>

                {/* Folder options */}
                {folders.map(f => {
                  const isCurrent = history.find(t => t.id === movingTranscription)?.folderId === f.id;
                  return (
                    <button key={f.id} onClick={() => {
                      const prevFolderId = history.find(t => t.id === movingTranscription)?.folderId;
                      setHistory(prev => prev.map(t => t.id === movingTranscription ? { ...t, folderId: f.id } : t));
                      // Update folder counts
                      if (prevFolderId) setFolders(prev => prev.map(fo => fo.id === prevFolderId ? { ...fo, count: Math.max(0, fo.count - 1) } : fo));
                      setFolders(prev => prev.map(fo => fo.id === f.id ? { ...fo, count: fo.count + (isCurrent ? 0 : 1) } : fo));
                      toast.success(t("speech_to_text.moved_to_toast", { name: f.name }));
                      setMovingTranscription(null);
                    }} className={`flex items-center gap-3 w-full rounded-xl px-3 py-2.5 text-xs transition-colors hover:bg-muted/50 ${isCurrent ? "bg-primary/5 text-primary" : ""}`}>
                      <div className={`h-8 w-8 rounded-full ${f.color}/10 flex items-center justify-center text-sm`}>{f.icon}</div>
                      <div className="flex-1 text-left">
                        <span className="font-medium">{f.name}</span>
                        <p className="text-[9px] text-muted-foreground truncate max-w-[200px]">{f.description.slice(0, 60)}...</p>
                      </div>
                      {isCurrent && <CheckIcon className="h-4 w-4 text-primary" />}
                    </button>
                  );
                })}
              </div>
              <div className="border-t px-5 py-3">
                <Button variant="outline" size="sm" className="w-full text-xs" onClick={() => setMovingTranscription(null)}>{t("speech_to_text.close")}</Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ══ DELETE FOLDER CONFIRMATION ═════════════════════════════ */}
      <AnimatePresence>
        {deletingFolderId && (() => {
          const folder = folders.find(f => f.id === deletingFolderId);
          const transcriptionCount = history.filter(tr => tr.folderId === deletingFolderId).length;
          return (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
              onClick={() => setDeletingFolderId(null)}>
              <motion.div initial={{ scale: 0.95, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 10 }}
                onClick={e => e.stopPropagation()}
                className="w-full max-w-sm rounded-2xl border bg-background shadow-2xl overflow-hidden">
                <div className="px-5 pt-5 pb-3">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-500/15">
                      <Trash2Icon className="h-4 w-4 text-red-500" />
                    </div>
                    <h3 className="font-semibold text-sm">{t("speech_to_text.delete_folder")}</h3>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {t("speech_to_text.delete_folder_confirm", { name: folder?.name ?? "" })}
                  </p>
                  {transcriptionCount > 0 && (
                    <p className="mt-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-2 text-[11px] text-amber-700 dark:text-amber-400">
                      {t("speech_to_text.delete_folder_warn", { count: transcriptionCount })}
                    </p>
                  )}
                </div>
                <div className="flex justify-end gap-2 border-t px-5 py-3">
                  <Button variant="outline" size="sm" onClick={() => setDeletingFolderId(null)}>{t("speech_to_text.cancel")}</Button>
                  <Button size="sm" onClick={confirmDeleteFolder} className="gap-1.5 bg-red-500 hover:bg-red-600 text-white border-0">
                    <Trash2Icon className="h-3.5 w-3.5" /> {t("speech_to_text.delete")}
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* ══ STUDENT MODE PICKER (formation folder click) ════════════════════ */}
      <StudentModePicker
        open={studyPickerOpen}
        onClose={() => { setStudyPickerOpen(false); setStudyTarget(null); }}
        subject={studyTarget?.subject}
        folderName={folders.find(f => f.id === studyTarget?.folderId)?.name}
        duration={studyTarget?.duration}
        onChoose={(mode) => {
          setStudyMode(mode);
          setStudyPickerOpen(false);
        }}
      />

      {/* ══ STUDENT STUDY WORKSPACE (3 layouts: card / studio / split) ═════ */}
      {studyMode && studyTargetForWorkspace && (
        <StudentStudyWorkspace
          open={!!studyMode && !!studyTargetForWorkspace}
          initialMode={studyMode}
          transcription={studyTargetForWorkspace}
          onClose={closeStudy}
          onChangeMode={() => { setStudyMode(null); setStudyPickerOpen(true); }}
        />
      )}

      {/* ══ EVALUATION CENTRE (S'évaluer button) ═══════════════════════════ */}
      <EvaluationPicker
        open={evalPickerOpen}
        target={evalTargetForRunner}
        onClose={() => { setEvalPickerOpen(false); setEvalTarget(null); }}
        onChoose={(mode) => { setEvalMode(mode); setEvalPickerOpen(false); }}
      />
      <EvaluationRunner
        open={!!evalMode && !!evalTargetForRunner}
        mode={evalMode}
        target={evalTargetForRunner}
        onClose={closeEvaluation}
      />

      {/* ══ AUDIO PREVIEW (Visualiser button) ═══════════════════════════════ */}
      <AudioPreviewModal
        target={previewTarget}
        onClose={() => setPreviewTarget(null)}
      />
    </div>
  );
}

// ─── Audio preview — lightweight modal: just play the recording + read text ─

function AudioPreviewModal({
  target,
  onClose,
}: {
  target: Transcription | null;
  onClose: () => void;
}) {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [speed, setSpeed] = useState<1 | 1.25 | 1.5 | 2>(1);
  const tickRef = useRef<NodeJS.Timeout | null>(null);

  // Reset playback when the target changes (or modal closes).
  useEffect(() => {
    setPlaying(false);
    setProgress(0);
    setSpeed(1);
  }, [target]);

  // Tick the mock progress — replace with a real <audio> tag when the
  // backend streams real recordings.
  useEffect(() => {
    if (!playing || !target) return;
    tickRef.current = setInterval(() => {
      setProgress((p) => {
        const next = p + 0.005 * speed;
        if (next >= 1) {
          setPlaying(false);
          return 1;
        }
        return next;
      });
    }, 200);
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
    };
  }, [playing, speed, target]);

  if (!target) return null;

  const totalSec = (() => {
    const parts = target.duration.split(":").map((p) => parseInt(p, 10));
    if (parts.some((n) => Number.isNaN(n))) return 60;
    if (parts.length === 2) return Math.max(1, parts[0] * 60 + parts[1]);
    if (parts.length === 3) return Math.max(1, parts[0] * 3600 + parts[1] * 60 + parts[2]);
    return 60;
  })();
  const fmt = (frac: number) => {
    const sec = Math.max(0, Math.floor(frac * totalSec));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  const seek = (frac: number) => {
    setProgress(Math.max(0, Math.min(1, frac)));
  };

  return (
    <Dialog open={!!target} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-xl p-0 overflow-hidden gap-0 sm:max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="relative bg-gradient-to-br from-violet-500/10 via-fuchsia-500/8 to-pink-500/10 px-5 py-4">
          <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-violet-500/20 blur-2xl" />
          <DialogHeader className="relative space-y-1">
            <div className="flex items-center gap-3">
              <motion.div
                animate={playing ? { scale: [1, 1.1, 1] } : {}}
                transition={{ duration: 1.4, repeat: playing ? Infinity : 0, ease: "easeInOut" }}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 text-white shadow-md flex-shrink-0"
              >
                <MicIcon className="h-5 w-5" />
              </motion.div>
              <div className="flex-1 min-w-0">
                <DialogTitle className="text-base font-bold tracking-tight truncate">
                  {target.subject || "Enregistrement"}
                </DialogTitle>
                <p className="text-[11px] text-muted-foreground mt-0.5 inline-flex items-center gap-1.5 flex-wrap">
                  <span>{target.date}</span>
                  <span className="opacity-50">·</span>
                  <span>{target.duration}</span>
                  <span className="opacity-50">·</span>
                  <span className="uppercase">{target.language}</span>
                  {target.fileName && (
                    <>
                      <span className="opacity-50">·</span>
                      <span className="font-mono text-[10px] text-violet-700 dark:text-violet-300 truncate max-w-[180px]">
                        {target.fileName}
                      </span>
                    </>
                  )}
                </p>
              </div>
            </div>
          </DialogHeader>
        </div>

        {/* Body — player + transcript */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Audio player card */}
          <div className="rounded-2xl border border-violet-500/25 bg-gradient-to-br from-violet-500/[0.05] to-pink-500/[0.04] p-4">
            <div className="flex items-center gap-3">
              <motion.button
                type="button"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => setPlaying((p) => !p)}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-violet-600 text-white shadow-lg shadow-violet-500/30 hover:shadow-violet-500/50 transition-shadow flex-shrink-0"
                aria-label={playing ? "Pause" : "Lecture"}
              >
                {playing ? <PauseIcon className="h-5 w-5" /> : <PlayIcon className="h-5 w-5 ml-0.5" />}
              </motion.button>

              <div className="flex-1 min-w-0">
                <button
                  type="button"
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    seek((e.clientX - rect.left) / rect.width);
                  }}
                  className="relative w-full h-2.5 rounded-full bg-violet-500/15 overflow-hidden cursor-pointer group/track"
                  aria-label="Barre de progression"
                >
                  <div
                    className="absolute left-0 top-0 h-full bg-violet-600"
                    style={{ width: `${progress * 100}%` }}
                  />
                  <span
                    className="absolute top-1/2 -translate-y-1/2 h-3.5 w-3.5 rounded-full bg-white shadow-md ring-2 ring-fuchsia-500 group-hover/track:scale-110 transition-transform"
                    style={{ left: `calc(${progress * 100}% - 7px)` }}
                  />
                </button>
                <div className="mt-1 flex justify-between text-[10px] font-mono text-muted-foreground tabular-nums">
                  <span>{fmt(progress)}</span>
                  <span>{fmt(1)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSpeed((s) => (s === 1 ? 1.25 : s === 1.25 ? 1.5 : s === 1.5 ? 2 : 1))}
                className="flex items-center gap-1 rounded-full border border-border/60 bg-background px-2 py-1 text-[10px] font-bold text-foreground/80 hover:border-violet-500/40 hover:text-violet-600 dark:hover:text-violet-300 transition-colors flex-shrink-0"
                title="Vitesse"
              >
                <GaugeIcon className="h-3 w-3" />
                {speed}×
              </button>
              <Volume2Icon className="h-4 w-4 text-muted-foreground hidden sm:block flex-shrink-0" />
            </div>
          </div>

          {/* Transcription text */}
          {target.text && (
            <div className="rounded-2xl border border-border/60 bg-card p-4">
              <div className="flex items-center gap-2 mb-2">
                <FileTextIcon className="h-3.5 w-3.5 text-violet-500" />
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Transcription
                </p>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(target.text);
                    toast.success("Transcription copiée");
                  }}
                  className="ml-auto inline-flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground transition-colors"
                >
                  <CopyIcon className="h-3 w-3" />
                  Copier
                </button>
              </div>
              <p className="text-sm text-foreground/85 leading-relaxed whitespace-pre-wrap">
                {target.text}
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-border/60 bg-muted/20 px-5 py-3 flex items-center justify-end">
          <Button variant="outline" size="sm" onClick={onClose}>
            Fermer
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
