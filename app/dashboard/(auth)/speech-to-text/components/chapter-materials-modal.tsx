"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  UploadCloudIcon,
  FileTextIcon,
  FileSpreadsheetIcon,
  PresentationIcon,
  ImageIcon,
  FileAudioIcon,
  FileVideoIcon,
  FileIcon,
  CheckIcon,
  Trash2Icon,
  PaperclipIcon,
  GraduationCapIcon,
  ClipboardCheckIcon,
  PencilLineIcon,
  PackageIcon,
  PlusIcon,
  Share2Icon,
  UsersIcon,
  BookOpenIcon,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

// ─── Persistence ─────────────────────────────────────────────────────────────

const STORAGE_KEY = "jaido:stt:materials:v1";

export interface StoredMaterial {
  id: string;
  name: string;
  sizeBytes: number;
  ext: string;
  mime: string;
  category: MaterialCategory;
  addedISO: string;
}

type MaterialMap = Record<string, StoredMaterial[]>;

function readAll(): MaterialMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeAll(map: MaterialMap) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    /* ignore quota / serialization errors */
  }
}

export function readMaterials(targetId: string): StoredMaterial[] {
  const raw = readAll()[targetId] ?? [];
  // Migrate categories that were retired (schemas, audio, annales, …) so old
  // entries persisted before the simplification don't crash the renderer.
  return raw.map((m) => ({
    ...m,
    category: isKnownCategory(m.category) ? m.category : "autre",
  }));
}

export function countMaterials(targetId: string): number {
  return readMaterials(targetId).length;
}

function isKnownCategory(value: unknown): value is MaterialCategory {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(categoryConfig, value);
}

// ─── Categories ──────────────────────────────────────────────────────────────

export type MaterialCategory =
  | "cours"
  | "examen"
  | "exercices"
  | "notes"
  | "autre";

const categoryConfig: Record<
  MaterialCategory,
  { label: string; icon: React.ElementType; grad: string; chip: string }
> = {
  cours:     { label: "Cours",     icon: GraduationCapIcon,  grad: "from-violet-500 to-fuchsia-500", chip: "bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30" },
  examen:    { label: "Examen",    icon: ClipboardCheckIcon, grad: "from-amber-500 to-orange-500",   chip: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30" },
  exercices: { label: "Exercices", icon: PencilLineIcon,     grad: "from-emerald-500 to-teal-500",   chip: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30" },
  notes:     { label: "Notes",     icon: FileTextIcon,       grad: "from-blue-500 to-indigo-500",    chip: "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30" },
  autre:     { label: "Autre",     icon: PackageIcon,        grad: "from-slate-400 to-slate-600",    chip: "bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30" },
};

// ─── Format groups (for the suggestion strip) ────────────────────────────────

// 4 groupes essentiels — pour ne pas surcharger l'utilisateur.
// Chaque groupe accepte plus de formats que ceux affichés (cf. ACCEPTED).
const formatGroups = [
  { label: "Documents", icon: FileTextIcon,  color: "text-blue-500",   hint: "PDF, DOCX, PPTX…" },
  { label: "Images",    icon: ImageIcon,     color: "text-pink-500",   hint: "PNG, JPG, SVG…" },
  { label: "Audio",     icon: FileAudioIcon, color: "text-cyan-500",   hint: "MP3, WAV, M4A…" },
  { label: "Vidéo",     icon: FileVideoIcon, color: "text-violet-500", hint: "MP4, MOV, WEBM…" },
];

const ACCEPTED_EXTS = [
  // Documents (incl. présentations & tableaux pour rester permissif)
  "pdf", "doc", "docx", "odt", "rtf", "txt", "md",
  "ppt", "pptx", "odp", "key",
  "xls", "xlsx", "ods", "csv",
  // Images
  "png", "jpg", "jpeg", "webp", "gif", "svg", "heic",
  // Audio
  "mp3", "wav", "m4a", "ogg", "flac", "aac",
  // Vidéo
  "mp4", "webm", "mov", "avi", "mkv",
];

const ACCEPTED = ACCEPTED_EXTS.map((e) => `.${e}`).join(",");

const MAX_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getExt(name: string): string {
  const m = name.match(/\.([a-z0-9]+)$/i);
  return m ? m[1].toUpperCase() : "FILE";
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function iconForExt(ext: string): React.ElementType {
  const e = ext.toUpperCase();
  if (["PDF", "DOC", "DOCX", "ODT", "RTF", "TXT", "MD"].includes(e)) return FileTextIcon;
  if (["PPT", "PPTX", "ODP", "KEY"].includes(e)) return PresentationIcon;
  if (["XLS", "XLSX", "ODS", "CSV"].includes(e)) return FileSpreadsheetIcon;
  if (["PNG", "JPG", "JPEG", "WEBP", "GIF", "SVG", "HEIC"].includes(e)) return ImageIcon;
  if (["MP3", "WAV", "M4A", "OGG", "FLAC", "AAC"].includes(e)) return FileAudioIcon;
  if (["MP4", "WEBM", "MOV", "AVI", "MKV"].includes(e)) return FileVideoIcon;
  return FileIcon;
}

function colorForExt(ext: string): string {
  const e = ext.toUpperCase();
  if (e === "PDF") return "text-rose-500";
  if (["DOC", "DOCX", "ODT", "RTF", "TXT", "MD"].includes(e)) return "text-blue-500";
  if (["PPT", "PPTX", "ODP", "KEY"].includes(e)) return "text-orange-500";
  if (["XLS", "XLSX", "ODS", "CSV"].includes(e)) return "text-emerald-500";
  if (["PNG", "JPG", "JPEG", "WEBP", "GIF", "SVG", "HEIC"].includes(e)) return "text-pink-500";
  if (["MP3", "WAV", "M4A", "OGG", "FLAC", "AAC"].includes(e)) return "text-cyan-500";
  if (["MP4", "WEBM", "MOV", "AVI", "MKV"].includes(e)) return "text-violet-500";
  return "text-muted-foreground";
}

interface UploadingFile {
  tempId: string;
  file: File;
  progress: number;
  category: MaterialCategory;
}

// ═══════════════════════════════════════════════════════════════════════════════
//  MODAL
// ═══════════════════════════════════════════════════════════════════════════════

export interface ChapterMaterialsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Stable identifier — chapterId, examId, formationId, anything. */
  targetId: string;
  /** Display name shown in the header (e.g. chapter subject). */
  targetLabel?: string;
  /** Pre-select the category — defaults to "cours". */
  defaultCategory?: MaterialCategory;
  /** Optional callback fired whenever the materials list changes. */
  onChange?: (materials: StoredMaterial[]) => void;
}

export function ChapterMaterialsModal({
  open,
  onOpenChange,
  targetId,
  targetLabel,
  defaultCategory = "cours",
  onChange,
}: ChapterMaterialsModalProps) {
  const [materials, setMaterials] = useState<StoredMaterial[]>([]);
  const [uploading, setUploading] = useState<UploadingFile[]>([]);
  const [activeCategory, setActiveCategory] = useState<MaterialCategory>(defaultCategory);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Mirror the latest materials so async timers can read them without going
  // through a setState updater (which would trigger setState-during-render).
  const materialsRef = useRef<StoredMaterial[]>([]);
  useEffect(() => {
    materialsRef.current = materials;
  }, [materials]);

  // Hydrate materials whenever the modal opens for a target
  useEffect(() => {
    if (open) {
      const hydrated = readMaterials(targetId);
      setMaterials(hydrated);
      materialsRef.current = hydrated;
      setActiveCategory(defaultCategory);
    }
  }, [open, targetId, defaultCategory]);

  const persist = useCallback(
    (next: StoredMaterial[]) => {
      const all = readAll();
      all[targetId] = next;
      writeAll(all);
      materialsRef.current = next;
      setMaterials(next);
      onChange?.(next);
    },
    [targetId, onChange],
  );

  const startUpload = useCallback(
    (files: FileList | File[]) => {
      const list = Array.from(files);
      const accepted: UploadingFile[] = [];
      let rejectedSize = 0;

      for (const file of list) {
        if (file.size > MAX_SIZE_BYTES) {
          rejectedSize += 1;
          continue;
        }
        accepted.push({
          tempId: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
          file,
          progress: 0,
          category: activeCategory,
        });
      }

      if (rejectedSize > 0) {
        toast.error(`${rejectedSize} fichier${rejectedSize > 1 ? "s" : ""} dépasse${rejectedSize > 1 ? "nt" : ""} 100 MB`);
      }
      if (accepted.length === 0) return;

      setUploading((prev) => [...prev, ...accepted]);

      // Simulate progress per file (the real upload pipeline will plug in later).
      // Track progress in a closure variable per task so we can branch on
      // completion *outside* of any setState updater — avoids the
      // setState-during-render warning.
      accepted.forEach((u) => {
        let progress = 0;
        const timer = setInterval(() => {
          progress = Math.min(100, progress + 10 + Math.random() * 18);
          setUploading((prev) =>
            prev.map((p) => (p.tempId === u.tempId ? { ...p, progress } : p)),
          );

          if (progress >= 100) {
            clearInterval(timer);

            // Build the stored entry and compute the next list using the ref —
            // no nested setState updater, no parent setState during render.
            const ext = getExt(u.file.name);
            const stored: StoredMaterial = {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
              name: u.file.name,
              sizeBytes: u.file.size,
              ext,
              mime: u.file.type || "application/octet-stream",
              category: u.category,
              addedISO: new Date().toISOString(),
            };
            const nextMats = [stored, ...materialsRef.current];
            materialsRef.current = nextMats;

            const all = readAll();
            all[targetId] = nextMats;
            writeAll(all);

            setMaterials(nextMats);
            setUploading((cur) => cur.filter((p) => p.tempId !== u.tempId));
            onChange?.(nextMats);
            toast.success(`« ${u.file.name} » ajouté`);
          }
        }, 220);
      });
    },
    [activeCategory, targetId, onChange],
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        startUpload(e.target.files);
        e.target.value = "";
      }
    },
    [startUpload],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragging(false);
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        startUpload(e.dataTransfer.files);
      }
    },
    [startUpload],
  );

  const removeMaterial = (id: string) => {
    const next = materials.filter((m) => m.id !== id);
    persist(next);
    toast.success("Document retiré");
  };

  const updateMaterialCategory = (id: string, category: MaterialCategory) => {
    const next = materials.map((m) => (m.id === id ? { ...m, category } : m));
    persist(next);
  };

  const grouped = useMemo(() => {
    const map = new Map<MaterialCategory, StoredMaterial[]>();
    for (const m of materials) {
      if (!map.has(m.category)) map.set(m.category, []);
      map.get(m.category)!.push(m);
    }
    return map;
  }, [materials]);

  const totalCount = materials.length + uploading.length;
  // The targetId convention is "matiere:<name>" for shared scope, anything
  // else (a chapter id) for chapter scope. Used to surface the scope clearly
  // in the UI so students don't confuse the two.
  const isMatiereScope = targetId.startsWith("matiere:");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl overflow-hidden p-0 gap-0 sm:max-h-[90vh] flex flex-col">
        {/* Hero header */}
        <div className="relative overflow-hidden bg-violet-700 px-6 pt-6 pb-5 text-white">
          <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/15 blur-3xl" />
          <div className="pointer-events-none absolute -left-10 -bottom-12 h-36 w-36 rounded-full bg-amber-300/20 blur-2xl" />
          <div
            className="pointer-events-none absolute inset-0 opacity-15"
            style={{ backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)", backgroundSize: "22px 22px" }}
          />

          <DialogHeader className="relative space-y-1">
            <div className="flex items-center gap-3">
              <motion.div
                initial={{ scale: 0.8, rotate: -8 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 220, damping: 14 }}
                className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm border border-white/30 shadow-lg flex-shrink-0"
              >
                {isMatiereScope ? (
                  <Share2Icon className="h-5 w-5" />
                ) : (
                  <PaperclipIcon className="h-5 w-5" />
                )}
              </motion.div>
              <div className="flex-1 min-w-0">
                {/* Context line — small descriptor above the prominent name */}
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/85 inline-flex items-center gap-1.5">
                  {isMatiereScope ? (
                    <>
                      <UsersIcon className="h-2.5 w-2.5" />
                      Documents partagés · matière
                    </>
                  ) : (
                    <>
                      <BookOpenIcon className="h-2.5 w-2.5" />
                      Documents du chapitre
                    </>
                  )}
                </p>
                {/* THE NAME is the title — big and clear */}
                <DialogTitle className="text-xl sm:text-2xl font-extrabold tracking-tight leading-tight truncate">
                  {targetLabel || "Sans titre"}
                </DialogTitle>
              </div>
              {totalCount > 0 && (
                <motion.span
                  key={totalCount}
                  initial={{ scale: 0.6 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 280 }}
                  className="flex h-8 min-w-8 items-center justify-center rounded-full bg-white/20 px-2 text-sm font-bold backdrop-blur-sm border border-white/30 flex-shrink-0"
                >
                  {totalCount}
                </motion.span>
              )}
            </div>
          </DialogHeader>
        </div>

        {/* Scope banner — only for the matière scope, makes the "shared with
            all chapters" semantic explicit so the student understands. */}
        {isMatiereScope && (
          <div className="flex items-start gap-2 px-6 py-2.5 bg-violet-500/10 border-b border-border/60 text-[11px] text-foreground/85">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-violet-600 text-white flex-shrink-0 mt-0.5 shadow-sm">
              <UsersIcon className="h-3 w-3" />
            </span>
            <p className="leading-snug">
              <span className="font-bold">Documents communs.</span> Ces fichiers sont partagés
              avec <span className="font-semibold text-violet-700 dark:text-violet-300">tous les chapitres</span> de
              cette matière (annales, fiches récap, plans de cours…).
            </p>
          </div>
        )}

        {/* Body — scrollable */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Category picker */}
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2">
              Type du document
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(categoryConfig) as MaterialCategory[]).map((key) => {
                const cfg = categoryConfig[key];
                const Icon = cfg.icon;
                const active = activeCategory === key;
                return (
                  <motion.button
                    key={key}
                    type="button"
                    onClick={() => setActiveCategory(key)}
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.96 }}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border transition-all ${
                      active
                        ? `text-white border-transparent bg-gradient-to-r ${cfg.grad} shadow-md`
                        : "border-border/60 bg-muted/30 text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {cfg.label}
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Drop zone */}
          <div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={ACCEPTED}
              className="hidden"
              onChange={handleFileInput}
            />
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`relative cursor-pointer overflow-hidden rounded-2xl border-2 border-dashed transition-all duration-300 ${
                isDragging
                  ? "border-violet-500 scale-[1.01] shadow-xl shadow-violet-500/20"
                  : "border-violet-500/30 hover:border-violet-500/60 hover:shadow-md"
              }`}
            >
              <div className="absolute inset-0 bg-gradient-to-br from-violet-500/[0.06] via-transparent to-pink-500/[0.06] pointer-events-none" />
              {isDragging && <div className="absolute inset-0 bg-violet-500/10 animate-pulse pointer-events-none" />}

              <div className="relative px-6 py-7 flex flex-col items-center text-center gap-3">
                <motion.div
                  animate={isDragging ? { scale: 1.15, y: -4 } : { y: [0, -5, 0] }}
                  transition={{ duration: isDragging ? 0.25 : 2.6, repeat: isDragging ? 0 : Infinity, ease: "easeInOut" }}
                  className={`relative flex h-16 w-16 items-center justify-center rounded-3xl transition-all ${
                    isDragging
                      ? "bg-violet-500 shadow-2xl shadow-violet-500/50"
                      : "bg-violet-500/12 border border-violet-500/20"
                  }`}
                >
                  <UploadCloudIcon className={`h-8 w-8 transition-colors ${isDragging ? "text-white" : "text-violet-500"}`} />
                  {!isDragging && (
                    <motion.span
                      className="absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full bg-violet-600 shadow-md"
                      animate={{ scale: [1, 1.35, 1] }}
                      transition={{ duration: 2, repeat: Infinity }}
                    />
                  )}
                </motion.div>

                <div>
                  <h4 className="text-base font-bold">
                    {isDragging ? "Lâche-le ici !" : "Glisse tes fichiers ou clique"}
                  </h4>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Catégorie · <span className="font-semibold text-foreground">{categoryConfig[activeCategory].label}</span> · jusqu&apos;à 100 MB / fichier
                  </p>
                </div>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-md hover:shadow-lg transition-shadow"
                >
                  <PlusIcon className="h-4 w-4" /> Choisir des fichiers
                </motion.button>
              </div>
            </div>

            {/* Format hints — 4 essentiels */}
            <div className="mt-3 grid grid-cols-4 gap-2">
              {formatGroups.map((g, i) => {
                const Icon = g.icon;
                return (
                  <motion.div
                    key={g.label}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.04 + i * 0.04 }}
                    className="group flex flex-col items-center justify-center gap-1 rounded-xl border border-border/50 bg-muted/30 px-2 py-2.5 hover:bg-muted/60 hover:border-border transition-all"
                    title={g.hint}
                  >
                    <Icon className={`h-5 w-5 ${g.color}`} />
                    <p className="text-[11px] font-semibold leading-tight">{g.label}</p>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Active uploads */}
          <AnimatePresence>
            {uploading.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="space-y-2"
              >
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  En cours d&apos;import · {uploading.length}
                </p>
                {uploading.map((u) => {
                  const ext = getExt(u.file.name);
                  const Icon = iconForExt(ext);
                  return (
                    <motion.div
                      key={u.tempId}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 8 }}
                      className="rounded-xl border border-violet-500/20 bg-violet-500/5 p-3"
                    >
                      <div className="flex items-center gap-3">
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{ duration: 1.6, repeat: Infinity, ease: "linear" }}
                          className={`flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 flex-shrink-0`}
                        >
                          <Icon className={`h-4 w-4 ${colorForExt(ext)}`} />
                        </motion.div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium truncate">{u.file.name}</p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[9px] text-muted-foreground bg-muted/60 px-1.5 py-0.5 rounded">{ext}</span>
                            <span className="text-[9px] text-muted-foreground">{formatSize(u.file.size)}</span>
                          </div>
                        </div>
                        <motion.span
                          animate={{ opacity: [1, 0.4, 1] }}
                          transition={{ duration: 1.4, repeat: Infinity }}
                          className="text-xs font-mono font-semibold text-violet-600 dark:text-violet-300 tabular-nums"
                        >
                          {Math.round(u.progress)}%
                        </motion.span>
                      </div>
                      <div className="mt-2 h-1.5 w-full rounded-full bg-violet-500/15 overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${u.progress}%` }}
                          transition={{ duration: 0.2 }}
                          className="h-full rounded-full bg-violet-600"
                        />
                      </div>
                    </motion.div>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Stored materials */}
          {materials.length > 0 ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Bibliothèque · {materials.length}
                </p>
                <div className="flex-1 h-px bg-border/40" />
              </div>

              <AnimatePresence initial={false}>
                {Array.from(grouped.entries()).map(([cat, items]) => {
                  const cfg = categoryConfig[cat] ?? categoryConfig.autre;
                  const CIcon = cfg.icon;
                  return (
                    <div key={cat} className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold border ${cfg.chip}`}>
                          <CIcon className="h-3 w-3" /> {cfg.label}
                        </span>
                        <span className="text-[10px] text-muted-foreground">{items.length}</span>
                      </div>
                      {items.map((m) => {
                        const Icon = iconForExt(m.ext);
                        return (
                          <motion.div
                            key={m.id}
                            layout
                            initial={{ opacity: 0, scale: 0.96 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.96, x: -10 }}
                            transition={{ type: "spring", stiffness: 240, damping: 22 }}
                            className="group/file flex items-center gap-3 rounded-xl border border-border/60 bg-card hover:border-border hover:shadow-sm p-2.5 transition-all"
                          >
                            <div className={`flex h-9 w-9 items-center justify-center rounded-lg bg-muted/40 flex-shrink-0`}>
                              <Icon className={`h-4 w-4 ${colorForExt(m.ext)}`} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold truncate">{m.name}</p>
                              <div className="flex items-center gap-1.5 mt-0.5 text-[9px] text-muted-foreground">
                                <Badge variant="outline" className="text-[8px] h-3.5 px-1 leading-none">{m.ext}</Badge>
                                <span>{formatSize(m.sizeBytes)}</span>
                                <span className="opacity-40">·</span>
                                <span>{new Date(m.addedISO).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" })}</span>
                              </div>
                            </div>
                            <select
                              value={m.category}
                              onChange={(e) => updateMaterialCategory(m.id, e.target.value as MaterialCategory)}
                              className="h-7 rounded-md border border-border/60 bg-background text-[10px] px-1.5 opacity-0 group-hover/file:opacity-100 focus:opacity-100 transition-opacity"
                              aria-label="Changer la catégorie"
                            >
                              {(Object.keys(categoryConfig) as MaterialCategory[]).map((key) => (
                                <option key={key} value={key}>{categoryConfig[key].label}</option>
                              ))}
                            </select>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-7 w-7 text-muted-foreground hover:text-rose-600 hover:bg-rose-500/10 opacity-0 group-hover/file:opacity-100 transition-opacity"
                              onClick={() => removeMaterial(m.id)}
                              title="Retirer"
                            >
                              <Trash2Icon className="h-3.5 w-3.5" />
                            </Button>
                          </motion.div>
                        );
                      })}
                    </div>
                  );
                })}
              </AnimatePresence>
            </div>
          ) : (
            uploading.length === 0 && (
              <div className="rounded-2xl border-2 border-dashed border-border/40 py-8 text-center">
                <PaperclipIcon className="mx-auto h-7 w-7 text-muted-foreground/40" />
                <p className="mt-2 text-xs font-semibold">Aucun document encore</p>
                <p className="mt-0.5 text-[10px] text-muted-foreground max-w-xs mx-auto">
                  Ajoute tes PDF de cours, sujets d&apos;examen ou exercices — l&apos;IA s&apos;en servira pendant tes révisions.
                </p>
              </div>
            )
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-border/60 bg-muted/20 px-6 py-3 flex items-center justify-between">
          <p className="text-[10px] text-muted-foreground">
            {materials.length > 0
              ? `${materials.length} document${materials.length > 1 ? "s" : ""} · stockage local`
              : "Glisse-dépose ou parcours pour ajouter"}
          </p>
          <Button size="sm" variant="outline" onClick={() => onOpenChange(false)} className="gap-1.5">
            <CheckIcon className="h-3.5 w-3.5" /> Terminé
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Compact attach button (for chapter rows / hero cards) ───────────────────

export function AttachMaterialsButton({
  count,
  onClick,
  size = "sm",
  className = "",
}: {
  count: number;
  onClick: () => void;
  size?: "sm" | "icon";
  className?: string;
}) {
  if (size === "icon") {
    return (
      <Button
        size="icon"
        variant="ghost"
        onClick={onClick}
        title={count > 0 ? `${count} document${count > 1 ? "s" : ""}` : "Ajouter des documents"}
        className={`h-8 w-8 relative hover:bg-violet-500/10 hover:text-violet-700 dark:hover:text-violet-300 ${className}`}
      >
        <PaperclipIcon className="h-3.5 w-3.5" />
        {count > 0 && (
          <motion.span
            key={count}
            initial={{ scale: 0.5 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 280 }}
            className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-violet-600 px-1 text-[9px] font-bold text-white shadow-sm"
          >
            {count}
          </motion.span>
        )}
      </Button>
    );
  }
  return (
    <Button
      size="sm"
      variant="ghost"
      onClick={onClick}
      className={`h-8 gap-1.5 text-[11px] px-2.5 hover:bg-violet-500/10 hover:text-violet-700 dark:hover:text-violet-300 ${className}`}
    >
      <PaperclipIcon className="h-3.5 w-3.5" />
      <span className="hidden sm:inline">{count > 0 ? `Documents (${count})` : "Documents"}</span>
    </Button>
  );
}
