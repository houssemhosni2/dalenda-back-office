"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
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
  PlayIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { TranscriptionViewer } from "./transcription-viewer";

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
}

// ─── Audio Visualizer ─────────────────────────────────────────────────────────

function AudioVisualizer({ isActive, bars = 40 }: { isActive: boolean; bars?: number }) {
  return (
    <div className="flex items-end justify-center gap-[2px] h-20">
      {Array.from({ length: bars }).map((_, i) => (
        <motion.div key={i}
          animate={isActive ? { height: [4, 10 + Math.random() * 60, 4 + Math.random() * 25, 10 + Math.random() * 50, 4] } : { height: 4 }}
          transition={isActive ? { duration: 0.35 + Math.random() * 0.35, repeat: Infinity, repeatType: "reverse", delay: i * 0.015 } : { duration: 0.3 }}
          className={`w-[3px] rounded-full ${isActive ? "bg-gradient-to-t from-violet-500 to-pink-400" : "bg-muted-foreground/15"}`}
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
          <motion.div animate={{ scale: [1, 1.8], opacity: [0.3, 0] }} transition={{ duration: 1.5, repeat: Infinity }} className="absolute inset-0 rounded-full bg-violet-500" />
          <motion.div animate={{ scale: [1, 2.2], opacity: [0.2, 0] }} transition={{ duration: 1.5, repeat: Infinity, delay: 0.3 }} className="absolute inset-0 rounded-full bg-pink-500" />
        </>
      )}
      <motion.button onClick={onClick}
        whileHover={!disabled ? { scale: 1.05 } : {}}
        whileTap={disabled ? { scale: 0.92 } : { scale: 0.95 }}
        className={`relative z-10 flex h-24 w-24 items-center justify-center rounded-full shadow-2xl transition-all ${
          isRecording
            ? isPaused
              ? "bg-gradient-to-br from-amber-500 to-orange-600 shadow-amber-500/30"
              : "bg-gradient-to-br from-red-500 to-red-600 shadow-red-500/30"
            : disabled
              ? "bg-muted/80 shadow-none"
              : "bg-gradient-to-br from-violet-500 to-purple-600 shadow-violet-500/30"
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

// ─── Summary Templates ────────────────────────────────────────────────────────

const summaryTemplates = [
  { id: "meeting", label: "Résumé réunion", icon: UsersIcon, color: "text-blue-500", bg: "bg-blue-500/10", desc: "Points abordés, décisions prises, actions à suivre" },
  { id: "project", label: "Compte-rendu projet", icon: SquareKanbanIcon, color: "text-violet-500", bg: "bg-violet-500/10", desc: "Avancement, blocages, prochaines étapes" },
  { id: "commercial", label: "Résumé commercial", icon: BadgeCheckIcon, color: "text-emerald-500", bg: "bg-emerald-500/10", desc: "Besoins client, objections, prochaines étapes" },
  { id: "course", label: "Notes de cours", icon: BookOpenIcon, color: "text-amber-500", bg: "bg-amber-500/10", desc: "Concepts clés, définitions, points à retenir" },
  { id: "brainstorm", label: "Brainstorming", icon: BrainCircuitIcon, color: "text-pink-500", bg: "bg-pink-500/10", desc: "Idées proposées, votes, décisions" },
  { id: "interview", label: "Entretien", icon: UserIcon, color: "text-cyan-500", bg: "bg-cyan-500/10", desc: "Profil candidat, compétences, évaluation" },
];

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

// ─── Folders ──────────────────────────────────────────────────────────────────

const initialFolders: Folder[] = [
  { id: "f1", name: "Entretiens", description: "Entretiens d'embauche et évaluations de candidats. L'IA doit extraire : profil du candidat, compétences, points forts/faibles, décision.", color: "bg-blue-500", icon: "👤", count: 2, storage: "local" },
  { id: "f2", name: "Réunions", description: "Réunions d'équipe et de projet. L'IA doit extraire : sujets abordés, décisions prises, actions à suivre, responsables.", color: "bg-violet-500", icon: "👥", count: 3, storage: "mcp" },
  { id: "f3", name: "Cours & Formations", description: "Notes de cours et sessions de formation. L'IA doit extraire : concepts clés, définitions, exemples, points à retenir.", color: "bg-amber-500", icon: "📚", count: 1, storage: "local" },
  { id: "f4", name: "Commercial", description: "Appels clients et négociations. L'IA doit extraire : besoins du client, objections, propositions, prochaines étapes, montant.", color: "bg-emerald-500", icon: "💼", count: 1, storage: "mcp" },
];

const mockHistory: Transcription[] = [
  { id: "t1", text: "Planifier une réunion avec l'équipe marketing pour discuter de la stratégie Q2. Inviter Sofia, Karim et Nadia.", language: "fr", duration: "0:24", date: "Aujourd'hui, 14h32", source: "mic", highlights: [{ time: 8, text: "stratégie Q2" }], folderId: "f2", subject: "Réunion stratégie marketing Q2", storageType: "mcp", storageMcp: "Google Drive" },
  { id: "t2", text: "Meeting notes: discussed Q4 revenue targets, action items include updating the sales pipeline.", language: "en", duration: "1:12", date: "Aujourd'hui, 11h15", source: "mic", folderId: "f2", subject: "Q4 Revenue Planning", storageType: "mcp", storageMcp: "OneDrive" },
  { id: "t3", text: "Résumé de la réunion du 5 avril. Budget marketing, recrutement, campagne email. Décision : augmenter le budget de 20%.", language: "fr", duration: "3:45", date: "Hier, 16h00", source: "file", fileName: "reunion-050426.mp3", folderId: "f2", subject: "Réunion budget et recrutement", storageType: "local", storagePath: "C:\\Users\\Documents\\Jaido\\" },
  { id: "t4", text: "Entretien avec Marc Dupont pour le poste de développeur front-end React. 3 ans d'expérience, portfolio solide.", language: "fr", duration: "12:30", date: "Hier, 14h00", source: "mic", folderId: "f1", subject: "Entretien Marc Dupont — Dev Front-end", storageType: "local", storagePath: "C:\\Users\\Documents\\Jaido\\" },
  { id: "t5", text: "Entretien avec Claire Lefèvre pour le poste de UX Designer. Expertise Figma, expérience startup.", language: "fr", duration: "15:00", date: "Hier, 10h00", source: "mic", folderId: "f1", subject: "Entretien Claire Lefèvre — UX Designer", storageType: "local", storagePath: "/storage/emulated/0/Jaido/" },
  { id: "t6", text: "Cours sur les architectures microservices. Docker, Kubernetes, API Gateway, service mesh.", language: "fr", duration: "45:00", date: "Il y a 2 jours", source: "file", fileName: "cours-microservices.mp3", folderId: "f3", subject: "Formation Microservices — Module 3", storageType: "mcp", storageMcp: "AWS S3" },
  { id: "t7", text: "Appel avec DataFlow. Besoin d'un plan Enterprise. Budget 50K annuel. Décision attendue vendredi.", language: "fr", duration: "8:20", date: "Il y a 2 jours", source: "mic", folderId: "f4", subject: "Appel prospect DataFlow — Enterprise", storageType: "mcp", storageMcp: "Jaido Cloud" },
];

// ═══════════════════════════════════════════════════════════════════════════════
//  MAIN PAGE
// ═══════════════════════════════════════════════════════════════════════════════

export function SpeechToTextPage() {
  const [activeTab, setActiveTab] = useState<"record" | "upload" | "history">("record");
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [language, setLanguage] = useState("auto");
  const [transcriptionText, setTranscriptionText] = useState("");
  const [showFullTranscription, setShowFullTranscription] = useState(false);
  const [lastRecordingInfo, setLastRecordingInfo] = useState<{ duration: string; date: string; folder: string; subject: string } | null>(null);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [history, setHistory] = useState<Transcription[]>(mockHistory);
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
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderDesc, setNewFolderDesc] = useState("");
  const [newFolderStorage, setNewFolderStorage] = useState<FolderStorage>("local");
  const [localPath, setLocalPath] = useState("");
  const [selectedMcp, setSelectedMcp] = useState("google-drive");
  const [showMicError, setShowMicError] = useState(false);
  // Speakers
  const [speakerMode, setSpeakerMode] = useState<"auto" | "2" | "3" | "4+">("auto");
  const [speakerNames, setSpeakerNames] = useState<string[]>(["", "", ""]);
  const [detectedSpeakers, setDetectedSpeakers] = useState<{ id: string; name: string; color: string; duration: number }[]>([]);
  const [activeSpeakerIdx, setActiveSpeakerIdx] = useState(0);
  const [isEditing, setIsEditing] = useState(false);
  const [openAssignDropdown, setOpenAssignDropdown] = useState<string | null>(null);
  const [movingTranscription, setMovingTranscription] = useState<string | null>(null);
  const [filterFolderId, setFilterFolderId] = useState<string>("all");
  const phraseIndex = useRef(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // ─── Recording ──────────────────────────────────────────────────────────────

  const startRecording = useCallback(() => {
    setIsRecording(true);
    setTranscriptionText("");
    setHighlights([]);
    setExtractedTasks([]);
    setShowTasks(false);
    setShowTemplates(false);
    setDetectedSpeakers([]);
    setActiveSpeakerIdx(0);
    phraseIndex.current = 0;
    setRecordingSeconds(0);

    timerRef.current = setInterval(() => setRecordingSeconds(s => s + 1), 1000);

    // Simulate speaker detection
    const spkColors = ["bg-violet-500", "bg-blue-500", "bg-emerald-500"];
    const spkNames = speakerMode !== "auto"
      ? speakerNames.filter(n => n.trim()).map((n, i) => n || `Speaker ${i + 1}`)
      : ["Speaker 1", "Speaker 2", "Speaker 3"];
    setTimeout(() => {
      setDetectedSpeakers([{ id: "spk-1", name: spkNames[0] || "Speaker 1", color: spkColors[0], duration: 0 }]);
      toast.success(`Speaker 1 détecté${spkNames[0] ? ` — ${spkNames[0]}` : ""}`);
    }, 2000);
    setTimeout(() => {
      setDetectedSpeakers(prev => [...prev, { id: "spk-2", name: spkNames[1] || "Speaker 2", color: spkColors[1], duration: 0 }]);
      setActiveSpeakerIdx(1);
      toast.success(`Speaker 2 détecté${spkNames[1] ? ` — ${spkNames[1]}` : ""}`);
    }, 5000);
    setTimeout(() => {
      setDetectedSpeakers(prev => [...prev, { id: "spk-3", name: spkNames[2] || "Speaker 3", color: spkColors[2], duration: 0 }]);
      setActiveSpeakerIdx(2);
      toast.success(`Speaker 3 détecté${spkNames[2] ? ` — ${spkNames[2]}` : ""}`);
    }, 8000);

    // Update speaker durations every second
    const spkTimer = setInterval(() => {
      setDetectedSpeakers(prev => prev.map((s, i) => ({
        ...s,
        duration: s.duration + (i === Math.floor(Math.random() * prev.length) ? 1 : 0),
      })));
      setActiveSpeakerIdx(Math.floor(Math.random() * 3));
    }, 1000);

    intervalRef.current = setInterval(() => {
      if (phraseIndex.current < simulatedPhrases.length) {
        setTranscriptionText(prev => prev + simulatedPhrases[phraseIndex.current]);
        phraseIndex.current++;
      } else {
        if (intervalRef.current) clearInterval(intervalRef.current);
        clearInterval(spkTimer);
      }
    }, 900);
  }, [speakerMode, speakerNames]);

  const stopRecording = useCallback(() => {
    setIsRecording(false);
    setIsPaused(false);
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (timerRef.current) clearInterval(timerRef.current);
    const finalText = transcriptionText.trim() || simulatedPhrases.join("");
    setTranscriptionText(finalText);

    if (finalText) {
      const folder = folders.find(f => f.id === selectedFolderId);
      const dur = `${Math.floor(recordingSeconds / 60)}:${String(recordingSeconds % 60).padStart(2, "0")}`;
      const newT: Transcription = {
        id: `t-${Date.now()}`, text: finalText, language, duration: dur,
        date: "Maintenant", source: "mic", highlights: highlights.length > 0 ? highlights : undefined,
        folderId: selectedFolderId || undefined, subject: subject.trim() || undefined,
        storageType: folder?.storage || "local",
        storagePath: folder?.storage === "local" ? localPath || "C:\\Users\\Documents\\Jaido\\" : undefined,
        storageMcp: folder?.storage === "mcp" ? selectedMcp.replace("-", " ").replace(/\b\w/g, l => l.toUpperCase()) : undefined,
      };
      setHistory(prev => [newT, ...prev]);
      if (selectedFolderId) {
        setFolders(prev => prev.map(f => f.id === selectedFolderId ? { ...f, count: f.count + 1 } : f));
      }
      // Switch to full transcription view
      setLastRecordingInfo({ duration: dur, date: "Maintenant", folder: folder?.name || "", subject: subject.trim() });
      setShowFullTranscription(true);
    }
  }, [transcriptionText, language, recordingSeconds, highlights]);

  // ─── Highlight ──────────────────────────────────────────────────────────────

  const addHighlight = useCallback(() => {
    if (!isRecording) return;
    const currentPhrase = simulatedPhrases[Math.min(phraseIndex.current, simulatedPhrases.length - 1)] || "";
    const hl: Highlight = { time: recordingSeconds, text: currentPhrase.trim() };
    setHighlights(prev => [...prev, hl]);
    toast.success("Moment marqué !", { description: `à ${Math.floor(recordingSeconds / 60)}:${String(recordingSeconds % 60).padStart(2, "0")}` });
  }, [isRecording, recordingSeconds]);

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
    toast.success(`${tasks.length} tâches extraites par l'IA`);
  }, []);

  const sendTasksToKanban = useCallback(() => {
    toast.success(`${extractedTasks.filter(t => !t.done).length} tâche(s) envoyées au Kanban`);
    setExtractedTasks(prev => prev.map(t => ({ ...t, done: true })));
  }, [extractedTasks]);

  // ─── File Upload ────────────────────────────────────────────────────────────

  const [uploadFileInfo, setUploadFileInfo] = useState<{ name: string; size: string; type: string } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback((file: File) => {
    const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
    setUploadFileInfo({ name: file.name, size: `${sizeMB} Mo`, type: file.type.split("/")[1]?.toUpperCase() || "AUDIO" });
    setUploadFile(file.name);
    setUploadProgress(0);
    setIsTranscribing(true);
    setExtractedTasks([]);
    setShowTasks(false);
    setShowTemplates(false);

    const t = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 100) {
          clearInterval(t);
          setIsTranscribing(false);
          const text = "Discussion sur les objectifs trimestriels. Le directeur commercial a présenté les résultats du Q1 avec une croissance de 23%. Il faut mettre à jour le pipeline de vente. L'équipe technique a confirmé le lancement de la V2 pour fin avril. On doit recruter 2 développeurs front-end. Budget marketing augmenté de 15K. Prochaine étape : Sofia envoie le brief à l'agence.";
          setTranscriptionText(text);
          const newT: Transcription = { id: `t-${Date.now()}`, text, language, duration: "5:32", date: "Maintenant", source: "file", fileName: file.name, folderId: selectedFolderId || undefined, subject: subject.trim() || undefined };
          setHistory(prev => [newT, ...prev]);
          toast.success(`"${file.name}" transcrit avec succès`);
          return 100;
        }
        return prev + 2;
      });
    }, 50);
  }, [language, selectedFolderId, subject]);

  const handleFileUpload = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowedTypes = ["audio/mpeg", "audio/wav", "audio/ogg", "audio/webm", "audio/flac", "audio/aac", "audio/mp4", "audio/x-m4a", "video/mp4"];
    if (!allowedTypes.includes(file.type) && !file.name.match(/\.(mp3|wav|m4a|ogg|webm|flac|aac|mp4)$/i)) {
      toast.error("Format non supporté. Utilisez MP3, WAV, M4A, OGG, WEBM, FLAC ou AAC.");
      return;
    }
    if (file.size > 100 * 1024 * 1024) {
      toast.error("Fichier trop volumineux. Maximum 100 Mo.");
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
    const date = new Date().toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

    doc.setFillColor(99, 102, 241);
    doc.rect(0, 0, pageW, 25, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("Jaido - Transcription", 14, 12);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(`${date} | Langue: ${language.toUpperCase()}`, 14, 19);

    if (highlights.length > 0) {
      doc.text(`${highlights.length} moment(s) important(s)`, pageW - 14, 12, { align: "right" });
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
      doc.text("Moments importants", 14, y);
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
      doc.text("Taches extraites", 14, y);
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
    doc.text("Jaido - Speech to Text", 14, ph - 7);

    doc.save(`transcription-${new Date().toISOString().slice(0, 10)}.pdf`);
    toast.success("PDF téléchargé");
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
    toast.success("Sous-titres SRT téléchargés");
  };

  const handleCopy = () => { navigator.clipboard.writeText(transcriptionText); toast.success("Copié"); };
  const handleDownloadTxt = () => {
    const blob = new Blob([transcriptionText], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `transcription-${new Date().toISOString().slice(0, 10)}.txt`; a.click();
    toast.success("TXT téléchargé");
  };

  const canRecord = !!selectedFolderId && selectedFolderId !== "none" && subject.trim().length > 0;
  const missingFields = [
    ...(!selectedFolderId || selectedFolderId === "none" ? ["Dossier"] : []),
    ...(!subject.trim() ? ["Sujet"] : []),
  ];

  const filteredHistory = history.filter(t => {
    if (searchHistory && !t.text.toLowerCase().includes(searchHistory.toLowerCase()) && !(t.subject || "").toLowerCase().includes(searchHistory.toLowerCase())) return false;
    if (filterFolderId !== "all" && t.folderId !== filterFolderId) return false;
    return true;
  });

  const tabs = [
    { id: "record" as const, label: "Enregistrer", icon: MicIcon },
    { id: "upload" as const, label: "Upload", icon: UploadCloudIcon },
    { id: "history" as const, label: "Historique", icon: HistoryIcon, badge: String(history.length) },
  ];

  return (
    <div className="space-y-5">

      {/* ══ HERO HEADER ══════════════════════════════════════════════ */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-violet-600 via-purple-600 to-pink-600 p-6 text-white shadow-xl">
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
              <h1 className="text-2xl font-bold tracking-tight">Studio d&apos;enregistrement</h1>
              <p className="text-sm text-white/70 mt-0.5">Enregistrez, transcrivez et organisez vos audios avec l&apos;IA</p>
            </div>
          </div>
          {/* Stats */}
          <div className="hidden md:flex items-center gap-6">
            {[
              { label: "Transcriptions", value: history.length, icon: "🎙️" },
              { label: "En cours", value: isRecording ? 1 : 0, icon: "⚡" },
              { label: "Dossiers", value: folders.length, icon: "📁" },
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
            <span className="text-sm font-semibold text-white">{isPaused ? "En pause" : "Enregistrement en cours"}</span>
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
                ? "bg-gradient-to-r from-violet-500 to-purple-600 text-white shadow-lg shadow-violet-500/25"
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
              {showFullTranscription && transcriptionText && !isRecording ? (
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: "easeOut" }}>
                  {/* Result header */}
                  <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }}
                    className="rounded-2xl bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-cyan-500/10 border border-emerald-500/20 p-5 mb-5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.2 }}
                          className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500 shadow-lg shadow-emerald-500/30">
                          <CheckIcon className="h-6 w-6 text-white" />
                        </motion.div>
                        <div>
                          <h2 className="font-bold text-lg">Transcription terminée</h2>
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
                            <span className="text-[11px] text-muted-foreground">{transcriptionText.split(" ").filter(Boolean).length} mots</span>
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
                        }}
                          className="gap-2 bg-gradient-to-r from-violet-500 to-purple-600 border-0 shadow-lg shadow-violet-500/20">
                          <MicIcon className="h-4 w-4" /> Nouveau vocal
                        </Button>
                      </motion.div>
                    </div>
                  </motion.div>

                  {/* Transcription Viewer */}
                  <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.4 }}>
                    <TranscriptionViewer text={transcriptionText} onTextChange={setTranscriptionText} isRecording={false} audioFile={uploadFile || undefined} />
                  </motion.div>

                  {/* Extract Tasks Button */}
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
                    className="flex gap-2">
                    <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8" onClick={extractTasks}>
                      <ListChecksIcon className="h-3 w-3 text-emerald-500" /> Extraire tâches → Kanban
                    </Button>
                  </motion.div>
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
                              <h3 className="text-sm font-semibold">Contexte pour l&apos;IA</h3>
                              <p className="text-[10px] text-muted-foreground">Ces champs sont requis avant de commencer</p>
                            </div>
                          </div>

                          {/* Folder */}
                          <div>
                            <label className="text-xs font-medium mb-1.5 flex items-center gap-1">
                              📁 Dossier <span className="text-red-500">*</span>
                              {(!selectedFolderId || selectedFolderId === "none") && (
                                <span className="ml-auto text-[10px] text-red-500 font-normal animate-pulse">Requis</span>
                              )}
                            </label>
                            <div className="flex gap-2">
                              <Select value={selectedFolderId} onValueChange={setSelectedFolderId}>
                                <SelectTrigger className={`flex-1 ${(!selectedFolderId || selectedFolderId === "none") ? "border-red-500/40" : "border-emerald-500/30"}`}>
                                  <SelectValue placeholder="Choisir un dossier" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="none">Sans dossier</SelectItem>
                                  {folders.map(f => (
                                    <SelectItem key={f.id} value={f.id}>
                                      <div className="flex items-center gap-2"><span>{f.icon}</span><span>{f.name}</span><span className="text-[10px] text-muted-foreground">({f.count})</span></div>
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <Button variant="outline" size="sm" onClick={() => setShowNewFolder(true)} className="text-xs whitespace-nowrap gap-1">+ Dossier</Button>
                            </div>
                            {selectedFolderId && selectedFolderId !== "none" && (
                              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                                className="mt-2 rounded-xl bg-gradient-to-r from-violet-500/5 to-pink-500/5 border border-violet-500/20 p-3">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="text-lg">{folders.find(f => f.id === selectedFolderId)?.icon}</span>
                                  <span className="text-xs font-semibold">{folders.find(f => f.id === selectedFolderId)?.name}</span>
                                  <span className="ml-auto text-[9px] bg-emerald-500/10 text-emerald-600 px-2 py-0.5 rounded-full">Sélectionné ✓</span>
                                </div>
                                <p className="text-[10px] text-muted-foreground leading-relaxed line-clamp-2">
                                  {folders.find(f => f.id === selectedFolderId)?.description}
                                </p>
                              </motion.div>
                            )}
                          </div>

                          {/* Subject */}
                          <div>
                            <label className="text-xs font-medium mb-1.5 flex items-center gap-1">
                              ✏️ Sujet <span className="text-red-500">*</span>
                              {!subject.trim() && (
                                <span className="ml-auto text-[10px] text-red-500 font-normal animate-pulse">Requis</span>
                              )}
                            </label>
                            <Input value={subject} onChange={e => setSubject(e.target.value)}
                              placeholder="Ex: Entretien avec Marc Dupont..."
                              className={`text-sm ${!subject.trim() ? "border-red-500/40" : "border-emerald-500/30"}`} />
                            <p className="text-[10px] text-muted-foreground mt-1">Décrivez ce que vous allez enregistrer pour un meilleur résumé IA.</p>
                          </div>

                          {/* Speaker mode */}
                          <div>
                            <label className="text-xs font-medium mb-1.5 flex items-center gap-1">
                              👥 Participants
                            </label>
                            <div className="flex items-center gap-1.5 rounded-xl border border-border/60 bg-muted/20 p-1">
                              {([
                                { id: "auto" as const, label: "Auto-détection", icon: "🤖" },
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
                                          placeholder={`Participant ${i + 1} (optionnel)`}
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
                                      <PlusIcon className="h-3.5 w-3.5" /> Ajouter un participant
                                    </motion.button>
                                  )}
                                  <p className="text-[9px] text-muted-foreground">{speakerNames.length} participant{speakerNames.length > 1 ? "s" : ""} · Nommez-les pour une meilleure attribution par l&apos;IA</p>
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
                                {canRecord ? "Prêt à enregistrer !" : "Complétez les champs requis"}
                              </p>
                              <p className="text-[10px] text-muted-foreground">
                                {canRecord ? "Cliquez sur le micro pour commencer" : `Manquant : ${missingFields.join(", ")}`}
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
                                {[
                                  { id: "auto", flag: "🌐", label: "Auto-détection", sub: "IA multilingue" },
                                  { id: "fr", flag: "🇫🇷", label: "Français", sub: null },
                                  { id: "en", flag: "🇬🇧", label: "English", sub: null },
                                  { id: "de", flag: "🇩🇪", label: "Deutsch", sub: null },
                                ].map(lang => (
                                  <motion.button key={lang.id} onClick={() => setLanguage(lang.id)}
                                    whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                                    className={`relative flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-medium transition-all flex-1 justify-center ${language === lang.id
                                      ? "bg-gradient-to-r from-violet-500 to-pink-500 text-white shadow-lg shadow-violet-500/30"
                                      : "text-white/40 hover:text-white/70 hover:bg-white/5"}`}>
                                    <span className="text-lg leading-none">{lang.flag}</span>
                                    <span className="hidden sm:inline">{lang.label}</span>
                                  </motion.button>
                                ))}
                              </div>
                              {/* Active description */}
                              {language === "auto" && (
                                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                                  className="text-[10px] text-white/30 text-center mt-2 flex items-center justify-center gap-1.5">
                                  <motion.span animate={{ scale: [1, 1.3, 1] }} transition={{ duration: 2, repeat: Infinity }}
                                    className="h-1.5 w-1.5 rounded-full bg-emerald-400 inline-block" />
                                  L&apos;IA détecte la langue automatiquement en temps réel
                                </motion.p>
                              )}
                              {language !== "auto" && (
                                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                                  className="text-[10px] text-white/30 text-center mt-2">
                                  Transcription en {language === "fr" ? "français" : language === "en" ? "anglais" : "allemand"} uniquement
                                </motion.p>
                              )}
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {/* Visualizer */}
                        <div className="w-full">
                          <AudioVisualizer isActive={isRecording && !isPaused} />
                        </div>

                        {/* Mic + controls */}
                        <div className="flex items-center gap-6">
                          {/* Left: Highlight */}
                          {isRecording && (
                            <motion.div initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }}>
                              <motion.button whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}
                                onClick={addHighlight}
                                className="flex h-14 w-14 flex-col items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 gap-1 hover:bg-amber-500/20 transition-all">
                                <HighlighterIcon className="h-5 w-5 text-amber-400" />
                                <span className="text-[8px] text-amber-400 font-medium">Marquer</span>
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
                                    if (intervalRef.current) clearInterval(intervalRef.current);
                                    if (timerRef.current) clearInterval(timerRef.current);
                                    toast.info("Enregistrement en pause");
                                  } else {
                                    timerRef.current = setInterval(() => setRecordingSeconds(s => s + 1), 1000);
                                    intervalRef.current = setInterval(() => {
                                      if (phraseIndex.current < simulatedPhrases.length) {
                                        setTranscriptionText(prev => prev + simulatedPhrases[phraseIndex.current]);
                                        phraseIndex.current++;
                                      } else { if (intervalRef.current) clearInterval(intervalRef.current); }
                                    }, 900);
                                    toast.success("Enregistrement repris");
                                  }
                                }}
                                className={`relative flex h-14 w-14 flex-col items-center justify-center rounded-2xl border gap-1 transition-all ${isPaused
                                  ? "border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20"
                                  : "border-white/20 bg-white/5 hover:bg-white/10"}`}>
                                {isPaused ? (
                                  <>
                                    <PlayIcon className="h-5 w-5 text-emerald-400" />
                                    <span className="text-[8px] text-emerald-400 font-medium">Reprendre</span>
                                  </>
                                ) : (
                                  <>
                                    <PauseIcon className="h-5 w-5 text-white/70" />
                                    <span className="text-[8px] text-white/50 font-medium">Pause</span>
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
                                    En pause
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
                                <span className="text-sm font-medium text-white/80">{isPaused ? "En pause" : "Transcription active"}</span>
                                <span className="text-[10px] text-white/40 border-l border-white/10 pl-2.5 flex items-center gap-1">
                                  {language === "auto" ? "🌐 Auto" : language === "fr" ? "🇫🇷 FR" : language === "en" ? "🇬🇧 EN" : "🇩🇪 DE"}
                                </span>
                                <span className="text-[10px] text-white/40 border-l border-white/10 pl-2.5 flex items-center gap-1">
                                  👥 {detectedSpeakers.length} speaker{detectedSpeakers.length > 1 ? "s" : ""}
                                </span>
                              </div>
                            </motion.div>
                          ) : canRecord ? (
                            <motion.p key="ready" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                              className="text-xs text-emerald-400 font-medium">
                              ✦ Prêt — appuyez sur le micro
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
                                      <p className="text-sm font-semibold text-red-300 mb-2">Impossible de démarrer</p>
                                      <div className="flex flex-col gap-1.5">
                                        {missingFields.map((field, fi) => (
                                          <motion.div key={field} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + fi * 0.1 }}
                                            className="flex items-center gap-2 rounded-lg bg-red-500/10 border border-red-500/20 px-3 py-1.5 mx-auto w-fit">
                                            <motion.span animate={{ scale: [1, 1.3, 1] }} transition={{ duration: 0.6, delay: 0.3 + fi * 0.1 }}
                                              className="h-2 w-2 rounded-full bg-red-400 flex-shrink-0" />
                                            <span className="text-xs text-red-300 font-medium">{field} manquant</span>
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
                                          ? <><CheckIcon className="h-3 w-3" /> Dossier</>
                                          : <><motion.span animate={{ scale: [1, 1.3, 1] }} transition={{ duration: 1, repeat: Infinity }} className="h-1.5 w-1.5 rounded-full bg-red-400 inline-block" /> Dossier</>
                                        }
                                      </div>
                                      {/* Sujet status */}
                                      <div className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium border ${subject.trim()
                                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                                        : "border-red-500/30 bg-red-500/10 text-red-400"}`}>
                                        {subject.trim()
                                          ? <><CheckIcon className="h-3 w-3" /> Sujet</>
                                          : <><motion.span animate={{ scale: [1, 1.3, 1] }} transition={{ duration: 1, repeat: Infinity, delay: 0.3 }} className="h-1.5 w-1.5 rounded-full bg-red-400 inline-block" /> Sujet</>
                                        }
                                      </div>
                                    </div>
                                    <p className="text-[10px] text-white/25">Cliquez sur le micro pour voir les détails</p>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </motion.div>
                          )}
                        </AnimatePresence>

                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              </div>

              {/* New Folder Modal */}
              <AnimatePresence>
                {showNewFolder && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setShowNewFolder(false)}>
                    <motion.div initial={{ scale: 0.95, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 10 }}
                      onClick={e => e.stopPropagation()} className="w-full max-w-md rounded-2xl border bg-background shadow-2xl overflow-hidden">
                      <div className="bg-gradient-to-r from-violet-500/10 to-pink-500/10 border-b px-6 py-4 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/20"><span className="text-base">📁</span></div>
                          <h2 className="font-semibold">Nouveau dossier</h2>
                        </div>
                        <Button variant="ghost" size="icon" onClick={() => setShowNewFolder(false)}><XIcon className="h-4 w-4" /></Button>
                      </div>
                      <div className="p-6 space-y-4">
                        <div>
                          <label className="text-xs font-medium text-muted-foreground">Nom du dossier <span className="text-red-500">*</span></label>
                          <Input value={newFolderName} onChange={e => setNewFolderName(e.target.value)} placeholder="Ex: Entretiens, Réunions client, Cours..." className="mt-1.5" />
                        </div>
                        <div>
                          <label className="text-xs font-medium text-muted-foreground">Description pour l&apos;IA</label>
                          <Textarea value={newFolderDesc} onChange={e => setNewFolderDesc(e.target.value)}
                            placeholder="Décrivez ce que ce dossier contient. L'IA utilisera cette description pour adapter ses résumés."
                            className="mt-1.5 resize-none" rows={3} />
                          <p className="text-[10px] text-muted-foreground mt-1">Plus la description est précise, meilleur sera le résumé IA.</p>
                        </div>

                        {/* Storage selector */}
                        <div>
                          <label className="text-xs font-medium text-muted-foreground mb-2 block">Où stocker les enregistrements ?</label>

                          {/* Toggle: Local vs MCP */}
                          <div className="flex items-center gap-1 rounded-xl border border-border/60 bg-muted/20 p-1 mb-3">
                            <button type="button" onClick={() => setNewFolderStorage("local")}
                              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-medium transition-all ${newFolderStorage === "local" ? "bg-background shadow-sm text-foreground border border-border/60" : "text-muted-foreground hover:text-foreground"}`}>
                              <LaptopIcon className="h-4 w-4" /> Sur mon appareil
                            </button>
                            <button type="button" onClick={() => setNewFolderStorage("mcp")}
                              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-medium transition-all ${newFolderStorage === "mcp" ? "bg-background shadow-sm text-foreground border border-border/60" : "text-muted-foreground hover:text-foreground"}`}>
                              <CloudIcon className="h-4 w-4" /> MCP Server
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
                                    <p className="text-xs font-semibold">Stockage local</p>
                                    <p className="text-[10px] text-muted-foreground">Les fichiers restent sur votre appareil</p>
                                  </div>
                                </div>

                                {/* Path input with browse button */}
                                <div>
                                  <label className="text-[10px] font-medium text-muted-foreground mb-1 block">Emplacement du dossier</label>
                                  <div className="flex gap-2">
                                    <div className="flex-1 relative">
                                      <HardDriveIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/40" />
                                      <Input value={localPath} onChange={e => setLocalPath(e.target.value)}
                                        placeholder={typeof navigator !== "undefined" && /Mobi|Android/i.test(navigator.userAgent) ? "/storage/Jaido/Enregistrements/" : "C:\\Users\\Jaido\\Enregistrements\\"}
                                        className="pl-8 text-xs font-mono h-8 bg-background" />
                                    </div>
                                    <Button type="button" variant="outline" size="sm" className="text-[10px] h-8 gap-1 whitespace-nowrap"
                                      onClick={() => {
                                        setLocalPath(typeof navigator !== "undefined" && /Mobi|Android/i.test(navigator.userAgent) ? "/storage/emulated/0/Jaido/" : "C:\\Users\\Documents\\Jaido\\");
                                        toast.success("Dossier sélectionné");
                                      }}>
                                      <HardDriveIcon className="h-3 w-3" /> Parcourir
                                    </Button>
                                  </div>
                                </div>

                                {/* Device type */}
                                <div className="flex gap-2">
                                  {[
                                    { icon: LaptopIcon, label: "PC / Mac", path: "C:\\Users\\Documents\\Jaido\\" },
                                    { icon: SmartphoneIcon, label: "Mobile", path: "/storage/emulated/0/Jaido/" },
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
                                  <span>Privé · Hors-ligne · Aucune donnée envoyée</span>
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
                                    <p className="text-xs font-semibold">MCP Server</p>
                                    <p className="text-[10px] text-muted-foreground">Choisissez où stocker dans le cloud</p>
                                  </div>
                                </div>

                                {/* MCP providers list */}
                                <div className="space-y-1.5">
                                  {[
                                    { id: "google-drive", name: "Google Drive", desc: "15 Go gratuits · Synchro Google Workspace", icon: "🟢", status: "Connecté", statusColor: "text-emerald-500", connected: true },
                                    { id: "onedrive", name: "OneDrive", desc: "5 Go gratuits · Synchro Microsoft 365", icon: "🔵", status: "Connecté", statusColor: "text-emerald-500", connected: true },
                                    { id: "dropbox", name: "Dropbox", desc: "2 Go gratuits · Partage simplifié", icon: "🔷", status: "Non connecté", statusColor: "text-muted-foreground", connected: false },
                                    { id: "aws-s3", name: "AWS S3", desc: "Stockage illimité · Bucket dédié", icon: "🟠", status: "Connecté", statusColor: "text-emerald-500", connected: true },
                                    { id: "jaido-cloud", name: "Jaido Cloud", desc: "Serveur Jaido interne · Backup auto", icon: "🟣", status: "Connecté", statusColor: "text-emerald-500", connected: true },
                                  ].map(mcp => (
                                    <motion.button key={mcp.id} type="button" whileTap={{ scale: 0.98 }}
                                      onClick={() => { if (mcp.connected) setSelectedMcp(mcp.id); else toast.error(`${mcp.name} n'est pas connecté. Configurez-le dans Paramètres.`); }}
                                      className={`flex items-center gap-3 w-full rounded-xl border p-3 text-left transition-all ${selectedMcp === mcp.id
                                        ? "border-violet-500/50 bg-violet-500/10 shadow-sm"
                                        : mcp.connected
                                          ? "border-border/50 hover:border-violet-500/30 hover:bg-violet-500/5"
                                          : "border-border/30 opacity-50"}`}>
                                      <span className="text-lg">{mcp.icon}</span>
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                          <p className="text-xs font-semibold">{mcp.name}</p>
                                          <span className={`text-[9px] ${mcp.statusColor} flex items-center gap-0.5`}>
                                            {mcp.connected && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 inline-block" />}
                                            {mcp.status}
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
                                  <span>Synchronisé · Partagé · Backup automatique</span>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>
                      <div className="flex justify-end gap-3 border-t px-6 py-4">
                        <Button variant="outline" onClick={() => setShowNewFolder(false)}>Annuler</Button>
                        <Button onClick={() => {
                          if (!newFolderName.trim()) { toast.error("Le nom est requis"); return; }
                          const emojis = ["📁", "📂", "🗂️", "📋", "📌", "🎯", "💡", "🔖"];
                          const colors = ["bg-blue-500", "bg-violet-500", "bg-amber-500", "bg-emerald-500", "bg-pink-500", "bg-cyan-500", "bg-orange-500", "bg-indigo-500"];
                          const newFolder: Folder = {
                            id: `f-${Date.now()}`, name: newFolderName.trim(), description: newFolderDesc.trim(),
                            color: colors[folders.length % colors.length], icon: emojis[folders.length % emojis.length], count: 0,
                            storage: newFolderStorage,
                          };
                          setFolders(prev => [...prev, newFolder]);
                          setSelectedFolderId(newFolder.id);
                          setNewFolderName(""); setNewFolderDesc(""); setNewFolderStorage("local");
                          setShowNewFolder(false);
                          toast.success(`Dossier "${newFolder.name}" créé`);
                        }} className="gap-1.5 bg-gradient-to-r from-violet-500 to-purple-600 border-0">
                          <CheckIcon className="h-4 w-4" /> Créer le dossier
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
                    <Card className="border-amber-500/20 bg-gradient-to-r from-amber-500/5 to-orange-500/5">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 mb-3">
                          <StarIcon className="h-4 w-4 text-amber-500" />
                          <h4 className="text-sm font-semibold text-amber-700 dark:text-amber-400">{highlights.length} moment(s) marqué(s)</h4>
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
              {transcriptionText && (
                <TranscriptionViewer text={transcriptionText} onTextChange={setTranscriptionText} isRecording={isRecording} audioFile={uploadFile || undefined} />
              )}

              {/* Extract Tasks Button */}
              {transcriptionText && !isRecording && (
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8" onClick={extractTasks}>
                    <ListChecksIcon className="h-3 w-3 text-emerald-500" /> Extraire tâches → Kanban
                  </Button>
                </div>
              )}

              {/* Summary Templates */}
              <AnimatePresence>
                {showTemplates && transcriptionText && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
                    <Card className="border-violet-500/20 bg-violet-500/5">
                      <CardContent className="p-5">
                        <h4 className="text-sm font-semibold flex items-center gap-2 mb-3"><SparklesIcon className="h-4 w-4 text-violet-500" /> Choisir un template de résumé</h4>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                          {summaryTemplates.map(tpl => (
                            <button key={tpl.id} onClick={() => { toast.success(`Résumé "${tpl.label}" généré par l'IA`); setShowTemplates(false); }}
                              className="flex items-start gap-3 rounded-xl border border-border/50 bg-background p-3 text-left hover:border-violet-500/30 hover:bg-violet-500/5 transition-all group">
                              <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${tpl.bg} flex-shrink-0 group-hover:scale-110 transition-transform`}>
                                <tpl.icon className={`h-4 w-4 ${tpl.color}`} />
                              </div>
                              <div>
                                <p className="text-xs font-semibold">{tpl.label}</p>
                                <p className="text-[10px] text-muted-foreground mt-0.5">{tpl.desc}</p>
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
                            {extractedTasks.length} tâche(s) extraite(s) par l'IA
                          </h4>
                          <Button size="sm" className="gap-1.5 text-xs h-7 bg-emerald-600 hover:bg-emerald-700" onClick={sendTasksToKanban}>
                            <SquareKanbanIcon className="h-3 w-3" /> Envoyer au Kanban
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
                                      <><UserIcon className="h-3 w-3 text-muted-foreground/40" /><span className="text-muted-foreground/40">Assigner</span></>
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
                    <h3 className="text-sm font-semibold">Contexte pour l&apos;IA</h3>
                    <span className="text-[10px] text-muted-foreground ml-auto">Aide l&apos;IA à mieux comprendre et résumer</span>
                  </div>

                  {/* Dossier en premier */}
                  <div>
                    <label className="text-xs font-medium mb-1 flex items-center gap-1">
                      Dossier <span className="text-red-500">*</span>
                      {(!selectedFolderId || selectedFolderId === "none") && (
                        <span className="ml-auto text-[10px] text-red-500 font-normal">Requis</span>
                      )}
                    </label>
                    <div className="flex gap-2">
                      <Select value={selectedFolderId} onValueChange={setSelectedFolderId}>
                        <SelectTrigger className="flex-1"><SelectValue placeholder="Choisir un dossier" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Sans dossier</SelectItem>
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
                      <Button variant="outline" size="sm" onClick={() => setShowNewFolder(true)} className="text-xs whitespace-nowrap">+ Dossier</Button>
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
                      Sujet de la transcription <span className="text-red-500">*</span>
                      {!subject.trim() && (
                        <span className="ml-auto text-[10px] text-red-500 font-normal">Requis</span>
                      )}
                    </label>
                    <Input value={subject} onChange={e => setSubject(e.target.value)}
                      placeholder="Ex: Réunion marketing Q2, Cours de médecine..."
                      className={`text-sm ${!subject.trim() ? "border-red-500/40 focus-visible:ring-red-500/30" : ""}`} />
                    <p className="text-[10px] text-muted-foreground mt-1">Décrivez brièvement ce que contient le fichier. L&apos;IA utilisera ce contexte pour un résumé plus pertinent.</p>
                  </div>
                </CardContent>
              </Card>

              {/* Drop zone */}
              <div
                onDragOver={e => { e.preventDefault(); if (canRecord) setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={e => { if (canRecord) handleDrop(e); else { e.preventDefault(); toast.error(`Remplissez : ${missingFields.join(", ")}`); } }}
                className={`relative overflow-hidden rounded-2xl border-2 border-dashed transition-all duration-300 ${!canRecord ? "opacity-50 pointer-events-none border-border/30" : isDragging ? "border-violet-500 scale-[1.01] shadow-xl shadow-violet-500/20" : "border-violet-500/30 hover:border-violet-500/60 hover:shadow-lg hover:shadow-violet-500/10 cursor-pointer"}`}
                onClick={() => canRecord && handleFileUpload()}>
                {/* Gradient background */}
                <div className="absolute inset-0 bg-gradient-to-br from-violet-500/5 via-transparent to-pink-500/5 pointer-events-none" />
                {isDragging && <div className="absolute inset-0 bg-violet-500/10 animate-pulse pointer-events-none" />}

                <div className="relative p-12 flex flex-col items-center text-center gap-4">
                  {/* Icon */}
                  <motion.div animate={isDragging ? { scale: 1.2, y: -8 } : { y: [0, -6, 0] }} transition={{ duration: isDragging ? 0.3 : 3, repeat: isDragging ? 0 : Infinity }}>
                    <div className={`relative flex h-20 w-20 items-center justify-center rounded-3xl transition-all ${isDragging ? "bg-violet-500 shadow-2xl shadow-violet-500/50" : "bg-gradient-to-br from-violet-500/15 to-pink-500/10 border border-violet-500/20"}`}>
                      <UploadCloudIcon className={`h-10 w-10 transition-colors ${isDragging ? "text-white" : "text-violet-500"}`} />
                      {!isDragging && (
                        <motion.div className="absolute -right-1 -top-1 h-4 w-4 rounded-full bg-gradient-to-r from-violet-500 to-pink-500"
                          animate={{ scale: [1, 1.3, 1] }} transition={{ duration: 2, repeat: Infinity }} />
                      )}
                    </div>
                  </motion.div>

                  <div>
                    <h3 className="text-lg font-bold mb-1">
                      {isDragging ? "✨ Lâchez le fichier ici !" : "Glissez votre fichier audio"}
                    </h3>
                    <p className="text-sm text-muted-foreground">ou cliquez pour parcourir vos fichiers</p>
                  </div>

                  <div className="flex flex-wrap justify-center gap-1.5">
                    {["MP3", "WAV", "M4A", "OGG", "FLAC", "AAC", "MP4"].map(f => (
                      <span key={f} className="rounded-lg border border-border/60 bg-muted/40 px-2 py-0.5 text-[10px] font-mono font-medium text-muted-foreground">{f}</span>
                    ))}
                    <span className="rounded-lg border border-border/60 bg-muted/40 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">Max 100 Mo</span>
                  </div>

                  {!canRecord ? (
                    <div className="flex items-center gap-1.5">
                      {missingFields.map(f => (
                        <span key={f} className="inline-flex items-center gap-1 rounded-full border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-[10px] font-medium text-red-500">
                          <span className="h-1.5 w-1.5 rounded-full bg-red-500 inline-block" /> {f} requis
                        </span>
                      ))}
                    </div>
                  ) : (
                    <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.97 }}
                      className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/30 hover:shadow-violet-500/50 transition-shadow"
                      onClick={e => { e.stopPropagation(); handleFileUpload(); }}>
                      <FileAudioIcon className="h-4 w-4" /> Choisir un fichier
                    </motion.button>
                  )}
                </div>
              </div>

              {uploadFile && (
                <motion.div initial={{ opacity: 0, y: 15, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 200 }}>
                  <Card className={`overflow-hidden border-0 shadow-xl ${isTranscribing ? "bg-gradient-to-br from-slate-950 via-purple-950 to-slate-950" : "bg-gradient-to-br from-emerald-500/5 to-teal-500/5 border border-emerald-500/20"}`}>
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
                                {uploadProgress < 40 ? "Upload" : uploadProgress < 70 ? "Analyse IA" : "Transcription"}
                              </span>
                            </div>
                          </div>

                          {/* Step indicators */}
                          <div className="flex items-center gap-3 w-full max-w-sm">
                            {[
                              { label: "Upload", threshold: 0 },
                              { label: "Détection speakers", threshold: 35 },
                              { label: "Transcription IA", threshold: 70 },
                            ].map((step, si) => (
                              <div key={si} className="flex-1 flex flex-col items-center gap-1.5">
                                <motion.div animate={uploadProgress > step.threshold ? { scale: [1, 1.2, 1] } : {}}
                                  transition={{ duration: 0.3 }}
                                  className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${uploadProgress > step.threshold + 30
                                    ? "bg-emerald-500 text-white"
                                    : uploadProgress > step.threshold
                                      ? "bg-gradient-to-r from-violet-500 to-pink-500 text-white shadow-lg shadow-violet-500/30"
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
                                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-pink-500" />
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
                                className="text-base font-bold text-emerald-700 dark:text-emerald-400">Transcription terminée !</motion.p>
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
                        <h3 className="text-sm font-semibold flex items-center gap-2"><FileTextIcon className="h-4 w-4 text-violet-500" /> Transcription</h3>
                        <Button variant={isEditing ? "default" : "outline"} size="sm" className="gap-1.5 text-xs h-7" onClick={() => setIsEditing(!isEditing)}>
                          {isEditing ? <><EyeIcon className="h-3 w-3" /> Lecture</> : <><PencilIcon className="h-3 w-3" /> Éditer</>}
                        </Button>
                      </div>
                      {isEditing ? (
                        <Textarea value={transcriptionText} onChange={e => setTranscriptionText(e.target.value)} className="min-h-[120px] text-sm leading-relaxed bg-muted/30 resize-y" />
                      ) : (
                        <div className="rounded-lg bg-muted/20 p-4 min-h-[120px] text-sm leading-relaxed text-foreground/80 whitespace-pre-wrap">{transcriptionText}</div>
                      )}
                      <p className="text-[10px] text-muted-foreground mt-2">{transcriptionText.split(" ").filter(Boolean).length} mots · {transcriptionText.length} caractères</p>
                      <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t">
                        <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8" onClick={handleCopy}><CopyIcon className="h-3 w-3" /> Copier</Button>
                        <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8" onClick={handleDownloadTxt}><DownloadIcon className="h-3 w-3" /> TXT</Button>
                        <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8" onClick={handleExportPDF}><DownloadIcon className="h-3 w-3" /> PDF</Button>
                        <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8" onClick={handleExportSRT}><DownloadIcon className="h-3 w-3" /> SRT</Button>
                        <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8" onClick={() => setShowTemplates(!showTemplates)}><SparklesIcon className="h-3 w-3 text-violet-500" /> Résumer (IA)</Button>
                        <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8" onClick={extractTasks}><ListChecksIcon className="h-3 w-3 text-emerald-500" /> Extraire tâches</Button>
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
                        <h4 className="text-sm font-semibold flex items-center gap-2 mb-3"><SparklesIcon className="h-4 w-4 text-violet-500" /> Template de résumé</h4>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                          {summaryTemplates.map(tpl => (
                            <button key={tpl.id} onClick={() => { toast.success(`Résumé "${tpl.label}" généré`); setShowTemplates(false); }}
                              className="flex items-start gap-3 rounded-xl border border-border/50 bg-background p-3 text-left hover:border-violet-500/30 transition-all group">
                              <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${tpl.bg} flex-shrink-0`}><tpl.icon className={`h-4 w-4 ${tpl.color}`} /></div>
                              <div><p className="text-xs font-semibold">{tpl.label}</p><p className="text-[10px] text-muted-foreground mt-0.5">{tpl.desc}</p></div>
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
                          <h4 className="text-sm font-semibold flex items-center gap-2"><ListChecksIcon className="h-4 w-4 text-emerald-500" /> {extractedTasks.length} tâche(s)</h4>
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
                                    {am ? (<><div className={`h-4 w-4 rounded-full ${am.color} flex items-center justify-center text-[7px] font-bold text-white`}>{am.initials}</div><span>{am.name.split(" ")[0]}</span></>) : (<><UserIcon className="h-3 w-3 text-muted-foreground/40" /><span className="text-muted-foreground/40">Assigner</span></>)}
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
              {/* Folder pills */}
              <div className="flex gap-2 overflow-x-auto pb-1">
                <button onClick={() => setFilterFolderId("all")}
                  className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium whitespace-nowrap transition-all ${filterFolderId === "all" ? "bg-primary text-primary-foreground shadow-sm" : "bg-muted/50 text-muted-foreground hover:bg-muted"}`}>
                  Tous ({history.length})
                </button>
                {folders.map(f => (
                  <button key={f.id} onClick={() => setFilterFolderId(f.id)}
                    className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium whitespace-nowrap transition-all ${filterFolderId === f.id ? "bg-primary text-primary-foreground shadow-sm" : "bg-muted/50 text-muted-foreground hover:bg-muted"}`}>
                    <span>{f.icon}</span> {f.name} ({history.filter(t => t.folderId === f.id).length})
                  </button>
                ))}
                <button onClick={() => setFilterFolderId("none")}
                  className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium whitespace-nowrap transition-all ${filterFolderId === "none" ? "bg-primary text-primary-foreground shadow-sm" : "bg-muted/50 text-muted-foreground hover:bg-muted"}`}>
                  Sans dossier ({history.filter(t => !t.folderId).length})
                </button>
              </div>

              {/* Search */}
              <div className="flex items-center gap-3">
                <div className="relative flex-1 max-w-md">
                  <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input value={searchHistory} onChange={e => setSearchHistory(e.target.value)} placeholder="Rechercher par texte ou sujet..." className="pl-9" />
                </div>
                <span className="text-xs text-muted-foreground">{filteredHistory.length} transcription(s)</span>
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
                {filteredHistory.map((t, i) => {
                  const folder = folders.find(f => f.id === t.folderId);
                  return (
                    <motion.div key={t.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                      <Card className="border-border/50 group hover:shadow-md transition-all">
                        <CardContent className="p-4">
                          <div className="flex items-start gap-3">
                            <div className={`flex h-9 w-9 items-center justify-center rounded-xl flex-shrink-0 ${t.source === "mic" ? "bg-violet-500/10" : "bg-amber-500/10"}`}>
                              {t.source === "mic" ? <MicIcon className="h-4 w-4 text-violet-500" /> : <FileAudioIcon className="h-4 w-4 text-amber-500" />}
                            </div>
                            <div className="flex-1 min-w-0">
                              {/* Subject line */}
                              {t.subject && (
                                <p className="text-xs font-semibold text-foreground mb-1">{t.subject}</p>
                              )}
                              {/* Badges */}
                              <div className="flex items-center gap-2 mb-1 flex-wrap">
                                {folder && (
                                  <Badge className={`${folder.color}/10 text-[9px] h-4 gap-1`}>
                                    <span className="text-[8px]">{folder.icon}</span> {folder.name}
                                  </Badge>
                                )}
                                <Badge variant="outline" className="text-[9px] h-4">{t.language.toUpperCase()}</Badge>
                                <Badge variant="outline" className="text-[9px] h-4 gap-1"><ClockIcon className="h-2.5 w-2.5" />{t.duration}</Badge>
                                {t.highlights && t.highlights.length > 0 && <Badge className="bg-amber-500/10 text-amber-600 text-[9px] h-4 gap-1"><StarIcon className="h-2.5 w-2.5" />{t.highlights.length}</Badge>}
                                {t.fileName && <Badge variant="outline" className="text-[9px] h-4 gap-1"><FileAudioIcon className="h-2.5 w-2.5" />{t.fileName}</Badge>}
                                <Badge variant="outline" className="text-[9px] h-4 gap-1">
                                  <span className="flex -space-x-1">
                                    <span className="h-2.5 w-2.5 rounded-full bg-violet-500 border border-background" />
                                    <span className="h-2.5 w-2.5 rounded-full bg-blue-500 border border-background" />
                                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 border border-background" />
                                  </span>
                                  3 speakers
                                </Badge>
                                {/* Storage location badge */}
                                {t.storageType === "local" && (
                                  <Badge variant="outline" className="text-[9px] h-4 gap-1 text-blue-500 border-blue-500/30">
                                    {t.storagePath?.includes("storage") ? <SmartphoneIcon className="h-2.5 w-2.5" /> : <LaptopIcon className="h-2.5 w-2.5" />}
                                    {t.storagePath?.includes("storage") ? "Mobile" : "PC"}
                                  </Badge>
                                )}
                                {t.storageType === "mcp" && t.storageMcp && (
                                  <Badge variant="outline" className="text-[9px] h-4 gap-1 text-violet-500 border-violet-500/30">
                                    <CloudIcon className="h-2.5 w-2.5" />
                                    {t.storageMcp}
                                  </Badge>
                                )}
                              </div>
                              <p className="text-xs text-foreground/70 leading-relaxed line-clamp-2">{t.text}</p>
                              <p className="text-[10px] text-muted-foreground mt-1.5">{t.date}</p>
                            </div>
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { navigator.clipboard.writeText(t.text); toast.success("Copié"); }}><CopyIcon className="h-3 w-3" /></Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7" title="Éditer" onClick={() => { setTranscriptionText(t.text); setSubject(t.subject || ""); setSelectedFolderId(t.folderId || ""); setIsEditing(true); setActiveTab("record"); }}><PencilIcon className="h-3 w-3 text-blue-500" /></Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7" title="Résumer avec l'IA" onClick={() => { setTranscriptionText(t.text); setSubject(t.subject || ""); setSelectedFolderId(t.folderId || ""); setActiveTab("record"); }}><SparklesIcon className="h-3 w-3 text-violet-500" /></Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7" title="Déplacer vers dossier" onClick={() => setMovingTranscription(t.id)}><FolderInputIcon className="h-3 w-3 text-amber-500" /></Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500" onClick={() => { setHistory(prev => prev.filter(h => h.id !== t.id)); toast.success("Supprimé"); }}><Trash2Icon className="h-3 w-3" /></Button>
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
                    <p className="mt-2 text-sm text-muted-foreground">Aucune transcription dans ce dossier</p>
                  </div>
                )}
              </div>
            </div>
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
                <h3 className="font-semibold text-sm">Assigner la tâche</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Choisissez un membre de l&apos;équipe</p>
              </div>
              <div className="px-3 pb-2 space-y-0.5">
                {extractedTasks.find(t => t.id === openAssignDropdown)?.assignee && (
                  <button onClick={() => {
                    setExtractedTasks(prev => prev.map(t => t.id === openAssignDropdown ? { ...t, assignee: undefined } : t));
                    setOpenAssignDropdown(null);
                  }} className="flex items-center gap-3 w-full rounded-xl px-3 py-2.5 text-xs text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                    <div className="h-8 w-8 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center"><XIcon className="h-4 w-4 text-red-500" /></div>
                    Retirer l&apos;assignation
                  </button>
                )}
                {teamMembers.map(m => {
                  const isSelected = extractedTasks.find(t => t.id === openAssignDropdown)?.assignee === m.name;
                  return (
                    <button key={m.id} onClick={() => {
                      setExtractedTasks(prev => prev.map(t => t.id === openAssignDropdown ? { ...t, assignee: m.name } : t));
                      setOpenAssignDropdown(null);
                      toast.success(`Tâche assignée à ${m.name}`);
                    }} className={`flex items-center gap-3 w-full rounded-xl px-3 py-2.5 text-xs transition-colors ${isSelected ? "bg-primary/10 text-primary" : "hover:bg-muted/50"}`}>
                      <div className={`h-8 w-8 rounded-full ${m.color} flex items-center justify-center text-[10px] font-bold text-white`}>{m.initials}</div>
                      <span className="font-medium">{m.name}</span>
                      {isSelected && <CheckIcon className="h-4 w-4 ml-auto text-primary" />}
                    </button>
                  );
                })}
              </div>
              <div className="border-t px-5 py-3">
                <Button variant="outline" size="sm" className="w-full text-xs" onClick={() => setOpenAssignDropdown(null)}>Fermer</Button>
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
                  <FolderInputIcon className="h-4 w-4 text-amber-500" /> Déplacer vers un dossier
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {history.find(t => t.id === movingTranscription)?.subject || "Transcription sans sujet"}
                </p>
              </div>
              <div className="px-3 pb-2 space-y-0.5">
                {/* Sans dossier option */}
                <button onClick={() => {
                  setHistory(prev => prev.map(t => t.id === movingTranscription ? { ...t, folderId: undefined } : t));
                  toast.success("Transcription retirée du dossier");
                  setMovingTranscription(null);
                }} className={`flex items-center gap-3 w-full rounded-xl px-3 py-2.5 text-xs transition-colors hover:bg-muted/50 ${!history.find(t => t.id === movingTranscription)?.folderId ? "bg-primary/5 text-primary" : ""}`}>
                  <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-sm">📄</div>
                  <div className="flex-1 text-left">
                    <span className="font-medium">Sans dossier</span>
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
                      toast.success(`Déplacé vers "${f.name}"`);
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
                <Button variant="outline" size="sm" className="w-full text-xs" onClick={() => setMovingTranscription(null)}>Fermer</Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
