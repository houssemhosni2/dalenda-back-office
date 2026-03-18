"use client";

import React, { useState, useRef, useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
  EyeIcon,
  EyeOffIcon,
  RefreshCwIcon,
  PlusIcon,
  CopyIcon,
  BrainIcon,
  UploadIcon,
  FileTextIcon,
  FileIcon,
  Trash2Icon,
  CheckCircle2Icon,
  AlertCircleIcon,
  LoaderIcon,
  DatabaseIcon,
  FileSpreadsheetIcon,
  FileJsonIcon,
  SparklesIcon,
  XIcon,
  ZapIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

// --- Data ---

interface ApiKey {
  id: string;
  label: string;
  key: string;
  date: string;
}

interface McpApp {
  name: string;
  permissions: { label: string; color: string }[];
}

const apiKeys: ApiKey[] = [
  { id: "prod", label: "Production", key: "jaid_pk_****a3f7", date: "2025-11-02" },
  { id: "dev", label: "Dev", key: "jaid_pk_****d912", date: "2026-01-15" }
];

const mcpApps: McpApp[] = [
  {
    name: "Google Drive",
    permissions: [
      { label: "Lecture", color: "text-primary" },
      { label: "Écriture", color: "text-primary" }
    ]
  },
  {
    name: "Slack",
    permissions: [{ label: "Lecture", color: "text-primary" }]
  },
  {
    name: "Notion",
    permissions: [
      { label: "Lecture", color: "text-primary" },
      { label: "Écriture", color: "text-primary" },
      { label: "Suppression", color: "text-red-500" }
    ]
  },
  {
    name: "Gmail",
    permissions: [
      { label: "Lecture", color: "text-primary" },
      { label: "Envoi", color: "text-primary" }
    ]
  }
];

// --- Import Memory Data ---

interface MemoryFile {
  id: string;
  name: string;
  type: "pdf" | "txt" | "csv" | "json" | "md" | "docx";
  size: string;
  status: "indexed" | "processing" | "error";
  date: string;
  tokens: number;
}

const fileTypeIcons: Record<string, React.ElementType> = {
  pdf: FileTextIcon,
  txt: FileIcon,
  csv: FileSpreadsheetIcon,
  json: FileJsonIcon,
  md: FileTextIcon,
  docx: FileTextIcon,
};

const fileTypeColors: Record<string, string> = {
  pdf: "bg-red-100 text-red-600 dark:bg-red-950/30 dark:text-red-400",
  txt: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
  csv: "bg-green-100 text-green-600 dark:bg-green-950/30 dark:text-green-400",
  json: "bg-yellow-100 text-yellow-600 dark:bg-yellow-950/30 dark:text-yellow-400",
  md: "bg-blue-100 text-blue-600 dark:bg-blue-950/30 dark:text-blue-400",
  docx: "bg-indigo-100 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400",
};

const initialMemoryFiles: MemoryFile[] = [
  {
    id: "1",
    name: "guide-produit-jaido.pdf",
    type: "pdf",
    size: "2.4 MB",
    status: "indexed",
    date: "2026-02-15",
    tokens: 12450,
  },
  {
    id: "2",
    name: "faq-clients.md",
    type: "md",
    size: "156 KB",
    status: "indexed",
    date: "2026-02-20",
    tokens: 3200,
  },
  {
    id: "3",
    name: "base-connaissances.json",
    type: "json",
    size: "890 KB",
    status: "indexed",
    date: "2026-03-01",
    tokens: 8740,
  },
  {
    id: "4",
    name: "rapport-analytics-q1.csv",
    type: "csv",
    size: "1.2 MB",
    status: "processing",
    date: "2026-03-10",
    tokens: 0,
  },
];

const MEMORY_CAPACITY_USED = 24.8; // MB
const MEMORY_CAPACITY_TOTAL = 100; // MB
const TOTAL_TOKENS_INDEXED = 24390;

const PASSWORD_MAX_DAYS = 90;
const PASSWORD_REMAINING_DAYS = 47;

// --- Upload phase config ---

type UploadPhase = "idle" | "uploading" | "analyzing" | "indexing" | "success";

interface UploadState {
  phase: UploadPhase;
  fileName: string;
  progress: number;
  tokens: number;
  size: string;
  fileId: string;
}

const phaseConfig: Record<Exclude<UploadPhase, "idle">, { label: string; sublabel: string; Icon: React.ElementType; color: string; bg: string }> = {
  uploading: { label: "Chargement du fichier...", sublabel: "Transfert en cours", Icon: UploadIcon, color: "text-blue-500", bg: "bg-blue-500" },
  analyzing: { label: "Analyse par l'IA...", sublabel: "Extraction du contenu sémantique", Icon: SparklesIcon, color: "text-violet-500", bg: "bg-violet-500" },
  indexing: { label: "Indexation vectorielle...", sublabel: "Création des embeddings", Icon: DatabaseIcon, color: "text-amber-500", bg: "bg-amber-500" },
  success: { label: "Importé avec succès !", sublabel: "Votre AI est maintenant enrichie", Icon: CheckCircle2Icon, color: "text-green-500", bg: "bg-green-500" },
};

// --- Import Memory Component ---

function ImportMemorySection() {
  const { t } = useTranslation();
  const [files, setFiles] = useState<MemoryFile[]>(initialMemoryFiles);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadState, setUploadState] = useState<UploadState | null>(null);
  const [newlyIndexedId, setNewlyIndexedId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const successTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const totalTokens = files.filter((f) => f.status === "indexed").reduce((acc, f) => acc + f.tokens, 0);
  const usedMB = files.reduce((acc, f) => {
    const num = parseFloat(f.size);
    return acc + (f.size.includes("MB") ? num : num / 1024);
  }, 0);
  const capacityPercent = Math.round((usedMB / MEMORY_CAPACITY_TOTAL) * 100);

  // Clear newly indexed highlight after animation
  useEffect(() => {
    if (newlyIndexedId) {
      const t = setTimeout(() => setNewlyIndexedId(null), 3000);
      return () => clearTimeout(t);
    }
  }, [newlyIndexedId]);

  const getFileIcon = (type: string) => fileTypeIcons[type] || FileIcon;

  const getStatusBadge = (status: MemoryFile["status"], fileId: string) => {
    const isNew = fileId === newlyIndexedId;
    switch (status) {
      case "indexed":
        return (
          <Badge
            variant="outline"
            className={`gap-1 transition-all duration-500 ${
              isNew
                ? "border-green-400 bg-green-100 text-green-700 scale-105 dark:bg-green-900/40 dark:text-green-300"
                : "text-green-600 border-green-200 bg-green-50 dark:bg-green-950/20"
            }`}
          >
            <CheckCircle2Icon className={`size-3 ${isNew ? "animate-bounce" : ""}`} />
            {t("settings_security.indexed")}
          </Badge>
        );
      case "processing":
        return (
          <Badge variant="outline" className="gap-1 text-yellow-600 border-yellow-200 bg-yellow-50 dark:bg-yellow-950/20">
            <LoaderIcon className="size-3 animate-spin" />
            {t("settings_security.processing")}
          </Badge>
        );
      case "error":
        return (
          <Badge variant="outline" className="gap-1 text-red-600 border-red-200 bg-red-50 dark:bg-red-950/20">
            <AlertCircleIcon className="size-3" />
            {t("settings_security.error")}
          </Badge>
        );
    }
  };

  const simulateUpload = useCallback((fileName: string) => {
    const ext = fileName.split(".").pop()?.toLowerCase() || "txt";
    const validTypes = ["pdf", "txt", "csv", "json", "md", "docx"];
    const type = validTypes.includes(ext) ? ext : "txt";
    const fileSize = `${(Math.random() * 3 + 0.1).toFixed(1)} MB`;
    const finalTokens = Math.floor(Math.random() * 15000 + 1000);
    const fileId = Date.now().toString();

    const newFile: MemoryFile = {
      id: fileId,
      name: fileName,
      type: type as MemoryFile["type"],
      size: fileSize,
      status: "processing",
      date: new Date().toISOString().split("T")[0],
      tokens: 0,
    };

    setFiles((prev) => [newFile, ...prev]);
    setUploadState({ phase: "uploading", fileName, progress: 0, tokens: 0, size: fileSize, fileId });

    // Phase 1: uploading 0→35% (0–700ms)
    let prog = 0;
    const tick1 = setInterval(() => {
      prog += 5;
      setUploadState((prev) => prev ? { ...prev, progress: Math.min(prog, 35) } : prev);
      if (prog >= 35) clearInterval(tick1);
    }, 100);

    // Phase 2: analyzing 35→70% (700–1800ms)
    setTimeout(() => {
      setUploadState((prev) => prev ? { ...prev, phase: "analyzing", progress: 35 } : prev);
      let p = 35;
      const tick2 = setInterval(() => {
        p += 3;
        setUploadState((prev) => prev ? { ...prev, progress: Math.min(p, 70) } : prev);
        if (p >= 70) clearInterval(tick2);
      }, 100);
    }, 750);

    // Phase 3: indexing 70→95% (1800–2700ms)
    setTimeout(() => {
      setUploadState((prev) => prev ? { ...prev, phase: "indexing", progress: 70 } : prev);
      let p = 70;
      const tick3 = setInterval(() => {
        p += 4;
        setUploadState((prev) => prev ? { ...prev, progress: Math.min(p, 95) } : prev);
        if (p >= 95) clearInterval(tick3);
      }, 100);
    }, 1850);

    // Phase 4: success 95→100% (2700–3000ms)
    setTimeout(() => {
      setUploadState((prev) => prev ? { ...prev, phase: "success", progress: 100, tokens: finalTokens } : prev);
      setFiles((prev) =>
        prev.map((f) =>
          f.id === fileId ? { ...f, status: "indexed" as const, tokens: finalTokens } : f
        )
      );
      setNewlyIndexedId(fileId);

      // Auto-dismiss success panel after 4s
      successTimerRef.current = setTimeout(() => {
        setUploadState(null);
      }, 4000);
    }, 2800);
  }, []);

  const dismissSuccess = () => {
    if (successTimerRef.current) clearTimeout(successTimerRef.current);
    setUploadState(null);
  };

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      if (uploadState && uploadState.phase !== "success") return;
      const droppedFiles = Array.from(e.dataTransfer.files);
      if (droppedFiles[0]) simulateUpload(droppedFiles[0].name);
    },
    [simulateUpload, uploadState]
  );

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    if (selected[0]) simulateUpload(selected[0].name);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleDelete = (id: string, name: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
    toast.success(`"${name}" ${t("settings_security.removed_from_memory")}`);
  };

  const isUploading = uploadState !== null && uploadState.phase !== "success";
  const currentPhase = uploadState?.phase ?? "idle";

  return (
    <Card className="overflow-hidden">
      {/* Top accent line */}
      <div className="h-0.5 w-full bg-gradient-to-r from-primary via-violet-500 to-blue-500" />
      <CardContent className="py-5 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BrainIcon className="size-5 text-primary" />
            <h4 className="font-semibold text-sm">{t("settings_security.import_memory")}</h4>
          </div>
          <Badge variant="secondary" className="text-xs">
            {files.filter((f) => f.status === "indexed").length} {t("settings_security.files_indexed")}
          </Badge>
        </div>

        <p className="text-muted-foreground text-sm">
          {t("settings_security.import_memory_desc")}
        </p>

        {/* Capacity bar */}
        <div className="space-y-2 rounded-lg bg-muted/40 p-3">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <DatabaseIcon className="size-3.5" />
              <span>{t("settings_security.memory_used")}</span>
            </div>
            <span className="font-medium">{usedMB.toFixed(1)} MB / {MEMORY_CAPACITY_TOTAL} MB</span>
          </div>
          <Progress value={capacityPercent} className="h-1.5" />
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{totalTokens.toLocaleString()} {t("settings_security.tokens_indexed")}</span>
            <span>{capacityPercent}% {t("settings_security.used")}</span>
          </div>
        </div>

        {/* ─── Upload Zone / Progress / Success ─── */}
        {uploadState === null ? (
          /* Normal drop zone */
          <div
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`relative cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition-all duration-200 ${
              isDragging
                ? "border-primary bg-primary/5 scale-[1.01]"
                : "border-muted-foreground/20 hover:border-primary/50 hover:bg-muted/30"
            }`}
          >
            <input ref={fileInputRef} type="file" accept=".pdf,.txt,.csv,.json,.md,.docx" onChange={handleFileInput} className="hidden" />
            <div className="flex flex-col items-center gap-3">
              <div className={`flex h-12 w-12 items-center justify-center rounded-full transition-colors ${isDragging ? "bg-primary/20" : "bg-muted"}`}>
                <UploadIcon className={`size-6 transition-colors ${isDragging ? "text-primary" : "text-muted-foreground"}`} />
              </div>
              <div>
                <p className="text-sm font-medium">{isDragging ? t("settings_security.drop_here") : t("settings_security.drag_drop")}</p>
                <p className="mt-1 text-xs text-muted-foreground">{t("settings_security.drag_drop_desc")}</p>
              </div>
            </div>
          </div>
        ) : uploadState.phase !== "success" ? (
          /* ─── Upload Progress Panel ─── */
          <div className="overflow-hidden rounded-xl border border-border/60 bg-card">
            {/* Animated top bar */}
            <div className="h-1 w-full bg-muted overflow-hidden">
              <div
                className={`h-full transition-all duration-700 ease-out ${phaseConfig[currentPhase as Exclude<UploadPhase, "idle" | "success">]?.bg ?? "bg-primary"}`}
                style={{ width: `${uploadState.progress}%` }}
              />
            </div>

            <div className="p-5 space-y-4">
              {/* File info */}
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                  <FileTextIcon className="size-5 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{uploadState.fileName}</p>
                  <p className="text-xs text-muted-foreground">{uploadState.size}</p>
                </div>
                <span className="font-mono text-sm font-bold text-primary">{uploadState.progress}%</span>
              </div>

              {/* Step indicators */}
              <div className="flex items-center gap-1">
                {(["uploading", "analyzing", "indexing"] as const).map((phase, i) => {
                  const phaseOrder = { uploading: 0, analyzing: 1, indexing: 2 };
                  const currentOrder = phaseOrder[currentPhase as keyof typeof phaseOrder] ?? -1;
                  const isDone = currentOrder > i;
                  const isActive = currentOrder === i;
                  const cfg = phaseConfig[phase];
                  return (
                    <React.Fragment key={phase}>
                      <div className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-medium transition-all duration-300 ${
                        isDone ? "bg-green-50 text-green-600 dark:bg-green-950/30" :
                        isActive ? `${cfg.bg.replace("bg-", "bg-").replace("500", "50")} ${cfg.color} dark:bg-opacity-20` :
                        "text-muted-foreground/40"
                      }`}>
                        {isDone ? (
                          <CheckCircle2Icon className="size-3 text-green-500" />
                        ) : isActive ? (
                          <cfg.Icon className="size-3 animate-pulse" />
                        ) : (
                          <cfg.Icon className="size-3" />
                        )}
                        {phase === "uploading" ? "Chargement" : phase === "analyzing" ? "Analyse IA" : "Indexation"}
                      </div>
                      {i < 2 && <div className={`h-px flex-1 transition-colors duration-500 ${currentOrder > i ? "bg-green-300 dark:bg-green-700" : "bg-border/40"}`} />}
                    </React.Fragment>
                  );
                })}
              </div>

              {/* Current phase label */}
              {currentPhase !== "idle" && currentPhase !== "success" && (
                <div className="flex items-center gap-2">
                  {React.createElement(phaseConfig[currentPhase as Exclude<UploadPhase, "idle" | "success">].Icon, {
                    className: `size-4 ${phaseConfig[currentPhase as Exclude<UploadPhase, "idle" | "success">].color} animate-pulse`
                  })}
                  <div>
                    <p className={`text-xs font-semibold ${phaseConfig[currentPhase as Exclude<UploadPhase, "idle" | "success">].color}`}>
                      {phaseConfig[currentPhase as Exclude<UploadPhase, "idle" | "success">].label}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {phaseConfig[currentPhase as Exclude<UploadPhase, "idle" | "success">].sublabel}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* ─── Success Panel ─── */
          <div className="relative overflow-hidden rounded-xl border border-green-200/60 bg-gradient-to-br from-green-50 to-emerald-50 dark:border-green-800/40 dark:from-green-950/30 dark:to-emerald-950/20 animate-in fade-in slide-in-from-bottom-2 duration-300">
            {/* Dismiss button */}
            <button
              onClick={dismissSuccess}
              className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full text-green-600/60 hover:bg-green-100 hover:text-green-700 dark:hover:bg-green-900/40 transition-colors"
            >
              <XIcon className="size-3.5" />
            </button>

            {/* Auto-dismiss progress line */}
            <div className="h-0.5 w-full bg-green-200/60 dark:bg-green-800/40">
              <div className="h-full bg-green-500 animate-[shrink_4s_linear_forwards]" style={{ animationFillMode: "forwards" }}
                ref={(el) => {
                  if (el) {
                    el.style.animation = "none";
                    void el.offsetWidth;
                    el.style.animation = "shrink 4s linear forwards";
                  }
                }}
              />
            </div>

            <div className="p-5">
              <div className="flex items-start gap-4">
                {/* Animated checkmark */}
                <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
                  <div className="absolute inset-0 rounded-full bg-green-500/20 animate-ping" style={{ animationDuration: "1.5s", animationIterationCount: 2 }} />
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-500 shadow-lg shadow-green-500/30">
                    <CheckCircle2Icon className="size-6 text-white" />
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <p className="font-bold text-green-800 dark:text-green-300">{t("settings_security.import_success")}</p>
                  <p className="mt-0.5 text-sm text-green-700/80 dark:text-green-400 truncate font-medium">{uploadState.fileName}</p>

                  {/* Stats grid */}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {[
                      { icon: DatabaseIcon, label: uploadState.size, color: "text-blue-600 dark:text-blue-400", bg: "bg-blue-50 dark:bg-blue-950/40" },
                      { icon: ZapIcon, label: `${uploadState.tokens.toLocaleString()} tokens`, color: "text-violet-600 dark:text-violet-400", bg: "bg-violet-50 dark:bg-violet-950/40" },
                      { icon: BrainIcon, label: "Prêt à l'utilisation", color: "text-green-600 dark:text-green-400", bg: "bg-green-100/80 dark:bg-green-900/30" },
                    ].map((stat) => (
                      <div key={stat.label} className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${stat.bg} ${stat.color}`}>
                        <stat.icon className="size-3 shrink-0" />
                        {stat.label}
                      </div>
                    ))}
                  </div>

                  <p className="mt-2.5 text-xs text-green-700/70 dark:text-green-500">
                    {t("settings_security.ai_enriched")}
                  </p>
                </div>
              </div>

              {/* Add another file */}
              <button
                onClick={() => { dismissSuccess(); fileInputRef.current?.click(); }}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-green-200/80 bg-white/60 py-2 text-xs font-medium text-green-700 transition-colors hover:bg-white dark:border-green-800/40 dark:bg-green-900/20 dark:text-green-400 dark:hover:bg-green-900/40"
              >
                <UploadIcon className="size-3.5" />
                {t("settings_security.import_another")}
              </button>
            </div>
          </div>
        )}

        <input ref={fileInputRef} type="file" accept=".pdf,.txt,.csv,.json,.md,.docx" onChange={handleFileInput} className="hidden" />

        {/* Files list */}
        {files.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("settings_security.imported_files")}</p>
              {isUploading && (
                <div className="flex items-center gap-1.5 text-xs text-primary">
                  <LoaderIcon className="size-3 animate-spin" />
                  {t("settings_security.indexing_progress")}
                </div>
              )}
            </div>
            <div className="divide-y rounded-lg border overflow-hidden">
              {files.map((file) => {
                const TypeIcon = getFileIcon(file.type);
                const colorClass = fileTypeColors[file.type] || "bg-gray-100 text-gray-600";
                const isNew = file.id === newlyIndexedId;
                return (
                  <div
                    key={file.id}
                    className={`flex items-center gap-3 px-3 py-3 group transition-all duration-500 ${
                      isNew ? "bg-green-50/60 dark:bg-green-950/20" : "hover:bg-muted/30"
                    }`}
                  >
                    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-transform duration-300 ${isNew ? "scale-110" : ""} ${colorClass}`}>
                      <TypeIcon className="size-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{file.name}</p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>{file.size}</span>
                        <span>·</span>
                        <span>{file.date}</span>
                        {file.tokens > 0 && (
                          <>
                            <span>·</span>
                            <span className={isNew ? "text-green-600 font-medium dark:text-green-400" : ""}>{file.tokens.toLocaleString()} tokens</span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {getStatusBadge(file.status, file.id)}
                      <button
                        onClick={() => handleDelete(file.id, file.name)}
                        className="rounded-md p-1.5 text-muted-foreground opacity-0 group-hover:opacity-100 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/20 transition-all"
                      >
                        <Trash2Icon className="size-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Info footer */}
        <div className="flex items-start gap-3 rounded-lg bg-muted/40 p-3">
          <BrainIcon className="size-4 shrink-0 text-primary mt-0.5" />
          <div className="text-xs text-muted-foreground">
            <p className="font-medium text-foreground">{t("settings_security.how_it_works")}</p>
            <p className="mt-1">
              {t("settings_security.how_it_works_desc")}
            </p>
          </div>
        </div>
      </CardContent>

      {/* CSS for the shrink animation */}
      <style>{`
        @keyframes shrink {
          from { width: 100%; }
          to { width: 0%; }
        }
      `}</style>
    </Card>
  );
}

export default function Page() {
  const { t } = useTranslation();
  const [showPassword, setShowPassword] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [twoFaEnabled, setTwoFaEnabled] = useState(true);

  const passwordProgress = ((PASSWORD_MAX_DAYS - PASSWORD_REMAINING_DAYS) / PASSWORD_MAX_DAYS) * 100;

  function handleGeneratePassword() {
    const chars = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%";
    const generated = Array.from({ length: 16 }, () =>
      chars[Math.floor(Math.random() * chars.length)]
    ).join("");
    setNewPassword(generated);
    toast.success(t("settings_security.password_generated"));
  }

  function handleChangePassword() {
    if (!newPassword) return;
    toast.success(t("settings_security.password_changed"));
    setNewPassword("");
  }

  function handleCopyKey(key: string) {
    navigator.clipboard.writeText(key);
    toast.success(t("settings_security.key_copied"));
  }

  function handleGenerateKey() {
    toast.success(t("settings_security.new_api_key"));
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">{t("settings_security.title")}</h3>
        <p className="text-muted-foreground text-sm">
          {t("settings_security.subtitle")}
        </p>
      </div>

      {/* Mot de passe */}
      <Card>
        <CardContent className="py-5 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-sm">{t("settings_security.password")}</h4>
            <div className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-green-500" />
              <span className="text-sm font-medium text-green-600">
                {PASSWORD_REMAINING_DAYS} {t("settings_security.days_remaining")}
              </span>
            </div>
          </div>

          <Progress value={passwordProgress} className="h-1.5" />

          <p className="text-muted-foreground text-sm">
            {t("settings_security.password_expires")}
          </p>

          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <Input
                type={showPassword ? "text" : "password"}
                placeholder={t("settings_security.new_password")}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                {showPassword ? (
                  <EyeOffIcon className="size-4" />
                ) : (
                  <EyeIcon className="size-4" />
                )}
              </button>
            </div>
            <Button variant="outline" onClick={handleGeneratePassword}>
              <RefreshCwIcon className="size-4" />
              {t("settings_security.generate")}
            </Button>
            <Button onClick={handleChangePassword}>
              {t("settings_security.edit")}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Authentification 2FA */}
      <Card>
        <CardContent className="flex items-center justify-between py-4">
          <div>
            <p className="text-sm font-semibold">{t("settings_security.two_fa")}</p>
            <p className="text-muted-foreground text-sm">
              {t("settings_security.two_fa_desc")}
            </p>
          </div>
          <Switch
            checked={twoFaEnabled}
            onCheckedChange={setTwoFaEnabled}
          />
        </CardContent>
      </Card>

      {/* Clés API */}
      <Card>
        <CardContent className="py-5 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-sm">{t("settings_security.api_keys")}</h4>
            <Button variant="outline" size="sm" onClick={handleGenerateKey}>
              <PlusIcon className="size-4" />
              {t("settings_security.generate")}
            </Button>
          </div>

          <div>
            {apiKeys.map((apiKey) => (
              <div
                key={apiKey.id}
                className="flex items-center justify-between border-t px-2 py-3 first:border-t-0">
                <span className="text-sm font-medium w-28">{apiKey.label}</span>
                <span className="text-sm text-muted-foreground font-mono">
                  {apiKey.key}
                </span>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => handleCopyKey(apiKey.key)}
                    className="text-muted-foreground hover:text-foreground transition-colors">
                    <CopyIcon className="size-4" />
                  </button>
                  <span className="text-sm text-muted-foreground">
                    {apiKey.date}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Import Memory */}
      <ImportMemorySection />

      {/* Applications MCP connectées */}
      <Card>
        <CardContent className="py-5 space-y-4">
          <h4 className="font-semibold text-sm">{t("settings_security.mcp_apps")}</h4>

          <div>
            {mcpApps.map((app) => (
              <div
                key={app.name}
                className="flex items-center justify-between border-t px-2 py-3 first:border-t-0">
                <span className="text-sm font-medium">{app.name}</span>
                <div className="flex items-center gap-2">
                  {app.permissions.map((perm) => (
                    <Badge
                      key={perm.label}
                      variant="outline"
                      className={`rounded-md text-xs ${perm.color}`}>
                      {perm.label}
                    </Badge>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
