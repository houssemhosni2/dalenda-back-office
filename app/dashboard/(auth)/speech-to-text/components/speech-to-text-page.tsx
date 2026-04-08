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

// ─── Types ────────────────────────────────────────────────────────────────────

interface Folder {
  id: string;
  name: string;
  description: string;
  color: string;
  icon: string;
  count: number;
}

interface Highlight {
  time: number;
  text: string;
}

interface ExtractedTask {
  id: string;
  text: string;
  done: boolean;
}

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

function MicButton({ isRecording, onClick }: { isRecording: boolean; onClick: () => void }) {
  return (
    <div className="relative">
      {isRecording && (
        <>
          <motion.div animate={{ scale: [1, 1.8], opacity: [0.3, 0] }} transition={{ duration: 1.5, repeat: Infinity }} className="absolute inset-0 rounded-full bg-violet-500" />
          <motion.div animate={{ scale: [1, 2.2], opacity: [0.2, 0] }} transition={{ duration: 1.5, repeat: Infinity, delay: 0.3 }} className="absolute inset-0 rounded-full bg-pink-500" />
        </>
      )}
      <motion.button onClick={onClick} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
        className={`relative z-10 flex h-24 w-24 items-center justify-center rounded-full shadow-2xl transition-all ${isRecording ? "bg-gradient-to-br from-red-500 to-red-600 shadow-red-500/30" : "bg-gradient-to-br from-violet-500 to-purple-600 shadow-violet-500/30"}`}>
        {isRecording ? <SquareIcon className="h-8 w-8 text-white" /> : <MicIcon className="h-10 w-10 text-white" />}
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
  { id: "f1", name: "Entretiens", description: "Entretiens d'embauche et évaluations de candidats. L'IA doit extraire : profil du candidat, compétences, points forts/faibles, décision.", color: "bg-blue-500", icon: "👤", count: 2 },
  { id: "f2", name: "Réunions", description: "Réunions d'équipe et de projet. L'IA doit extraire : sujets abordés, décisions prises, actions à suivre, responsables.", color: "bg-violet-500", icon: "👥", count: 3 },
  { id: "f3", name: "Cours & Formations", description: "Notes de cours et sessions de formation. L'IA doit extraire : concepts clés, définitions, exemples, points à retenir.", color: "bg-amber-500", icon: "📚", count: 1 },
  { id: "f4", name: "Commercial", description: "Appels clients et négociations. L'IA doit extraire : besoins du client, objections, propositions, prochaines étapes, montant.", color: "bg-emerald-500", icon: "💼", count: 1 },
];

const mockHistory: Transcription[] = [
  { id: "t1", text: "Planifier une réunion avec l'équipe marketing pour discuter de la stratégie Q2. Inviter Sofia, Karim et Nadia.", language: "fr", duration: "0:24", date: "Aujourd'hui, 14h32", source: "mic", highlights: [{ time: 8, text: "stratégie Q2" }], folderId: "f2", subject: "Réunion stratégie marketing Q2" },
  { id: "t2", text: "Meeting notes: discussed Q4 revenue targets, action items include updating the sales pipeline.", language: "en", duration: "1:12", date: "Aujourd'hui, 11h15", source: "mic", folderId: "f2", subject: "Q4 Revenue Planning" },
  { id: "t3", text: "Résumé de la réunion du 5 avril. Budget marketing, recrutement, campagne email. Décision : augmenter le budget de 20%.", language: "fr", duration: "3:45", date: "Hier, 16h00", source: "file", fileName: "reunion-050426.mp3", folderId: "f2", subject: "Réunion budget et recrutement" },
  { id: "t4", text: "Entretien avec Marc Dupont pour le poste de développeur front-end React. 3 ans d'expérience, portfolio solide.", language: "fr", duration: "12:30", date: "Hier, 14h00", source: "mic", folderId: "f1", subject: "Entretien Marc Dupont — Dev Front-end" },
  { id: "t5", text: "Entretien avec Claire Lefèvre pour le poste de UX Designer. Expertise Figma, expérience startup.", language: "fr", duration: "15:00", date: "Hier, 10h00", source: "mic", folderId: "f1", subject: "Entretien Claire Lefèvre — UX Designer" },
  { id: "t6", text: "Cours sur les architectures microservices. Docker, Kubernetes, API Gateway, service mesh.", language: "fr", duration: "45:00", date: "Il y a 2 jours", source: "file", fileName: "cours-microservices.mp3", folderId: "f3", subject: "Formation Microservices — Module 3" },
  { id: "t7", text: "Appel avec DataFlow. Besoin d'un plan Enterprise. Budget 50K annuel. Décision attendue vendredi.", language: "fr", duration: "8:20", date: "Il y a 2 jours", source: "mic", folderId: "f4", subject: "Appel prospect DataFlow — Enterprise" },
];

// ═══════════════════════════════════════════════════════════════════════════════
//  MAIN PAGE
// ═══════════════════════════════════════════════════════════════════════════════

export function SpeechToTextPage() {
  const [activeTab, setActiveTab] = useState<"record" | "upload" | "history">("record");
  const [isRecording, setIsRecording] = useState(false);
  const [language, setLanguage] = useState("fr");
  const [transcriptionText, setTranscriptionText] = useState("");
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
    phraseIndex.current = 0;
    setRecordingSeconds(0);

    timerRef.current = setInterval(() => setRecordingSeconds(s => s + 1), 1000);

    intervalRef.current = setInterval(() => {
      if (phraseIndex.current < simulatedPhrases.length) {
        setTranscriptionText(prev => prev + simulatedPhrases[phraseIndex.current]);
        phraseIndex.current++;
      } else {
        if (intervalRef.current) clearInterval(intervalRef.current);
      }
    }, 900);
  }, []);

  const stopRecording = useCallback(() => {
    setIsRecording(false);
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (timerRef.current) clearInterval(timerRef.current);
    const finalText = transcriptionText.trim() || simulatedPhrases.join("");
    setTranscriptionText(finalText);

    if (finalText) {
      const newT: Transcription = {
        id: `t-${Date.now()}`, text: finalText, language, duration: `${Math.floor(recordingSeconds / 60)}:${String(recordingSeconds % 60).padStart(2, "0")}`,
        date: "Maintenant", source: "mic", highlights: highlights.length > 0 ? highlights : undefined,
        folderId: selectedFolderId || undefined, subject: subject.trim() || undefined,
      };
      setHistory(prev => [newT, ...prev]);
      if (selectedFolderId) {
        setFolders(prev => prev.map(f => f.id === selectedFolderId ? { ...f, count: f.count + 1 } : f));
      }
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

  const handleFileUpload = useCallback(() => {
    setUploadFile("reunion-recording.mp3");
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
          const newT: Transcription = { id: `t-${Date.now()}`, text, language, duration: "5:32", date: "Maintenant", source: "file", fileName: "reunion-recording.mp3", folderId: selectedFolderId || undefined, subject: subject.trim() || undefined };
          setHistory(prev => [newT, ...prev]);
          toast.success("Transcription terminée");
          return 100;
        }
        return prev + 2;
      });
    }, 50);
  }, [language]);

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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-pink-500">
            <Volume2Icon className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Speech to Text</h1>
            <p className="text-sm text-muted-foreground">Transcription IA en direct — inspiré par Plaud Intelligence</p>
          </div>
        </div>
        <Select value={language} onValueChange={setLanguage}>
          <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="fr">Français</SelectItem>
            <SelectItem value="en">English</SelectItem>
            <SelectItem value="ar">العربية</SelectItem>
            <SelectItem value="es">Español</SelectItem>
            <SelectItem value="de">Deutsch</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Tabs */}
      <div className="border-b">
        <div className="flex gap-1">
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`relative flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors ${activeTab === tab.id ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
              <tab.icon className="h-4 w-4" />{tab.label}
              {tab.badge && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary/10 px-1.5 text-[10px] font-bold text-primary">{tab.badge}</span>}
              {activeTab === tab.id && <motion.div layoutId="stt-tab" className="absolute inset-x-0 -bottom-px h-0.5 bg-primary rounded-full" />}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={activeTab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>

          {/* ══ TAB: RECORD ════════════════════════════════════════════ */}
          {activeTab === "record" && (
            <div className="space-y-5">

              {/* ── Context: Subject + Folder (before recording) ── */}
              {!isRecording && !transcriptionText && (
                <Card className="border-border/50 border-violet-500/10 bg-violet-500/[0.02]">
                  <CardContent className="p-5 space-y-4">
                    <div className="flex items-center gap-2 mb-1">
                      <BrainCircuitIcon className="h-4 w-4 text-violet-500" />
                      <h3 className="text-sm font-semibold">Contexte pour l&apos;IA</h3>
                      <span className="text-[10px] text-muted-foreground ml-auto">Aide l&apos;IA à mieux comprendre et résumer</span>
                    </div>

                    {/* Subject */}
                    <div>
                      <label className="text-xs font-medium text-muted-foreground mb-1 block">Sujet de la transcription</label>
                      <Input value={subject} onChange={e => setSubject(e.target.value)}
                        placeholder="Ex: Entretien avec Marc Dupont pour le poste de développeur..."
                        className="text-sm" />
                      <p className="text-[10px] text-muted-foreground mt-1">Décrivez brièvement ce que vous allez enregistrer. L&apos;IA utilisera ce contexte pour un résumé plus pertinent.</p>
                    </div>

                    {/* Folder selector */}
                    <div>
                      <label className="text-xs font-medium text-muted-foreground mb-1 block">Dossier</label>
                      <div className="flex gap-2">
                        <Select value={selectedFolderId} onValueChange={setSelectedFolderId}>
                          <SelectTrigger className="flex-1"><SelectValue placeholder="Choisir un dossier (optionnel)" /></SelectTrigger>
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

                      {/* Selected folder description */}
                      {selectedFolderId && selectedFolderId !== "none" && (
                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                          className="mt-2 rounded-lg bg-muted/30 border border-border/50 p-3">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-base">{folders.find(f => f.id === selectedFolderId)?.icon}</span>
                            <span className="text-xs font-semibold">{folders.find(f => f.id === selectedFolderId)?.name}</span>
                          </div>
                          <p className="text-[10px] text-muted-foreground leading-relaxed">
                            {folders.find(f => f.id === selectedFolderId)?.description}
                          </p>
                        </motion.div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* New Folder Modal */}
              <AnimatePresence>
                {showNewFolder && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowNewFolder(false)}>
                    <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
                      onClick={e => e.stopPropagation()} className="w-full max-w-md rounded-2xl border bg-background shadow-2xl">
                      <div className="flex items-center justify-between border-b px-6 py-4">
                        <h2 className="font-semibold">Nouveau dossier</h2>
                        <Button variant="ghost" size="icon" onClick={() => setShowNewFolder(false)}><span className="text-lg">&times;</span></Button>
                      </div>
                      <div className="p-6 space-y-4">
                        <div>
                          <label className="text-xs font-medium text-muted-foreground">Nom du dossier *</label>
                          <Input value={newFolderName} onChange={e => setNewFolderName(e.target.value)} placeholder="Ex: Entretiens, Réunions client, Cours..." className="mt-1" />
                        </div>
                        <div>
                          <label className="text-xs font-medium text-muted-foreground">Description pour l&apos;IA</label>
                          <Textarea value={newFolderDesc} onChange={e => setNewFolderDesc(e.target.value)}
                            placeholder="Décrivez ce que ce dossier contient. L'IA utilisera cette description pour adapter ses résumés.&#10;&#10;Ex: Ce dossier contient des entretiens d'embauche. L'IA doit extraire le profil du candidat, ses compétences, points forts et faibles, et la décision finale."
                            className="mt-1" rows={4} />
                          <p className="text-[10px] text-muted-foreground mt-1">Plus la description est précise, meilleur sera le résumé IA.</p>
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
                          };
                          setFolders(prev => [...prev, newFolder]);
                          setSelectedFolderId(newFolder.id);
                          setNewFolderName("");
                          setNewFolderDesc("");
                          setShowNewFolder(false);
                          toast.success(`Dossier "${newFolder.name}" créé`);
                        }} className="gap-1"><CheckIcon className="h-4 w-4" /> Créer</Button>
                      </div>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Recording area */}
              <Card className="border-border/50">
                <CardContent className="p-8">
                  <div className="flex flex-col items-center">
                    <motion.p animate={{ opacity: isRecording ? [0.5, 1, 0.5] : 1 }} transition={isRecording ? { duration: 1.5, repeat: Infinity } : {}}
                      className={`text-sm font-medium mb-5 ${isRecording ? "text-red-500" : "text-muted-foreground"}`}>
                      {isRecording ? "Écoute en cours..." : "Cliquez sur le micro pour commencer"}
                    </motion.p>

                    <AudioVisualizer isActive={isRecording} />

                    <div className="flex items-center gap-6 mt-6">
                      {/* Highlight button */}
                      {isRecording && (
                        <motion.div initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }}>
                          <Button variant="outline" size="lg" className="gap-2 rounded-full border-amber-500/30 text-amber-600 hover:bg-amber-500/10 hover:border-amber-500/50" onClick={addHighlight}>
                            <HighlighterIcon className="h-5 w-5" />
                            <span className="hidden sm:inline">Marquer</span>
                          </Button>
                        </motion.div>
                      )}

                      <MicButton isRecording={isRecording} onClick={isRecording ? stopRecording : startRecording} />

                      {isRecording && (
                        <motion.div initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }}>
                          <div className="text-center">
                            <Timer isRunning={isRecording} />
                            {highlights.length > 0 && (
                              <p className="text-[10px] text-amber-500 mt-1 flex items-center gap-1 justify-center">
                                <StarIcon className="h-3 w-3" /> {highlights.length} marqué(s)
                              </p>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </div>

                    <div className="mt-4 flex items-center gap-1.5">
                      <GlobeIcon className="h-3 w-3 text-muted-foreground" />
                      <span className="text-[10px] text-muted-foreground">{language === "fr" ? "Français" : language === "en" ? "English" : language === "ar" ? "العربية" : language === "es" ? "Español" : "Deutsch"}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Highlights bar */}
              <AnimatePresence>
                {highlights.length > 0 && !isRecording && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
                    <Card className="border-amber-500/20 bg-amber-500/5">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <StarIcon className="h-4 w-4 text-amber-500" />
                          <h4 className="text-sm font-semibold text-amber-700 dark:text-amber-400">{highlights.length} moment(s) important(s)</h4>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {highlights.map((hl, i) => (
                            <Badge key={i} variant="outline" className="gap-1.5 border-amber-500/30 text-amber-700 dark:text-amber-400 text-[10px]">
                              <ClockIcon className="h-2.5 w-2.5" />
                              {Math.floor(hl.time / 60)}:{String(hl.time % 60).padStart(2, "0")}
                              — {hl.text.slice(0, 30)}{hl.text.length > 30 ? "..." : ""}
                            </Badge>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Transcription result */}
              {transcriptionText && (
                <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}>
                  <Card className="border-border/50">
                    <CardContent className="p-5">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-semibold flex items-center gap-2"><FileTextIcon className="h-4 w-4 text-violet-500" /> Transcription</h3>
                        {isRecording && <Badge className="bg-red-500/10 text-red-500 gap-1 text-[10px] animate-pulse"><div className="h-1.5 w-1.5 rounded-full bg-red-500" /> En direct</Badge>}
                      </div>

                      <Textarea value={transcriptionText} onChange={e => setTranscriptionText(e.target.value)}
                        className="min-h-[120px] text-sm leading-relaxed border-0 bg-muted/30 resize-y focus-visible:ring-0" />
                      <p className="text-[10px] text-muted-foreground mt-2">{transcriptionText.split(" ").filter(Boolean).length} mots · {transcriptionText.length} caractères</p>

                      {/* Actions — Row 1: Export */}
                      <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t">
                        <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8" onClick={handleCopy}><CopyIcon className="h-3 w-3" /> Copier</Button>
                        <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8" onClick={handleDownloadTxt}><DownloadIcon className="h-3 w-3" /> TXT</Button>
                        <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8" onClick={handleExportPDF}><DownloadIcon className="h-3 w-3" /> PDF</Button>
                        <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8" onClick={handleExportSRT}><DownloadIcon className="h-3 w-3" /> SRT</Button>
                      </div>

                      {/* Actions — Row 2: AI Actions */}
                      <div className="flex flex-wrap gap-2 mt-2">
                        <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8" onClick={() => setShowTemplates(!showTemplates)}>
                          <SparklesIcon className="h-3 w-3 text-violet-500" /> Résumer (IA) <ChevronDownIcon className={`h-3 w-3 transition-transform ${showTemplates ? "rotate-180" : ""}`} />
                        </Button>
                        <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8" onClick={extractTasks}>
                          <ListChecksIcon className="h-3 w-3 text-emerald-500" /> Extraire tâches
                        </Button>
                        <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8" onClick={() => toast.success("Traduction en cours...")}><GlobeIcon className="h-3 w-3 text-blue-500" /> Traduire</Button>
                        <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8" onClick={() => toast.success("Email envoyé")}><MailIcon className="h-3 w-3 text-emerald-500" /> Email</Button>
                        <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8" onClick={() => toast.success("Note créée")}><StickyNoteIcon className="h-3 w-3 text-amber-500" /> Note</Button>
                        <Button variant="outline" size="sm" className="gap-1.5 text-xs h-8" onClick={() => toast.success("Mind Map en cours...")}><NetworkIcon className="h-3 w-3 text-pink-500" /> Mind Map</Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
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
                          {extractedTasks.map((task, i) => (
                            <motion.div key={task.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}
                              className={`flex items-start gap-3 rounded-lg border bg-background p-3 ${task.done ? "opacity-50" : ""}`}>
                              <button onClick={() => setExtractedTasks(prev => prev.map(t => t.id === task.id ? { ...t, done: !t.done } : t))}
                                className={`flex h-5 w-5 items-center justify-center rounded-md border-2 flex-shrink-0 mt-0.5 transition-colors ${task.done ? "bg-emerald-500 border-emerald-500" : "border-muted-foreground/30"}`}>
                                {task.done && <CheckIcon className="h-3 w-3 text-white" />}
                              </button>
                              <p className={`text-xs leading-relaxed ${task.done ? "line-through text-muted-foreground" : ""}`}>{task.text}</p>
                            </motion.div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* ══ TAB: UPLOAD ════════════════════════════════════════════ */}
          {activeTab === "upload" && (
            <div className="space-y-5">
              <Card className="border-border/50 border-2 border-dashed">
                <CardContent className="p-12">
                  <div className="flex flex-col items-center text-center">
                    <motion.div animate={{ y: [0, -5, 0] }} transition={{ duration: 3, repeat: Infinity }}
                      className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/10 mb-4">
                      <UploadCloudIcon className="h-8 w-8 text-violet-500" />
                    </motion.div>
                    <h3 className="font-semibold mb-1">Glissez un fichier audio ici</h3>
                    <p className="text-xs text-muted-foreground mb-4">MP3, WAV, M4A, OGG, WEBM, FLAC, AAC — Max 100 Mo</p>
                    <Button variant="outline" className="gap-2" onClick={handleFileUpload}><FileAudioIcon className="h-4 w-4" /> Choisir un fichier</Button>
                  </div>
                </CardContent>
              </Card>

              {uploadFile && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  <Card className="border-border/50">
                    <CardContent className="p-5">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/10"><FileAudioIcon className="h-5 w-5 text-violet-500" /></div>
                        <div className="flex-1"><p className="text-sm font-medium">{uploadFile}</p><p className="text-[10px] text-muted-foreground">{isTranscribing ? "Transcription en cours..." : "Terminée"}</p></div>
                        {!isTranscribing && <CheckIcon className="h-5 w-5 text-emerald-500" />}
                      </div>
                      <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                        <motion.div initial={{ width: 0 }} animate={{ width: `${uploadProgress}%` }}
                          className={`h-full rounded-full ${uploadProgress >= 100 ? "bg-emerald-500" : "bg-gradient-to-r from-violet-500 to-pink-500"}`} />
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-1 text-right">{uploadProgress}%</p>
                    </CardContent>
                  </Card>
                </motion.div>
              )}

              {transcriptionText && !isTranscribing && (
                <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}>
                  <Card className="border-border/50">
                    <CardContent className="p-5">
                      <h3 className="text-sm font-semibold flex items-center gap-2 mb-3"><FileTextIcon className="h-4 w-4 text-violet-500" /> Transcription</h3>
                      <Textarea value={transcriptionText} onChange={e => setTranscriptionText(e.target.value)} className="min-h-[120px] text-sm leading-relaxed border-0 bg-muted/30 resize-y focus-visible:ring-0" />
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
                          {extractedTasks.map((task, i) => (
                            <div key={task.id} className={`flex items-start gap-3 rounded-lg border bg-background p-3 ${task.done ? "opacity-50" : ""}`}>
                              <button onClick={() => setExtractedTasks(prev => prev.map(t => t.id === task.id ? { ...t, done: !t.done } : t))}
                                className={`flex h-5 w-5 items-center justify-center rounded-md border-2 flex-shrink-0 mt-0.5 ${task.done ? "bg-emerald-500 border-emerald-500" : "border-muted-foreground/30"}`}>
                                {task.done && <CheckIcon className="h-3 w-3 text-white" />}
                              </button>
                              <p className={`text-xs ${task.done ? "line-through text-muted-foreground" : ""}`}>{task.text}</p>
                            </div>
                          ))}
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
                              </div>
                              <p className="text-xs text-foreground/70 leading-relaxed line-clamp-2">{t.text}</p>
                              <p className="text-[10px] text-muted-foreground mt-1.5">{t.date}</p>
                            </div>
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { navigator.clipboard.writeText(t.text); toast.success("Copié"); }}><CopyIcon className="h-3 w-3" /></Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setTranscriptionText(t.text); setSubject(t.subject || ""); setSelectedFolderId(t.folderId || ""); setActiveTab("record"); }}><SparklesIcon className="h-3 w-3 text-violet-500" /></Button>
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
    </div>
  );
}
