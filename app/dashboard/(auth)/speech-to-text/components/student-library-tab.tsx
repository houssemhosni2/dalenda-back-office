"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeftIcon,
  BookOpenIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ClipboardCheckIcon,
  ClockIcon,
  Edit2Icon,
  FlameIcon,
  GraduationCapIcon,
  LayersIcon,
  MoreVerticalIcon,
  SearchIcon,
  SparklesIcon,
  StarIcon,
  TimerIcon,
  Trash2Icon,
  TrendingUpIcon,
  UsersIcon,
  Share2Icon,
  Wand2Icon,
  ArchiveIcon,
  RotateCcwIcon,
  TrashIcon,
  XIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { colorForMatiere } from "./matiere-bubble";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  AttachMaterialsButton,
  ChapterMaterialsModal,
  readMaterials,
  type StoredMaterial,
} from "./chapter-materials-modal";

// ─── Types — keep light, mirror what the page passes in ──────────────────────

interface Highlight { time: number; text: string }

export interface LibraryTranscription {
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
  // Kept optional for backwards-compat with old recordings still using a matière.
  courseSubjectId?: string;
  courseSubjectLabel?: string;
}

// ─── Persisted study progress (per chapter) ──────────────────────────────────

interface ChapterProgress {
  lastRevisedISO?: string;
  lastScore?: number; // 0-100
}
const PROGRESS_KEY = "jaido:stt:library:progress:v1";

function readProgress(): Record<string, ChapterProgress> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
}

function writeProgress(map: Record<string, ChapterProgress>) {
  if (typeof window === "undefined") return;
  try { window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(map)); } catch { /* ignore */ }
}

// ─── Trash (soft-delete archive) ─────────────────────────────────────────────
//
// Deleting a chapter or matière sends it to the trash instead of nuking it.
// From the trash, the student can restore (back to the library) or permanently
// delete. Matière deletion always cascades — chapters travel together with
// their parent matière. The trash stores enough data to recreate the chapter
// fully on restore (all original LibraryTranscription fields).

type TrashedItem =
  | {
      kind: "chapter";
      data: LibraryTranscription;
      deletedAt: string;
      /** Set when this chapter rode along with a deleted matière. */
      cascade?: { matiereName: string };
    }
  | {
      kind: "matiere";
      name: string;
      deletedAt: string;
      /** Snapshot of cascaded chapter ids — used to group + restore together. */
      cascadedChapterIds: string[];
    };

const TRASH_KEY = "jaido:stt:library:trash:v1";

function readTrash(): TrashedItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(TRASH_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeTrash(items: TrashedItem[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(TRASH_KEY, JSON.stringify(items));
  } catch {
    /* ignore quota errors */
  }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function durationToMinutes(d?: string): number {
  if (!d) return 0;
  const [m = "0", s = "0"] = d.split(":");
  return Number(m) + Number(s) / 60;
}

type RecencyBucket = "today" | "week" | "older";

function recencyOf(date: string): RecencyBucket {
  const lc = date.toLowerCase();
  if (lc.includes("aujourd") || lc.includes("today") || lc.includes("maintenant")) return "today";
  if (lc.includes("hier") || lc.includes("yesterday") || lc.includes("jour")) return "week";
  return "older";
}

// ─── Public types ────────────────────────────────────────────────────────────

export interface StudentLibraryTabProps {
  history: LibraryTranscription[];
  onStudy: (transcription: LibraryTranscription) => void;
  onEvaluate: (transcription: LibraryTranscription) => void;
  onCombinedStudy?: (chapters: LibraryTranscription[]) => void;
  onCombinedEvaluate?: (chapters: LibraryTranscription[]) => void;
  /** Rename a single chapter (= the recording's subject text). */
  onRenameChapter?: (id: string, newSubject: string) => void;
  /** Delete a single chapter from the history. */
  onDeleteChapter?: (id: string) => void;
  /** Rename a matière — applies to every chapter that currently bears that label. */
  onRenameMatiere?: (oldName: string, newName: string) => void;
  /**
   * Delete a matière. Always cascades: every chapter bearing this matière is
   * also removed (and routed to the trash by this component). Callers should
   * ignore the legacy `keepChapters` flag — it's pinned to `false`.
   */
  onDeleteMatiere?: (name: string, opts: { keepChapters: boolean }) => void;
  /**
   * Restore a previously-deleted chapter. The chapter snapshot has all its
   * original fields (including `courseSubjectLabel`) so the matière re-emerges
   * naturally if any chapter still carries that label.
   */
  onRestoreChapter?: (tr: LibraryTranscription) => void;
}

// ═══════════════════════════════════════════════════════════════════════════════
//  MAIN
// ═══════════════════════════════════════════════════════════════════════════════

export function StudentLibraryTab({
  history,
  onStudy,
  onEvaluate,
  onCombinedStudy,
  onCombinedEvaluate,
  onRenameChapter,
  onDeleteChapter,
  onRenameMatiere,
  onDeleteMatiere,
  onRestoreChapter,
}: StudentLibraryTabProps) {
  // null = matières grid (overview); string = drill-down on a single matière.
  // The special key "_none" represents recordings without a matière.
  const [activeMatiere, setActiveMatiere] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "todo" | "done">("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [progress, setProgress] = useState<Record<string, ChapterProgress>>({});
  // Materials modal state
  const [materialsTarget, setMaterialsTarget] = useState<{ id: string; label?: string } | null>(null);
  // Full materials list per target (chapter id OR "matiere:<name>"). Count is
  // derived from `.length` everywhere — this lets us render file names + types
  // inline on each chapter row without a second source of truth.
  const [materialsByTarget, setMaterialsByTarget] = useState<Record<string, StoredMaterial[]>>({});
  // Refs used by the matières header "Tous les cours" button — smooth-scrolls
  // to the existing search/filter section below and focuses the input.
  const searchSectionRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  // Mastery celebration — shown briefly when a chapter flips to "mastered".
  const [celebration, setCelebration] = useState<{
    matiere: string;
    chapter: string;
    nonce: number;
  } | null>(null);
  // Trash (soft-deleted items). Persisted in localStorage so the corbeille
  // survives reloads; users can restore or permanently purge from the drawer.
  const [trash, setTrash] = useState<TrashedItem[]>([]);
  const [showTrash, setShowTrash] = useState(false);

  useEffect(() => {
    setTrash(readTrash());
  }, []);

  const persistTrash = useCallback((next: TrashedItem[]) => {
    setTrash(next);
    writeTrash(next);
  }, []);

  // Soft-delete a single chapter — push to trash, then ask the parent to
  // remove it from history. Shows an "Annuler" toast for instant undo.
  const trashChapter = useCallback(
    (id: string, opts?: { silent?: boolean; cascadeFromMatiere?: string }) => {
      const tr = history.find((h) => h.id === id);
      if (!tr) return;
      const item: TrashedItem = {
        kind: "chapter",
        data: tr,
        deletedAt: new Date().toISOString(),
        ...(opts?.cascadeFromMatiere ? { cascade: { matiereName: opts.cascadeFromMatiere } } : {}),
      };
      persistTrash([item, ...trash]);
      onDeleteChapter?.(id);
      if (!opts?.silent) {
        toast.success(`Chapitre « ${tr.subject ?? "Sans titre"} » archivé`, {
          action: {
            label: "Annuler",
            onClick: () => {
              persistTrash(trash.filter((t) => t !== item).filter((t) => !(t.kind === "chapter" && t.data.id === id)));
              onRestoreChapter?.(tr);
            },
          },
        });
      }
    },
    [history, trash, persistTrash, onDeleteChapter, onRestoreChapter],
  );

  // Soft-delete a matière + cascade every chapter that bears that label.
  const trashMatiere = useCallback(
    (name: string) => {
      const matiereChapters = history.filter(
        (h) => (h.courseSubjectLabel?.trim() || "_none") === name,
      );
      const now = new Date().toISOString();
      const cascadedItems: TrashedItem[] = matiereChapters.map((tr) => ({
        kind: "chapter",
        data: tr,
        deletedAt: now,
        cascade: { matiereName: name },
      }));
      const matiereItem: TrashedItem = {
        kind: "matiere",
        name,
        deletedAt: now,
        cascadedChapterIds: matiereChapters.map((c) => c.id),
      };
      persistTrash([matiereItem, ...cascadedItems, ...trash]);
      // Tell the parent to wipe everything — we always cascade now, the
      // legacy "keep chapters" branch is gone.
      onDeleteMatiere?.(name, { keepChapters: false });
      const chapterWord = matiereChapters.length === 1 ? "chapitre" : "chapitres";
      toast.success(
        `Matière « ${name === "_none" ? "Sans matière" : name} » archivée${matiereChapters.length > 0 ? ` avec ${matiereChapters.length} ${chapterWord}` : ""}`,
        {
          action: {
            label: "Annuler",
            onClick: () => {
              // Restore everything: matière entry + every cascaded chapter.
              persistTrash(
                trash.filter((t) => {
                  if (t.kind === "matiere" && t.name === name && t.deletedAt === now) return false;
                  if (t.kind === "chapter" && t.cascade?.matiereName === name && t.deletedAt === now) return false;
                  return true;
                }),
              );
              matiereChapters.forEach((c) => onRestoreChapter?.(c));
            },
          },
        },
      );
    },
    [history, trash, persistTrash, onDeleteMatiere, onRestoreChapter],
  );

  // Restore a single trash item (chapter direct, or matière + its cascaded chapters).
  const restoreTrashItem = useCallback(
    (item: TrashedItem) => {
      if (item.kind === "chapter") {
        onRestoreChapter?.(item.data);
        persistTrash(trash.filter((t) => t !== item));
        toast.success(`« ${item.data.subject ?? "Sans titre"} » restauré`);
      } else {
        // Restoring a matière = restore every cascaded chapter snapshot we kept.
        const cascaded = trash.filter(
          (t): t is Extract<TrashedItem, { kind: "chapter" }> =>
            t.kind === "chapter" &&
            t.cascade?.matiereName === item.name &&
            item.cascadedChapterIds.includes(t.data.id),
        );
        cascaded.forEach((c) => onRestoreChapter?.(c.data));
        persistTrash(trash.filter((t) => t !== item && !cascaded.includes(t as typeof cascaded[number])));
        toast.success(
          `Matière restaurée${cascaded.length > 0 ? ` avec ${cascaded.length} chapitre${cascaded.length > 1 ? "s" : ""}` : ""}`,
        );
      }
    },
    [trash, persistTrash, onRestoreChapter],
  );

  // Permanently delete a trash item. For matières, also purges its cascaded chapters.
  const purgeTrashItem = useCallback(
    (item: TrashedItem) => {
      if (item.kind === "chapter") {
        persistTrash(trash.filter((t) => t !== item));
      } else {
        persistTrash(
          trash.filter(
            (t) =>
              t !== item &&
              !(t.kind === "chapter" && t.cascade?.matiereName === item.name && item.cascadedChapterIds.includes(t.data.id)),
          ),
        );
      }
    },
    [trash, persistTrash],
  );

  const emptyTrash = useCallback(() => {
    persistTrash([]);
    toast.success("Corbeille vidée");
  }, [persistTrash]);

  const scrollToAllChapters = useCallback(() => {
    searchSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    // Focus the search input slightly after the scroll starts, so the input
    // is guaranteed to be visible by the time the keyboard caret appears.
    setTimeout(() => searchInputRef.current?.focus(), 380);
  }, []);

  useEffect(() => { setProgress(readProgress()); }, []);
  useEffect(() => { setSelected(new Set()); }, [activeMatiere]);

  // Hydrate materials for every chapter AND every matière. We store the full
  // list (not just count) so each chapter row can render the file names and
  // types inline.
  useEffect(() => {
    const next: Record<string, StoredMaterial[]> = {};
    for (const tr of history) next[tr.id] = readMaterials(tr.id);
    const seen = new Set<string>();
    for (const tr of history) {
      const m = tr.courseSubjectLabel?.trim() ?? "_none";
      if (seen.has(m)) continue;
      seen.add(m);
      next[`matiere:${m}`] = readMaterials(`matiere:${m}`);
    }
    setMaterialsByTarget(next);
  }, [history]);

  const refreshMaterialsCount = (id: string) => {
    setMaterialsByTarget((prev) => ({ ...prev, [id]: readMaterials(id) }));
  };

  const openMaterials = (tr: { id: string; subject?: string }) => {
    setMaterialsTarget({ id: tr.id, label: tr.subject });
  };

  // Group recordings by matière (free-text courseSubjectLabel)
  const matiereGroups = useMemo(() => {
    const map = new Map<string, LibraryTranscription[]>();
    for (const tr of history) {
      const key = tr.courseSubjectLabel?.trim() || "_none";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(tr);
    }
    // Sort: matières first (by count desc), "_none" last
    return [...map.entries()]
      .sort((a, b) => {
        if (a[0] === "_none") return 1;
        if (b[0] === "_none") return -1;
        if (b[1].length !== a[1].length) return b[1].length - a[1].length;
        return a[0].localeCompare(b[0], "fr");
      });
  }, [history]);

  const activeChapters = useMemo(() => {
    if (!activeMatiere) return [];
    const found = matiereGroups.find(([k]) => k === activeMatiere);
    return found ? found[1] : [];
  }, [activeMatiere, matiereGroups]);

  // Apply search + filter on the current scope (single matière OR all history)
  const scope = activeMatiere ? activeChapters : history;
  const visibleChapters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scope.filter((tr) => {
      if (q) {
        const hay = `${tr.subject ?? ""} ${tr.text ?? ""} ${tr.courseSubjectLabel ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filter !== "all") {
        const score = progress[tr.id]?.lastScore;
        const mastered = typeof score === "number" && score >= 70;
        if (filter === "done" && !mastered) return false;
        if (filter === "todo" && mastered) return false;
      }
      return true;
    });
  }, [scope, searchQuery, filter, progress]);

  // Group by recency for display
  const grouped = useMemo(() => {
    const buckets: Record<RecencyBucket, LibraryTranscription[]> = {
      today: [],
      week: [],
      older: [],
    };
    for (const tr of visibleChapters) {
      buckets[recencyOf(tr.date)].push(tr);
    }
    return buckets;
  }, [visibleChapters]);

  // Stats
  const totalChapters = history.length;
  // Number of unique matières (cours), excluding the "_none" bucket so we
  // count only the named subjects the student has organized themselves.
  const matiereCount = useMemo(
    () => matiereGroups.filter(([key]) => key !== "_none").length,
    [matiereGroups],
  );
  const masteredCount = useMemo(
    () => history.filter((h) => (progress[h.id]?.lastScore ?? 0) >= 70).length,
    [history, progress]
  );

  // Last 3 chapters by recency bucket — "today" first, then "this week",
  // then "older". `history` is already in insertion order, so within each
  // bucket the freshest comes first.
  const recentChapters = useMemo(() => {
    const order: RecencyBucket[] = ["today", "week", "older"];
    return [...history]
      .sort((a, b) => order.indexOf(recencyOf(a.date)) - order.indexOf(recencyOf(b.date)))
      .slice(0, 3);
  }, [history]);

  const toggleSelect = (id: string) => {
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAllVisible = () => {
    if (selected.size === visibleChapters.length && visibleChapters.length > 0) {
      setSelected(new Set());
    } else {
      setSelected(new Set(visibleChapters.map((c) => c.id)));
    }
  };

  const handleStudyChapter = (tr: LibraryTranscription) => {
    const next = { ...progress, [tr.id]: { ...progress[tr.id], lastRevisedISO: new Date().toISOString() } };
    setProgress(next);
    writeProgress(next);
    onStudy(tr);
  };

  const handleEvaluateChapter = (tr: LibraryTranscription) => {
    onEvaluate(tr);
  };

  // Toggle a chapter between "mastered" and "not mastered". Mastery is
  // anything ≥ 70%, so we flip to 100 when marking and 0 when un-marking.
  // Also stamps `lastRevisedISO` since marking it counts as having reviewed it.
  // Newly-mastered chapters trigger a celebration overlay (confetti + bravo).
  const handleToggleMastered = (id: string) => {
    const cur = progress[id];
    const wasMastered = (cur?.lastScore ?? 0) >= 70;
    const next: Record<string, ChapterProgress> = {
      ...progress,
      [id]: {
        lastScore: wasMastered ? 0 : 100,
        lastRevisedISO: new Date().toISOString(),
      },
    };
    setProgress(next);
    writeProgress(next);
    if (wasMastered) {
      toast.success("Marqué à réviser");
    } else {
      const ch = history.find((h) => h.id === id);
      setCelebration({
        matiere: ch?.courseSubjectLabel?.trim() || "Sans matière",
        chapter: ch?.subject || "Sans titre",
        // nonce forces a remount even when the same chapter is re-mastered.
        nonce: Date.now(),
      });
    }
  };

  const handleCombinedStudy = () => {
    const chapters = history.filter((c) => selected.has(c.id));
    if (chapters.length === 0) return;
    if (onCombinedStudy) onCombinedStudy(chapters);
    else if (chapters[0]) {
      onStudy(chapters[0]);
      toast.success(`Mode révision combinée — ${chapters.length} chapitres`);
    }
  };

  const handleCombinedEvaluate = () => {
    const chapters = history.filter((c) => selected.has(c.id));
    if (chapters.length === 0) return;
    if (onCombinedEvaluate) onCombinedEvaluate(chapters);
    else if (chapters[0]) {
      onEvaluate(chapters[0]);
      toast.success(`Évaluation combinée — ${chapters.length} chapitres`);
    }
  };

  // ─── Empty state ──────────────────────────────────────────────────────
  if (totalChapters === 0) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-border/50 py-16 text-center">
        <GraduationCapIcon className="mx-auto h-12 w-12 text-violet-400/60" />
        <p className="mt-3 text-sm font-semibold">Pas encore d&apos;enregistrement de cours</p>
        <p className="mt-1 text-xs text-muted-foreground max-w-md mx-auto">
          Crée ton premier enregistrement dans l&apos;onglet <strong>Enregistrer</strong> avec le dossier
          « Cours &amp; Formations » — il apparaîtra ici dans ta bibliothèque d&apos;étude.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Breadcrumb when drilled into a matière */}
      <AnimatePresence>
        {activeMatiere && (
          <motion.button
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            onClick={() => setActiveMatiere(null)}
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            Retour à toutes les matières
          </motion.button>
        )}
      </AnimatePresence>

      {/* Hero (only on the overview level) */}
      {!activeMatiere && (
        <HeroBoard
          totalChapters={totalChapters}
          matiereCount={matiereCount}
          masteredCount={masteredCount}
          recent={recentChapters}
          onPickRecent={handleStudyChapter}
        />
      )}

      {/* Matière header (drill-in level) */}
      <AnimatePresence>
        {activeMatiere && (
          <MatiereHeader
            matiere={activeMatiere}
            chapters={activeChapters}
            progress={progress}
            materialsCount={(materialsByTarget[`matiere:${activeMatiere}`] ?? []).length}
            onLaunchStudy={(subset) => {
              if (subset.length === 0) return;
              if (onCombinedStudy) onCombinedStudy(subset);
              else if (subset[0]) {
                onStudy(subset[0]);
                toast.success(`Mode révision combinée — ${subset.length} chapitre${subset.length > 1 ? "s" : ""}`);
              }
            }}
            onLaunchEvaluate={(subset) => {
              if (subset.length === 0) return;
              if (onCombinedEvaluate) onCombinedEvaluate(subset);
              else if (subset[0]) {
                onEvaluate(subset[0]);
                toast.success(`Évaluation combinée — ${subset.length} chapitre${subset.length > 1 ? "s" : ""}`);
              }
            }}
            chapterMaterialsCount={Object.fromEntries(
              Object.entries(materialsByTarget).map(([k, v]) => [k, v.length])
            )}
            onOpenMatiereMaterials={() => {
              setMaterialsTarget({
                id: `matiere:${activeMatiere}`,
                label: activeMatiere === "_none" ? "Sans matière" : activeMatiere,
              });
            }}
            onOpenChapterMaterials={(tr) => {
              setMaterialsTarget({ id: tr.id, label: tr.subject });
            }}
          />
        )}
      </AnimatePresence>

      {/* Matières grid — never includes the "Sans matière" bucket; orphan
          chapters still appear in the list below. */}
      {!activeMatiere && matiereGroups.some(([k]) => k !== "_none") && (
        <MatieresGrid
          groups={matiereGroups.filter(([k]) => k !== "_none")}
          progress={progress}
          totalChapters={totalChapters}
          onOpen={(key) => setActiveMatiere(key)}
          onRename={onRenameMatiere}
          onDelete={(name) => trashMatiere(name)}
          onOpenAllRecordings={scrollToAllChapters}
        />
      )}

      {/* Search + filter pills */}
      <div ref={searchSectionRef} className="flex flex-wrap items-center gap-2 scroll-mt-4">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            ref={searchInputRef}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher un sujet…"
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-1">
          {([
            { id: "all" as const,  label: "Tous",       count: scope.length },
            { id: "todo" as const, label: "À réviser",  count: scope.filter((h) => (progress[h.id]?.lastScore ?? 0) < 70).length },
            { id: "done" as const, label: "Maîtrisés",  count: scope.filter((h) => (progress[h.id]?.lastScore ?? 0) >= 70).length },
          ]).map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                filter === f.id
                  ? "bg-violet-600 text-white shadow-sm"
                  : "bg-muted/50 text-muted-foreground hover:bg-muted"
              }`}
            >
              {f.label}
              <span className="text-[10px] tabular-nums opacity-80">({f.count})</span>
            </button>
          ))}
        </div>
        <span className="text-[11px] text-muted-foreground ml-auto">
          {selected.size > 0 ? `${selected.size} sélectionné${selected.size > 1 ? "s" : ""}` : `${visibleChapters.length} chapitre${visibleChapters.length > 1 ? "s" : ""}`}
        </span>
        {visibleChapters.length > 0 && (
          <button
            onClick={selectAllVisible}
            className="text-[11px] text-primary hover:underline underline-offset-2"
          >
            {selected.size === visibleChapters.length ? "Désélectionner tout" : "Tout sélectionner"}
          </button>
        )}
      </div>

      {/* Empty filter result */}
      {visibleChapters.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-border/50 py-12 text-center">
          <SearchIcon className="mx-auto h-8 w-8 text-muted-foreground/50" />
          <p className="mt-2 text-sm font-medium">
            Aucun chapitre ne correspond à ces critères.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {([
            { key: "today", title: "Aujourd'hui" },
            { key: "week",  title: "Cette semaine" },
            { key: "older", title: "Plus anciens" },
          ] as const).map((s) => (
            <Section
              key={s.key}
              title={s.title}
              chapters={grouped[s.key]}
              selected={selected}
              progress={progress}
              materialsByChapter={materialsByTarget}
              onToggle={toggleSelect}
              onStudy={handleStudyChapter}
              onEvaluate={handleEvaluateChapter}
              onRename={onRenameChapter}
              onDelete={(id) => trashChapter(id)}
              onOpenMaterials={openMaterials}
              onToggleMastered={handleToggleMastered}
            />
          ))}
        </div>
      )}

      {/* Sticky combine bar */}
      <AnimatePresence>
        {selected.size > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="sticky bottom-3 z-20 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-background/95 backdrop-blur-md shadow-2xl px-4 py-3 ring-1 ring-violet-500/20"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600 text-white font-bold text-sm shadow-md flex-shrink-0">
              {selected.size}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold leading-tight">
                {selected.size} chapitre{selected.size > 1 ? "s" : ""} sélectionné{selected.size > 1 ? "s" : ""}
              </p>
              <p className="text-[11px] text-muted-foreground">
                Combine pour réviser ou t&apos;évaluer comme à un examen.
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5"
              onClick={handleCombinedStudy}
            >
              <Wand2Icon className="h-3.5 w-3.5" />
              Réviser ensemble
            </Button>
            <Button
              size="sm"
              className="gap-1.5 bg-amber-600 hover:opacity-90"
              onClick={handleCombinedEvaluate}
            >
              <ClipboardCheckIcon className="h-3.5 w-3.5" />
              Évaluer ensemble
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mastery celebration — animated bubble with confetti & bravo */}
      <AnimatePresence>
        {celebration && (
          <MasteryCelebration
            key={celebration.nonce}
            matiere={celebration.matiere}
            chapter={celebration.chapter}
            onDone={() => setCelebration(null)}
          />
        )}
      </AnimatePresence>

      {/* Floating trash entry — appears whenever the corbeille has anything */}
      <AnimatePresence>
        {trash.length > 0 && (
          <TrashFloatingButton count={trash.length} onClick={() => setShowTrash(true)} />
        )}
      </AnimatePresence>

      {/* Trash drawer — restore + permanent delete + empty all */}
      <AnimatePresence>
        {showTrash && (
          <TrashDrawer
            trash={trash}
            onClose={() => setShowTrash(false)}
            onRestore={restoreTrashItem}
            onPurge={purgeTrashItem}
            onEmptyAll={emptyTrash}
          />
        )}
      </AnimatePresence>

      {/* Materials upload modal — shared across chapters / matières */}
      {materialsTarget && (
        <ChapterMaterialsModal
          open={!!materialsTarget}
          onOpenChange={(open) => {
            if (!open) {
              const closingId = materialsTarget.id;
              setMaterialsTarget(null);
              refreshMaterialsCount(closingId);
            }
          }}
          targetId={materialsTarget.id}
          targetLabel={materialsTarget.label}
          onChange={(mats) =>
            setMaterialsByTarget((prev) => ({ ...prev, [materialsTarget.id]: mats }))
          }
        />
      )}
    </div>
  );
}

// ─── Animated counter hook ───────────────────────────────────────────────────
//
// Smoothly tweens a number toward `target` whenever it changes. We use a ref
// to track the previous value so the dependency array stays clean (no infinite
// loops) and the tween restarts from where the counter is now.

function useAnimatedNumber(target: number, duration = 700): number {
  const [value, setValue] = useState(target);
  const fromRef = useRef(target);
  useEffect(() => {
    const from = fromRef.current;
    if (from === target) return;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = from + (target - from) * eased;
      setValue(next);
      if (t < 1) raf = requestAnimationFrame(tick);
      else fromRef.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

// ─── Hero ────────────────────────────────────────────────────────────────────

function HeroBoard({
  totalChapters,
  matiereCount,
  masteredCount,
  recent,
  onPickRecent,
}: {
  totalChapters: number;
  matiereCount: number;
  masteredCount: number;
  recent: LibraryTranscription[];
  onPickRecent: (tr: LibraryTranscription) => void;
}) {
  const masteryPct = totalChapters > 0 ? Math.round((masteredCount / totalChapters) * 100) : 0;
  const masteryAnim = useAnimatedNumber(masteryPct);

  // Title shifts with progress so the hero feels alive.
  const headline =
    totalChapters === 0
      ? "Lance-toi dans l'étude"
      : masteredCount === totalChapters
      ? "Bravo, tout est maîtrisé !"
      : masteredCount > 0
      ? "Continue, tu as la flamme"
      : "Prêt à briller aujourd'hui ?";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="relative overflow-hidden rounded-3xl border border-violet-500/25 bg-violet-500/[0.06] p-5 sm:p-6"
    >
      {/* Animated background blobs */}
      <motion.div
        animate={{ x: [0, 24, 0], y: [0, -16, 0], scale: [1, 1.08, 1] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-violet-500/25 blur-[80px]"
      />
      <motion.div
        animate={{ x: [0, -22, 0], y: [0, 18, 0], scale: [1, 1.1, 1] }}
        transition={{ duration: 16, repeat: Infinity, ease: "easeInOut", delay: 2 }}
        className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-violet-500/20 blur-[80px]"
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.05]"
        style={{ backgroundImage: "radial-gradient(circle, currentColor 1px, transparent 1px)", backgroundSize: "24px 24px" }}
      />

      <div className="relative">
        {/* Top row */}
        <div className="flex items-start gap-4 sm:gap-5 flex-wrap">
          <MasteryRing percent={masteryAnim} masteredCount={masteredCount} totalChapters={totalChapters} />

          <div className="flex-1 min-w-[180px]">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/10 border border-violet-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300 mb-2">
              <SparklesIcon className="h-3 w-3" />
              Ma bibliothèque
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight">
              <span className="text-violet-700">
                {headline}
              </span>
            </h2>
            <p className="text-[13px] text-muted-foreground mt-1.5 max-w-md">
              Révise tes cours, évalue-toi comme à un examen, et regarde ta progression grandir à chaque session.
            </p>
          </div>

        </div>

        {/* Stats row — 3 essentiels : Cours / Chapitres / Maîtrisés */}
        <div className="grid grid-cols-3 gap-2.5 mt-5">
          <StatTile icon={GraduationCapIcon} value={matiereCount}  label="cours"      tone="violet" />
          <StatTile icon={LayersIcon}        value={totalChapters} label="chapitres"  tone="blue" />
          <StatTile icon={StarIcon}          value={masteredCount} label="maîtrisés"  tone="emerald" />
        </div>
      </div>

      {/* Cours récents — 3 derniers par date */}
      {recent.length > 0 && (
        <div className="relative mt-5 pt-5 border-t border-violet-500/15">
          <div className="flex items-center gap-2 mb-3">
            <motion.div
              animate={{ rotate: [0, 12, -12, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              className="flex h-7 w-7 items-center justify-center rounded-xl bg-amber-500 shadow-md shadow-orange-500/30"
            >
              <SparklesIcon className="h-3.5 w-3.5 text-white" />
            </motion.div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-foreground">
              Cours récents
            </span>
            <span className="text-[10px] text-muted-foreground">· {recent.length} dernier{recent.length > 1 ? "s" : ""}</span>
          </div>
          <div className="flex gap-2.5 overflow-x-auto pb-1 -mx-1 px-1 snap-x">
            {recent.map((tr, i) => (
              <SuggestedCard key={tr.id} tr={tr} index={i} onClick={() => onPickRecent(tr)} />
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}

// ─── Mastery ring (hero centerpiece) ─────────────────────────────────────────

function MasteryRing({
  percent,
  masteredCount,
  totalChapters,
}: {
  percent: number;
  masteredCount: number;
  totalChapters: number;
}) {
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const safe = Math.max(0, Math.min(100, percent));
  const offset = circumference - (safe / 100) * circumference;
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "spring", stiffness: 180, damping: 14 }}
      className="relative flex items-center justify-center w-24 h-24 sm:w-28 sm:h-28 flex-shrink-0"
    >
      <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90 w-full h-full">
        <defs>
          <linearGradient id="masteryGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8b5cf6" />
            <stop offset="50%" stopColor="#d946ef" />
            <stop offset="100%" stopColor="#ec4899" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r={radius} fill="none" strokeWidth="9" className="stroke-violet-500/15" />
        <circle
          cx="60" cy="60" r={radius} fill="none" stroke="url(#masteryGrad)" strokeWidth="9" strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 600ms cubic-bezier(0.4, 0, 0.2, 1)" }}
        />
      </svg>
      <div className="text-center relative z-10">
        <p className="text-2xl sm:text-3xl font-extrabold text-violet-700 tabular-nums leading-none">
          {Math.round(safe)}<span className="text-lg">%</span>
        </p>
        <p className="text-[8px] sm:text-[9px] font-bold uppercase tracking-wider text-muted-foreground mt-1 tabular-nums">
          {masteredCount}/{totalChapters}
        </p>
      </div>
    </motion.div>
  );
}

// ─── Suggested chapter card ──────────────────────────────────────────────────

function SuggestedCard({
  tr,
  index,
  onClick,
}: {
  tr: LibraryTranscription;
  index: number;
  onClick: () => void;
}) {
  const matiere = tr.courseSubjectLabel?.trim();
  // Match the matière's signature gradient so the card visually echoes the
  // "Mes matières" grid below.
  const color = matiere
    ? colorForMatiere(matiere)
    : { grad: "from-slate-400 to-slate-500", chip: "", active: "" };
  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.06 + index * 0.04 }}
      whileHover={{ y: -4, scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="group relative flex-shrink-0 w-[260px] snap-start overflow-hidden rounded-2xl border border-violet-500/25 bg-violet-500/[0.05] p-3 hover:border-violet-500/50 hover:shadow-lg hover:shadow-violet-500/15 transition-all text-left"
    >
      <div className="absolute -right-8 -top-8 h-20 w-20 rounded-full bg-violet-500/12 blur-2xl pointer-events-none" />
      <div className="relative flex items-center gap-2 mb-1.5 min-w-0">
        <div className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${color.grad} text-white shadow-md`}>
          <BookOpenIcon className="h-3.5 w-3.5" />
        </div>
        <div className="min-w-0 flex-1">
          <p
            className={`text-[10px] font-bold uppercase tracking-wider truncate bg-gradient-to-r ${color.grad} bg-clip-text text-transparent`}
            title={matiere ?? "Sans matière"}
          >
            {matiere ?? "Sans matière"}
          </p>
        </div>
        <ChevronRightIcon className="h-3.5 w-3.5 flex-shrink-0 text-muted-foreground/40 group-hover:text-violet-500 group-hover:translate-x-1 transition-all" />
      </div>
      <p className="relative text-sm font-bold leading-tight line-clamp-2 min-h-[2.4em]" title={tr.subject}>
        {tr.subject || "Sans titre"}
      </p>
      <div className="relative flex items-center gap-1.5 mt-2 text-[10px] text-muted-foreground">
        <ClockIcon className="h-2.5 w-2.5" /> {tr.duration}
        <span className="opacity-40">·</span>
        <FlameIcon className="h-2.5 w-2.5" /> {tr.date}
      </div>
    </motion.button>
  );
}

const TONE_CLASS: Record<string, { text: string; bg: string; border: string; glow: string; ring: string }> = {
  violet:  { text: "text-violet-700 dark:text-violet-300",   bg: "bg-violet-500/10",  border: "border-violet-500/25",  glow: "from-violet-500/25 via-violet-500/10",   ring: "shadow-violet-500/20" },
  blue:    { text: "text-blue-700 dark:text-blue-300",       bg: "bg-blue-500/10",    border: "border-blue-500/25",    glow: "from-blue-500/25 via-blue-500/10",       ring: "shadow-blue-500/20" },
  emerald: { text: "text-emerald-700 dark:text-emerald-300", bg: "bg-emerald-500/10", border: "border-emerald-500/25", glow: "from-emerald-500/25 via-emerald-500/10", ring: "shadow-emerald-500/20" },
  amber:   { text: "text-amber-700 dark:text-amber-300",     bg: "bg-amber-500/10",   border: "border-amber-500/25",   glow: "from-amber-500/25 via-amber-500/10",     ring: "shadow-amber-500/20" },
};

function StatTile({
  icon: Icon,
  value,
  suffix,
  label,
  tone,
}: {
  icon: React.ComponentType<{ className?: string }>;
  value: number | null;
  suffix?: string;
  label: string;
  tone: keyof typeof TONE_CLASS;
}) {
  const c = TONE_CLASS[tone];
  const animated = useAnimatedNumber(value ?? 0);
  const display = value === null ? "—" : `${Math.round(animated)}${suffix ?? ""}`;
  return (
    <motion.div
      whileHover={{ y: -3, scale: 1.02 }}
      transition={{ type: "spring", stiffness: 260, damping: 18 }}
      className={`group relative overflow-hidden rounded-2xl border ${c.border} ${c.bg} px-3 py-2.5 cursor-default hover:shadow-lg hover:${c.ring} transition-shadow`}
    >
      {/* Hover gradient sweep */}
      <div
        className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${c.glow} to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500`}
      />
      {/* Top-right floating dot */}
      <motion.span
        animate={{ scale: [1, 1.4, 1], opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
        className={`pointer-events-none absolute top-2 right-2 h-1.5 w-1.5 rounded-full ${c.text.replace("text-", "bg-")}`}
      />
      <div className="relative flex items-center gap-1.5">
        <Icon className={`h-3.5 w-3.5 ${c.text}`} />
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">{label}</span>
      </div>
      <p className={`relative text-2xl font-extrabold mt-0.5 tabular-nums leading-tight ${c.text}`}>{display}</p>
    </motion.div>
  );
}

// ─── Section (group by recency) ──────────────────────────────────────────────

function Section({
  title,
  chapters,
  selected,
  progress,
  materialsByChapter,
  onToggle,
  onStudy,
  onEvaluate,
  onRename,
  onDelete,
  onOpenMaterials,
  onToggleMastered,
}: {
  title: string;
  chapters: LibraryTranscription[];
  selected: Set<string>;
  progress: Record<string, ChapterProgress>;
  materialsByChapter: Record<string, StoredMaterial[]>;
  onToggle: (id: string) => void;
  onStudy: (tr: LibraryTranscription) => void;
  onEvaluate: (tr: LibraryTranscription) => void;
  onRename?: (id: string, newSubject: string) => void;
  onDelete?: (id: string) => void;
  onOpenMaterials: (tr: LibraryTranscription) => void;
  onToggleMastered: (id: string) => void;
}) {
  if (chapters.length === 0) return null;

  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          {title}
        </span>
        <span className="text-[10px] text-muted-foreground/70">·&nbsp;{chapters.length}</span>
        <div className="flex-1 h-px bg-border/40 ml-1" />
      </div>
      <div className="space-y-2">
        {chapters.map((ch, i) => (
          <ChapterRow
            key={ch.id}
            chapter={ch}
            isSelected={selected.has(ch.id)}
            progress={progress[ch.id]}
            materials={materialsByChapter[ch.id] ?? []}
            onToggle={() => onToggle(ch.id)}
            onStudy={() => onStudy(ch)}
            onEvaluate={() => onEvaluate(ch)}
            onRename={onRename}
            onDelete={onDelete}
            onOpenMaterials={() => onOpenMaterials(ch)}
            onToggleMastered={() => onToggleMastered(ch.id)}
            delay={i * 0.03}
          />
        ))}
      </div>
    </div>
  );
}

function ChapterRow({
  chapter,
  isSelected,
  progress,
  materials,
  onToggle,
  onStudy,
  onEvaluate,
  onRename,
  onDelete,
  onOpenMaterials,
  onToggleMastered,
  delay = 0,
}: {
  chapter: LibraryTranscription;
  isSelected: boolean;
  progress?: ChapterProgress;
  materials: StoredMaterial[];
  onToggle: () => void;
  onStudy: () => void;
  onEvaluate: () => void;
  onRename?: (id: string, newSubject: string) => void;
  onDelete?: (id: string) => void;
  onOpenMaterials: () => void;
  onToggleMastered: () => void;
  delay?: number;
}) {
  const materialsCount = materials.length;
  const score = progress?.lastScore;
  const isMastered = typeof score === "number" && score >= 70;
  const matiere = chapter.courseSubjectLabel?.trim();
  const matiereColor = matiere
    ? colorForMatiere(matiere)
    : { grad: "from-slate-400 to-slate-500", chip: "", active: "" };
  const lastRevisedRel = progress?.lastRevisedISO ? formatRelativeTime(progress.lastRevisedISO) : null;
  // Mastery progress shown as a thin bar at the bottom of the card. Score is
  // the source of truth; falls back to 0 if never evaluated.
  const masteryBar = typeof score === "number" ? Math.max(0, Math.min(100, score)) : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay, type: "spring", stiffness: 240, damping: 22 }}
      whileHover={{ y: -2 }}
    >
      <Card
        className={`group/row relative overflow-hidden border transition-all ${
          isMastered
            ? "border-emerald-500/40 bg-emerald-500/[0.04] shadow-sm shadow-emerald-500/10 hover:shadow-md hover:shadow-emerald-500/20"
            : isSelected
            ? "border-violet-500/60 bg-violet-500/5 shadow-md"
            : "border-border/50 hover:border-border hover:shadow-md"
        }`}
      >
        {/* Left accent strip — matière signature color */}
        <span className={`absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b ${matiereColor.grad}`} />

        {/* Hover halo — softly intensifies the matière color */}
        <div className={`pointer-events-none absolute inset-0 bg-gradient-to-r ${matiereColor.grad} opacity-0 group-hover/row:opacity-[0.04] transition-opacity duration-500`} />

        <CardContent className="relative p-3 pl-4 flex items-center gap-3">
          <button
            onClick={onToggle}
            aria-label={isSelected ? "Désélectionner" : "Sélectionner"}
            className={`relative flex h-5 w-5 items-center justify-center rounded-md border-2 transition-all flex-shrink-0 ${
              isSelected
                ? "border-transparent bg-violet-600 text-white shadow-sm"
                : "border-border hover:border-border/80"
            }`}
          >
            {isSelected && <CheckIcon className="h-3 w-3" />}
          </button>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-0.5">
              <p className="text-sm font-semibold truncate">{chapter.subject || "Sans titre"}</p>
              {isMastered && (
                <motion.div
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 320, damping: 18 }}
                >
                  <Badge className="text-[9px] h-4 gap-1 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30">
                    <StarIcon className="h-2.5 w-2.5 fill-current" /> Maîtrisé
                  </Badge>
                </motion.div>
              )}
              {progress?.lastRevisedISO && !isMastered && (
                <Badge variant="outline" className="text-[9px] h-4 gap-1">
                  <FlameIcon className="h-2.5 w-2.5" /> Révisé
                </Badge>
              )}
              {materialsCount > 0 && (
                <Badge className="text-[9px] h-4 gap-1 bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30">
                  📎 {materialsCount} doc{materialsCount > 1 ? "s" : ""}
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-2 text-[10px] text-muted-foreground flex-wrap">
              <span className="flex items-center gap-1"><ClockIcon className="h-2.5 w-2.5" /> {chapter.duration}</span>
              <span className="text-muted-foreground/40">·</span>
              <span className="flex items-center gap-1"><TimerIcon className="h-2.5 w-2.5" /> {chapter.date}</span>
              {lastRevisedRel && (
                <>
                  <span className="text-muted-foreground/40">·</span>
                  <span className="flex items-center gap-1"><FlameIcon className="h-2.5 w-2.5" /> {lastRevisedRel}</span>
                </>
              )}
              {typeof score === "number" && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0 text-[9px] font-bold tabular-nums ${
                    isMastered
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  }`}
                >
                  {score}%
                </span>
              )}
            </div>

            {/* Attached file chips — render the actual document names so the
                student can spot and open them without opening the modal. */}
            {materialsCount > 0 && (
              <div className="mt-1.5 flex items-center gap-1 flex-wrap">
                {materials.slice(0, 4).map((m) => (
                  <FileChip key={m.id} material={m} onOpen={onOpenMaterials} />
                ))}
                {materialsCount > 4 && (
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onOpenMaterials(); }}
                    className="inline-flex items-center rounded-md bg-muted/40 hover:bg-muted/60 border border-border/40 px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground hover:text-foreground transition-colors"
                  >
                    + {materialsCount - 4}
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <AttachMaterialsButton
              count={materialsCount}
              size="icon"
              onClick={onOpenMaterials}
              className={materialsCount > 0 ? "" : "opacity-0 group-hover/row:opacity-100 transition-opacity"}
            />
            {onRename && (
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 text-muted-foreground hover:text-blue-600 dark:hover:text-blue-300 hover:bg-blue-500/10 opacity-0 group-hover/row:opacity-100 transition-opacity"
                onClick={() => {
                  const next = window.prompt("Renommer ce chapitre", chapter.subject ?? "");
                  if (next != null && next.trim() && next.trim() !== chapter.subject) onRename(chapter.id, next.trim());
                }}
                title="Renommer"
              >
                <Edit2Icon className="h-3.5 w-3.5" />
              </Button>
            )}
            {onDelete && (
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 text-muted-foreground hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-500/10 opacity-0 group-hover/row:opacity-100 transition-opacity"
                onClick={() => {
                  if (window.confirm(`Archiver le chapitre « ${chapter.subject ?? "Sans titre"} » ?\nTu pourras le restaurer depuis la corbeille.`)) {
                    onDelete(chapter.id);
                  }
                }}
                title="Supprimer"
              >
                <Trash2Icon className="h-3.5 w-3.5" />
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              className={`h-8 gap-1.5 text-[11px] px-2.5 transition-all ${
                isMastered
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25"
                  : "hover:bg-emerald-500/10 hover:text-emerald-700 dark:hover:text-emerald-300"
              }`}
              onClick={onToggleMastered}
              title={isMastered ? "Marqué maîtrisé · clic pour annuler" : "Marquer ce chapitre comme maîtrisé"}
            >
              <CheckIcon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{isMastered ? "Maîtrisé" : "Marquer maîtrisé"}</span>
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-8 gap-1.5 text-[11px] px-2.5 hover:bg-violet-500/10 hover:text-violet-700 dark:hover:text-violet-300"
              onClick={onStudy}
            >
              <BookOpenIcon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Réviser</span>
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-8 gap-1.5 text-[11px] px-2.5 hover:bg-amber-500/10 hover:text-amber-700 dark:hover:text-amber-300"
              onClick={onEvaluate}
            >
              <ClipboardCheckIcon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Évaluer</span>
            </Button>
          </div>
        </CardContent>

        {/* Mastery progress bar — pinned to the bottom edge of the card */}
        <div className="absolute bottom-0 left-1 right-0 h-[3px] bg-muted/40 overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${masteryBar}%` }}
            transition={{ duration: 0.8, delay: delay + 0.15, ease: "easeOut" }}
            className={`h-full ${
              isMastered
                ? "bg-emerald-600"
                : masteryBar > 0
                ? "bg-amber-600"
                : ""
            }`}
          />
        </div>
      </Card>
    </motion.div>
  );
}

// ─── Matières grid (overview level) ──────────────────────────────────────────

function MatieresGrid({
  groups,
  progress,
  totalChapters,
  onOpen,
  onRename,
  onDelete,
  onOpenAllRecordings,
}: {
  groups: [string, LibraryTranscription[]][];
  progress: Record<string, ChapterProgress>;
  totalChapters: number;
  onOpen: (key: string) => void;
  onRename?: (oldName: string, newName: string) => void;
  onDelete?: (name: string, opts: { keepChapters: boolean }) => void;
  onOpenAllRecordings: () => void;
}) {
  const handleRename = (key: string) => {
    const next = window.prompt("Renommer cette matière", key);
    if (next == null) return;
    const trimmed = next.trim();
    if (!trimmed || trimmed === key) return;
    onRename?.(key, trimmed);
  };

  const handleDelete = (key: string, hasChapters: boolean, chapterCount: number) => {
    // Single confirmation — the action is reversible (archive → trash), so we
    // don't need the old 3-way flow. Cascade is automatic.
    const label = key === "_none" ? "Sans matière" : key;
    const message = hasChapters
      ? `Archiver la matière « ${label} » et ses ${chapterCount} chapitre${chapterCount > 1 ? "s" : ""} ?\n\nTu pourras les restaurer depuis la corbeille.`
      : `Archiver la matière « ${label} » ?\n\nTu pourras la restaurer depuis la corbeille.`;
    if (window.confirm(message)) {
      onDelete?.(key, { keepChapters: false });
    }
  };

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <motion.span
          animate={{ scale: [1, 1.15, 1] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
          className="inline-block h-1.5 w-1.5 rounded-full bg-violet-600"
        />
        <span className="text-[10px] font-bold uppercase tracking-wider text-foreground">
          Mes matières
        </span>
        <span className="text-[10px] text-muted-foreground tabular-nums">· {groups.length}</span>
        <div className="flex-1 h-px bg-violet-500/30 ml-1" />
        <motion.button
          type="button"
          onClick={onOpenAllRecordings}
          whileHover={{ scale: 1.04, y: -1 }}
          whileTap={{ scale: 0.96 }}
          className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-[11px] font-bold text-violet-700 dark:text-violet-300 hover:border-violet-500/60 hover:shadow-md hover:shadow-violet-500/15 transition-all flex-shrink-0"
          title="Rechercher dans tous mes enregistrements"
        >
          <SearchIcon className="h-3 w-3" />
          <span className="hidden sm:inline">Tous les cours</span>
          <span className="sm:hidden">Tous</span>
          <span className="text-[9px] tabular-nums opacity-70">· {totalChapters}</span>
        </motion.button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {groups.map(([key, chapters], i) => {
          const isNone = key === "_none";
          const label = isNone ? "Sans matière" : key;
          const color = isNone
            ? { grad: "from-slate-400 to-slate-600", chip: "bg-slate-500/12 text-slate-700 dark:text-slate-300 border-slate-500/30", active: "" }
            : colorForMatiere(key);
          const totalMin = chapters.reduce((s, c) => s + durationToMinutes(c.duration), 0);
          const masteredCount = chapters.filter((c) => (progress[c.id]?.lastScore ?? 0) >= 70).length;
          const todoCount = chapters.length - masteredCount;
          const masteryPct = chapters.length > 0 ? Math.round((masteredCount / chapters.length) * 100) : 0;
          // Most recent revision across this matière (for "Hier · il y a 3j")
          const lastRevisedISO = chapters
            .map((c) => progress[c.id]?.lastRevisedISO)
            .filter((x): x is string => Boolean(x))
            .sort()
            .pop();
          const status = matiereStatus({ chapters: chapters.length, masteredCount, lastRevisedISO });
          const showActions = !isNone && (onRename || onDelete);
          const isFullyMastered = chapters.length > 0 && masteredCount === chapters.length;
          return (
            <motion.div
              key={key}
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: 0.04 + i * 0.04, type: "spring", stiffness: 220, damping: 22 }}
              whileHover={{ y: -6 }}
              className={`group relative overflow-hidden rounded-2xl border bg-card hover:shadow-2xl transition-all ${
                isFullyMastered
                  ? "border-emerald-500/40 shadow-md shadow-emerald-500/10"
                  : isNone
                  ? "border-border"
                  : "border-violet-500/15 hover:border-transparent"
              }`}
            >
              {/* Top accent strip — pure matière color signature */}
              <div className={`h-1.5 bg-gradient-to-r ${color.grad}`} />

              {/* Trophy ribbon for fully-mastered subjects */}
              {isFullyMastered && (
                <motion.div
                  initial={{ scale: 0, rotate: -12 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 280, damping: 14, delay: 0.4 + i * 0.04 }}
                  className="absolute top-3 right-3 z-10 flex items-center gap-1 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-md shadow-amber-500/40"
                  title="Matière complètement maîtrisée"
                >
                  <span>🏆</span>
                  100%
                </motion.div>
              )}

              <button
                type="button"
                onClick={() => onOpen(key)}
                className="relative w-full text-left p-4"
              >
                {/* Hover halo — intensifies the matière color */}
                <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${color.grad} opacity-0 group-hover:opacity-[0.08] transition-opacity duration-500`} />

                {/* Hero zone: ring-wrapped icon + label + status */}
                <div className="relative flex items-start gap-3 mb-3 pr-8">
                  <RingedIcon
                    color={color}
                    pct={masteryPct}
                    delay={0.2 + i * 0.05}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold truncate leading-tight" title={label}>{label}</p>
                    <p className="text-[10px] text-muted-foreground tabular-nums mt-0.5">
                      {chapters.length} chapitre{chapters.length > 1 ? "s" : ""} · {Math.round(totalMin)} min
                    </p>
                    {lastRevisedISO && (
                      <p className="text-[9px] text-muted-foreground/80 mt-0.5 flex items-center gap-1">
                        <FlameIcon className="h-2.5 w-2.5" />
                        {formatRelativeTime(lastRevisedISO)}
                      </p>
                    )}
                  </div>
                </div>

                {/* Smart status badge — picks tone + label based on state */}
                <StatusPill status={status} pct={masteryPct} />

                {/* Chapter mastery fingerprint — one dot per chapter */}
                {chapters.length > 0 && (
                  <div className="relative mt-3">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Empreinte</span>
                      <span className="text-[9px] font-bold tabular-nums text-foreground/70">{masteredCount}/{chapters.length}</span>
                    </div>
                    <div className="flex items-center gap-1 flex-wrap">
                      {chapters.map((ch, di) => {
                        const score = progress[ch.id]?.lastScore ?? 0;
                        const dotMastered = score >= 70;
                        const revised = !!progress[ch.id]?.lastRevisedISO;
                        return (
                          <motion.span
                            key={ch.id}
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ type: "spring", stiffness: 320, damping: 18, delay: 0.3 + i * 0.05 + di * 0.02 }}
                            title={`${ch.subject || "Sans titre"} — ${dotMastered ? "maîtrisé" : revised ? "révisé" : "à voir"}`}
                            className={`inline-block h-2 rounded-full transition-all flex-shrink-0 ${
                              dotMastered
                                ? `w-4 bg-gradient-to-r ${color.grad}`
                                : revised
                                ? "w-3 bg-amber-400/70"
                                : "w-2.5 bg-muted-foreground/25"
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Mini stats — 2 colonnes */}
                <div className="relative mt-3 grid grid-cols-2 gap-1.5">
                  <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 px-2 py-1.5">
                    <p className="text-[8px] text-emerald-700 dark:text-emerald-300 uppercase tracking-wider font-bold">Maîtrisés</p>
                    <p className="text-base font-extrabold mt-0.5 text-emerald-700 dark:text-emerald-300 tabular-nums">{masteredCount}</p>
                  </div>
                  <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 px-2 py-1.5">
                    <p className="text-[8px] text-amber-700 dark:text-amber-300 uppercase tracking-wider font-bold">À voir</p>
                    <p className="text-base font-extrabold mt-0.5 text-amber-700 dark:text-amber-300 tabular-nums">{todoCount}</p>
                  </div>
                </div>

                {/* Preview — colored bullets matching la matière */}
                {chapters.length > 0 && (
                  <div className="relative mt-3 space-y-1 pt-3 border-t border-border/40">
                    {chapters.slice(0, 2).map((ch) => {
                      const score = progress[ch.id]?.lastScore ?? 0;
                      const masteredCh = score >= 70;
                      return (
                        <div key={ch.id} className="flex items-center gap-1.5 text-[11px] text-foreground/75 truncate">
                          <span className={`h-1.5 w-1.5 rounded-full bg-gradient-to-r ${color.grad} flex-shrink-0`} />
                          <span className="truncate" title={ch.subject}>{ch.subject || "Sans titre"}</span>
                          {masteredCh && (
                            <CheckIcon className="h-2.5 w-2.5 text-emerald-500 flex-shrink-0 ml-auto" strokeWidth={3.5} />
                          )}
                        </div>
                      );
                    })}
                    {chapters.length > 2 && (
                      <p className="text-[10px] font-semibold text-muted-foreground pl-3">
                        + {chapters.length - 2} autre{chapters.length - 2 > 1 ? "s" : ""}
                      </p>
                    )}
                  </div>
                )}

                {/* Open arrow with slide — also picks up the matière color on hover */}
                <div className={`relative mt-3 flex items-center justify-end text-[11px] font-bold text-muted-foreground group-hover:text-foreground transition-colors`}>
                  <span className="group-hover:translate-x-0 transition-all">Ouvrir</span>
                  <ChevronRightIcon className="h-3.5 w-3.5 ml-1 group-hover:translate-x-1.5 transition-transform" />
                </div>
              </button>

              {showActions && (
                <div className={`absolute top-3 z-20 ${isFullyMastered ? "right-14" : "right-3"}`}>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-muted-foreground hover:text-foreground bg-background/60 hover:bg-background/90 backdrop-blur-sm opacity-0 group-hover:opacity-100 data-[state=open]:opacity-100 transition-opacity"
                        onClick={(e) => e.stopPropagation()}
                        title="Plus d'actions"
                      >
                        <MoreVerticalIcon className="h-3.5 w-3.5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-52">
                      {onRename && (
                        <DropdownMenuItem onClick={() => handleRename(key)}>
                          <Edit2Icon className="h-3.5 w-3.5 mr-2" />
                          Renommer la matière
                        </DropdownMenuItem>
                      )}
                      {onDelete && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => handleDelete(key, chapters.length > 0, chapters.length)}
                            className="text-rose-600 focus:text-rose-600 dark:text-rose-300 dark:focus:text-rose-300"
                          >
                            <Trash2Icon className="h-3.5 w-3.5 mr-2" />
                            Supprimer la matière
                          </DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Matière card helpers — ring icon, status pill, time format ─────────────

type MatiereStatusKind = "empty" | "todo" | "active" | "stagnant" | "mastered";

function matiereStatus({
  chapters,
  masteredCount,
  lastRevisedISO,
}: {
  chapters: number;
  masteredCount: number;
  lastRevisedISO?: string;
}): MatiereStatusKind {
  if (chapters === 0) return "empty";
  if (masteredCount === chapters) return "mastered";
  if (!lastRevisedISO) return "todo";
  const days = (Date.now() - new Date(lastRevisedISO).getTime()) / (1000 * 60 * 60 * 24);
  if (days > 14) return "stagnant";
  return "active";
}

function formatRelativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diff = Date.now() - then;
  if (diff < 60_000) return "à l'instant";
  const min = Math.floor(diff / 60_000);
  if (min < 60) return `il y a ${min} min`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `il y a ${hr}h`;
  const days = Math.floor(hr / 24);
  if (days === 1) return "hier";
  if (days < 7) return `il y a ${days}j`;
  if (days < 30) return `il y a ${Math.floor(days / 7)} sem.`;
  return `il y a ${Math.floor(days / 30)} mois`;
}

// Maps a palette id (from matiere-bubble) → its solid stroke class so the
// SVG mastery ring picks up the matière's signature color.
const RING_STROKE: Record<string, string> = {
  blue: "stroke-blue-500",
  violet: "stroke-violet-500",
  emerald: "stroke-emerald-500",
  amber: "stroke-amber-500",
  rose: "stroke-rose-500",
  indigo: "stroke-indigo-500",
  cyan: "stroke-cyan-500",
  fuchsia: "stroke-fuchsia-500",
};

function StatusPill({ status, pct }: { status: MatiereStatusKind; pct: number }) {
  const cfg =
    status === "mastered"
      ? { bg: "bg-emerald-500/15", text: "text-emerald-700 dark:text-emerald-300", border: "border-emerald-500/30", icon: "🏆", label: "Maîtrisé !", pulse: false }
      : status === "active"
      ? { bg: "bg-blue-500/15", text: "text-blue-700 dark:text-blue-300", border: "border-blue-500/30", icon: "🔥", label: "Actif", pulse: false }
      : status === "stagnant"
      ? { bg: "bg-amber-500/15", text: "text-amber-700 dark:text-amber-300", border: "border-amber-500/30", icon: "💤", label: "À reprendre", pulse: true }
      : status === "todo"
      ? { bg: "bg-violet-500/15", text: "text-violet-700 dark:text-violet-300", border: "border-violet-500/30", icon: "✨", label: "À démarrer", pulse: true }
      : { bg: "bg-muted/40", text: "text-muted-foreground", border: "border-border/60", icon: "📭", label: "Aucun chapitre", pulse: false };
  return (
    <div className={`relative inline-flex items-center gap-1.5 rounded-full border ${cfg.border} ${cfg.bg} px-2.5 py-0.5 text-[10px] font-bold ${cfg.text}`}>
      <span className="text-[11px] leading-none">{cfg.icon}</span>
      {cfg.label}
      {cfg.pulse && (
        <motion.span
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
          className="inline-block h-1 w-1 rounded-full bg-current ml-0.5"
        />
      )}
      {status !== "empty" && status !== "mastered" && (
        <span className="text-[9px] tabular-nums opacity-80">· {pct}%</span>
      )}
    </div>
  );
}

function RingedIcon({
  color,
  pct,
  delay = 0,
}: {
  /** matière palette entry (or fallback for "_none") */
  color: { grad: string; id?: string };
  pct: number;
  delay?: number;
}) {
  const r = 22;
  const C = 2 * Math.PI * r;
  const safe = Math.max(0, Math.min(100, pct));
  const offset = C * (1 - safe / 100);
  const strokeClass = (color.id && RING_STROKE[color.id]) || "stroke-violet-500";
  return (
    <div className="relative h-12 w-12 flex-shrink-0">
      <svg viewBox="0 0 50 50" className="absolute inset-0 -rotate-90 w-full h-full overflow-visible">
        <circle cx="25" cy="25" r={r} fill="none" strokeWidth="3" className="stroke-muted/60" />
        <motion.circle
          cx="25"
          cy="25"
          r={r}
          fill="none"
          strokeWidth="3"
          strokeLinecap="round"
          className={strokeClass}
          strokeDasharray={C}
          initial={{ strokeDashoffset: C }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.9, delay, ease: "easeOut" }}
        />
      </svg>
      <div
        className={`absolute inset-1 flex items-center justify-center rounded-full bg-gradient-to-br ${color.grad} text-white shadow-md`}
      >
        <GraduationCapIcon className="h-4 w-4" />
      </div>
    </div>
  );
}

// ─── Matière header (drill-in level) ─────────────────────────────────────────

function MatiereHeader({
  matiere,
  chapters,
  progress,
  materialsCount,
  chapterMaterialsCount,
  onLaunchStudy,
  onLaunchEvaluate,
  onOpenMatiereMaterials,
  onOpenChapterMaterials,
}: {
  matiere: string;
  chapters: LibraryTranscription[];
  progress: Record<string, ChapterProgress>;
  /** Materials count for the matière-level shared bucket. */
  materialsCount: number;
  /** Per-chapter materials count map. */
  chapterMaterialsCount: Record<string, number>;
  /** Receives a non-empty subset; UI guarantees this. */
  onLaunchStudy: (subset: LibraryTranscription[]) => void;
  onLaunchEvaluate: (subset: LibraryTranscription[]) => void;
  onOpenMatiereMaterials: () => void;
  onOpenChapterMaterials: (tr: LibraryTranscription) => void;
}) {
  const isNone = matiere === "_none";
  const label = isNone ? "Sans matière" : matiere;
  const color = isNone
    ? { grad: "from-slate-500 to-slate-600", chip: "", active: "" }
    : colorForMatiere(matiere);

  const totalMin = chapters.reduce((s, c) => s + durationToMinutes(c.duration), 0);
  const masteredCount = chapters.filter((c) => (progress[c.id]?.lastScore ?? 0) >= 70).length;
  const canAct = chapters.length > 0;
  const masteryPct = chapters.length > 0 ? Math.round((masteredCount / chapters.length) * 100) : 0;
  const masteryAnim = useAnimatedNumber(masteryPct);
  // Average lastScore across chapters that have one
  const avgScore = useMemo(() => {
    const scored = chapters
      .map((c) => progress[c.id]?.lastScore)
      .filter((s): s is number => typeof s === "number");
    if (scored.length === 0) return null;
    return Math.round(scored.reduce((a, b) => a + b, 0) / scored.length);
  }, [chapters, progress]);
  const lastRevisedISO = chapters
    .map((c) => progress[c.id]?.lastRevisedISO)
    .filter((x): x is string => Boolean(x))
    .sort()
    .pop();
  const status = matiereStatus({ chapters: chapters.length, masteredCount, lastRevisedISO });
  const statusCfg =
    status === "mastered" ? { icon: "🏆", label: "Maîtrisée" }
    : status === "active" ? { icon: "🔥", label: "Actif" }
    : status === "stagnant" ? { icon: "💤", label: "À reprendre" }
    : status === "todo" ? { icon: "✨", label: "À démarrer" }
    : { icon: "📭", label: "Vide" };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      className={`relative rounded-3xl border bg-gradient-to-br ${color.grad} text-white shadow-xl overflow-hidden`}
    >
      {/* Animated background blobs */}
      <motion.div
        animate={{ x: [0, 24, 0], y: [0, -12, 0], scale: [1, 1.08, 1] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/15 blur-3xl"
      />
      <motion.div
        animate={{ x: [0, -16, 0], y: [0, 10, 0], scale: [1, 1.1, 1] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut", delay: 2 }}
        className="pointer-events-none absolute -left-16 -bottom-16 h-56 w-56 rounded-full bg-white/10 blur-3xl"
      />
      {/* Dot pattern overlay */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)",
          backgroundSize: "22px 22px",
        }}
      />

      <div className="relative p-5 sm:p-6">
        {/* Top row: ring + title + actions */}
        <div className="flex items-start gap-4 sm:gap-5 flex-wrap">
          {/* Mastery ring */}
          <div className="relative h-20 w-20 sm:h-24 sm:w-24 flex-shrink-0">
            <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90 w-full h-full">
              <circle cx="50" cy="50" r="42" fill="none" strokeWidth="8" className="stroke-white/20" />
              <motion.circle
                cx="50" cy="50" r="42" fill="none" strokeWidth="8" strokeLinecap="round"
                className="stroke-white"
                strokeDasharray={2 * Math.PI * 42}
                initial={{ strokeDashoffset: 2 * Math.PI * 42 }}
                animate={{ strokeDashoffset: 2 * Math.PI * 42 * (1 - masteryPct / 100) }}
                transition={{ duration: 1.1, delay: 0.15, ease: "easeOut" }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl sm:text-3xl font-extrabold tabular-nums leading-none">
                {Math.round(masteryAnim)}
                <span className="text-base">%</span>
              </span>
              <span className="text-[8px] sm:text-[9px] font-bold uppercase tracking-wider opacity-80 mt-0.5">
                maîtrise
              </span>
            </div>
          </div>

          {/* Title + meta */}
          <div className="flex-1 min-w-[200px]">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider mb-2">
              <span className="text-[11px] leading-none">{statusCfg.icon}</span>
              {statusCfg.label}
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight truncate" title={label}>
              {label}
            </h2>
            <div className="flex items-center gap-2 text-xs opacity-90 mt-1 flex-wrap">
              <span className="inline-flex items-center gap-1">
                <LayersIcon className="h-3 w-3" />
                {chapters.length} chapitre{chapters.length > 1 ? "s" : ""}
              </span>
              <span className="opacity-50">·</span>
              <span className="inline-flex items-center gap-1">
                <ClockIcon className="h-3 w-3" />
                {Math.round(totalMin)} min
              </span>
              {lastRevisedISO && (
                <>
                  <span className="opacity-50">·</span>
                  <span className="inline-flex items-center gap-1">
                    <FlameIcon className="h-3 w-3" />
                    {formatRelativeTime(lastRevisedISO)}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Bulk actions */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <BulkPicker
              chapters={chapters}
              disabled={!canAct}
              triggerLabel="Réviser"
              triggerIcon={<BookOpenIcon className="h-3.5 w-3.5" />}
              actionLabel="Réviser"
              tone="violet"
              onLaunch={onLaunchStudy}
            />
            <BulkPicker
              chapters={chapters}
              disabled={!canAct}
              triggerLabel="Évaluer"
              triggerIcon={<ClipboardCheckIcon className="h-3.5 w-3.5" />}
              actionLabel="Évaluer"
              tone="amber"
              onLaunch={onLaunchEvaluate}
            />
            <DocumentsPicker
              chapters={chapters}
              matiereCount={materialsCount}
              chapterMaterialsCount={chapterMaterialsCount}
              onOpenMatiere={onOpenMatiereMaterials}
              onOpenChapter={onOpenChapterMaterials}
            />
          </div>
        </div>

        {/* Stats grid — 4 mini-tiles in glass */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-5">
          <MatiereStat icon={<LayersIcon className="h-3.5 w-3.5" />}     label="chapitres"     value={chapters.length} />
          <MatiereStat icon={<ClockIcon className="h-3.5 w-3.5" />}      label="min d'étude"   value={Math.round(totalMin)} />
          <MatiereStat icon={<StarIcon className="h-3.5 w-3.5" />}       label="maîtrisés"     value={masteredCount} suffix={chapters.length > 0 ? `/${chapters.length}` : ""} />
          <MatiereStat icon={<TrendingUpIcon className="h-3.5 w-3.5" />} label="score moyen"   value={avgScore !== null ? avgScore : null} suffix={avgScore !== null ? "%" : ""} />
        </div>
      </div>
    </motion.div>
  );
}

function MatiereStat({
  icon,
  label,
  value,
  suffix,
}: {
  icon: React.ReactNode;
  label: string;
  value: number | null;
  suffix?: string;
}) {
  const animated = useAnimatedNumber(value ?? 0);
  const display = value === null ? "—" : `${Math.round(animated)}${suffix ?? ""}`;
  return (
    <motion.div
      whileHover={{ y: -2, scale: 1.02 }}
      transition={{ type: "spring", stiffness: 280, damping: 18 }}
      className="rounded-xl bg-white/15 backdrop-blur-sm border border-white/25 px-3 py-2"
    >
      <div className="flex items-center gap-1 opacity-90">
        {icon}
        <span className="text-[9px] font-bold uppercase tracking-wider">{label}</span>
      </div>
      <p className="text-xl font-extrabold tabular-nums mt-0.5 leading-none">{display}</p>
    </motion.div>
  );
}

// ─── Bulk picker — choose all chapters or a custom subset, then launch ───────

function BulkPicker({
  chapters,
  disabled,
  triggerLabel,
  triggerIcon,
  actionLabel,
  tone,
  onLaunch,
}: {
  chapters: LibraryTranscription[];
  disabled: boolean;
  triggerLabel: string;
  triggerIcon: React.ReactNode;
  /** "Réviser" / "Évaluer" — used in the launch button label */
  actionLabel: string;
  tone: "violet" | "amber";
  onLaunch: (subset: LibraryTranscription[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set());

  // Keep the selection in sync with what's actually available — if the
  // student drills into another matière the popover should restart empty.
  useEffect(() => {
    if (open) setPicked(new Set());
  }, [open, chapters]);

  const toggle = (id: string) => {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allSelected = chapters.length > 0 && picked.size === chapters.length;
  const toggleAll = () => {
    setPicked(allSelected ? new Set() : new Set(chapters.map((c) => c.id)));
  };

  const launchAll = () => {
    onLaunch(chapters);
    setOpen(false);
  };
  const launchSelection = () => {
    if (picked.size === 0) return;
    onLaunch(chapters.filter((c) => picked.has(c.id)));
    setOpen(false);
  };

  const accent =
    tone === "violet"
      ? {
          quickGrad: "from-violet-500 to-fuchsia-500",
          quickShadow: "shadow-violet-500/30",
          checkColor: "border-violet-500 bg-violet-500",
          launchGrad: "from-violet-500 via-fuchsia-500 to-purple-500",
          launchShadow: "shadow-violet-500/30",
        }
      : {
          quickGrad: "from-amber-500 to-orange-500",
          quickShadow: "shadow-amber-500/30",
          checkColor: "border-amber-500 bg-amber-500",
          launchGrad: "from-amber-500 via-orange-500 to-rose-500",
          launchShadow: "shadow-amber-500/30",
        };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <motion.button
          type="button"
          whileHover={!disabled ? { scale: 1.04, y: -1 } : {}}
          whileTap={!disabled ? { scale: 0.96 } : {}}
          disabled={disabled}
          className="inline-flex items-center gap-1.5 rounded-xl bg-white/20 hover:bg-white/30 backdrop-blur-sm border border-white/30 px-3 py-1.5 text-xs font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {triggerIcon}
          {triggerLabel}
          <ChevronDownIcon className="h-3 w-3 opacity-80" />
        </motion.button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={6}
        className="w-80 p-0 overflow-hidden border-border/60"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        {/* Quick "all" action */}
        <div className="p-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2">
            Action rapide
          </p>
          <motion.button
            type="button"
            whileHover={{ y: -1, scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            onClick={launchAll}
            className={`w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r ${accent.quickGrad} px-3 py-2.5 text-sm font-bold text-white shadow-md ${accent.quickShadow}`}
          >
            <SparklesIcon className="h-3.5 w-3.5" />
            {actionLabel} tout · {chapters.length} cours
          </motion.button>
        </div>

        {/* Or pick a subset */}
        <div className="border-t border-border/50">
          <div className="flex items-center justify-between px-3 pt-2 pb-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Ou choisir
            </p>
            <button
              type="button"
              onClick={toggleAll}
              className="text-[10px] text-primary hover:underline underline-offset-2"
            >
              {allSelected ? "Tout désélectionner" : "Tout sélectionner"}
            </button>
          </div>
          <div className="max-h-56 overflow-y-auto px-1.5 pb-1.5 space-y-0.5">
            {chapters.map((ch) => {
              const isPicked = picked.has(ch.id);
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => toggle(ch.id)}
                  className={`w-full flex items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors ${
                    isPicked ? "bg-muted/60" : "hover:bg-muted/40"
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 flex-shrink-0 items-center justify-center rounded border-2 transition-all ${
                      isPicked ? `${accent.checkColor} text-white` : "border-border"
                    }`}
                  >
                    {isPicked && <CheckIcon className="h-2.5 w-2.5" strokeWidth={3.5} />}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold truncate">{ch.subject || "Sans titre"}</p>
                    <p className="text-[9px] text-muted-foreground tabular-nums">
                      {ch.duration} · {ch.date}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer launcher */}
        <div className="border-t border-border/50 bg-muted/20 p-2">
          <Button
            size="sm"
            disabled={picked.size === 0}
            onClick={launchSelection}
            className={`w-full gap-1.5 bg-gradient-to-r ${accent.launchGrad} hover:opacity-90 shadow-md ${accent.launchShadow} disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none`}
          >
            <CheckIcon className="h-3.5 w-3.5" />
            {actionLabel} la sélection · {picked.size}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

// ─── Documents picker — matière-level bucket OR a specific chapter ───────────
//
// Unlike BulkPicker, documents aren't "combined" — each click opens a single
// destination. So this picker is single-select with no checkboxes; clicking
// any row immediately fires onOpen* and closes the popover.

function DocumentsPicker({
  chapters,
  matiereCount,
  chapterMaterialsCount,
  onOpenMatiere,
  onOpenChapter,
}: {
  chapters: LibraryTranscription[];
  matiereCount: number;
  chapterMaterialsCount: Record<string, number>;
  onOpenMatiere: () => void;
  onOpenChapter: (tr: LibraryTranscription) => void;
}) {
  const [open, setOpen] = useState(false);

  const totalChapterDocs = useMemo(
    () => chapters.reduce((s, c) => s + (chapterMaterialsCount[c.id] ?? 0), 0),
    [chapters, chapterMaterialsCount],
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <motion.button
          type="button"
          whileHover={{ scale: 1.04, y: -1 }}
          whileTap={{ scale: 0.96 }}
          className="relative inline-flex items-center gap-1.5 rounded-xl bg-white/20 hover:bg-white/30 backdrop-blur-sm border border-white/30 px-3 py-1.5 text-xs font-bold transition-colors"
        >
          <span className="text-sm leading-none">📎</span>
          Documents
          {matiereCount + totalChapterDocs > 0 && (
            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-white text-[9px] font-bold text-foreground/80 px-1">
              {matiereCount + totalChapterDocs}
            </span>
          )}
          <ChevronDownIcon className="h-3 w-3 opacity-80" />
        </motion.button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={6}
        className="w-80 p-0 overflow-hidden border-border/60"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        {/* Quick: matière-level shared docs — heavily labeled so the student
            understands the document scopes the WHOLE matière, not one chapter. */}
        <div className="p-3">
          <div className="flex items-center gap-1.5 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Portée matière
            </span>
            <span className="text-[9px] text-muted-foreground/70">— communs à tous les chapitres</span>
          </div>
          <motion.button
            type="button"
            whileHover={{ y: -1, scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => { onOpenMatiere(); setOpen(false); }}
            className="w-full relative overflow-hidden rounded-xl bg-violet-600 px-3 py-3 text-left text-white shadow-md shadow-violet-500/30"
          >
            {/* Decorative blob */}
            <div className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-white/15 blur-2xl" />
            <div className="relative flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/25 backdrop-blur-sm border border-white/30 flex-shrink-0">
                <Share2Icon className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold leading-tight">Documents partagés</p>
                <p className="text-[10px] text-white/85 mt-0.5 inline-flex items-center gap-1">
                  <UsersIcon className="h-2.5 w-2.5" />
                  Visibles dans tous les chapitres
                </p>
              </div>
              <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-white/25 backdrop-blur-sm border border-white/30 px-2 text-xs font-bold tabular-nums flex-shrink-0">
                {matiereCount}
              </span>
            </div>
          </motion.button>
        </div>

        {/* Or pick a specific chapter — opposite scope, propre au chapitre */}
        <div className="border-t border-border/50">
          <div className="flex items-center gap-1.5 px-3 pt-2 pb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Portée chapitre
            </span>
            <span className="text-[9px] text-muted-foreground/70">— propre à un seul chapitre</span>
          </div>
          {chapters.length === 0 ? (
            <div className="px-3 py-4 text-center text-[11px] text-muted-foreground">
              Aucun chapitre dans cette matière
            </div>
          ) : (
            <div className="max-h-56 overflow-y-auto px-1.5 pb-2 space-y-0.5">
              {chapters.map((ch) => {
                const count = chapterMaterialsCount[ch.id] ?? 0;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => { onOpenChapter(ch); setOpen(false); }}
                    className="w-full flex items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-muted/60 transition-colors"
                  >
                    <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-300">
                      <BookOpenIcon className="h-3.5 w-3.5" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold truncate">{ch.subject || "Sans titre"}</p>
                      <p className="text-[9px] text-muted-foreground tabular-nums">
                        {ch.duration} · {ch.date}
                      </p>
                    </div>
                    {count > 0 ? (
                      <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-violet-500/15 border border-violet-500/30 px-1.5 text-[10px] font-bold text-violet-700 dark:text-violet-300 tabular-nums">
                        {count}
                      </span>
                    ) : (
                      <span className="text-[10px] text-muted-foreground/60">+</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

// ─── Mastery celebration overlay — bravo bubble + confetti ───────────────────

const CONGRATS_PHRASES = [
  "Bravo !",
  "Excellent !",
  "Super !",
  "Magnifique !",
  "Génial !",
  "Maîtrisé !",
];

const CONFETTI_COLORS = [
  "#8b5cf6", // violet
  "#ec4899", // pink
  "#f59e0b", // amber
  "#10b981", // emerald
  "#06b6d4", // cyan
  "#ef4444", // red
  "#fbbf24", // yellow
];

function MasteryCelebration({
  matiere,
  chapter,
  onDone,
}: {
  matiere: string;
  chapter: string;
  onDone: () => void;
}) {
  // Pick a random phrase per celebration so it doesn't feel scripted.
  const phrase = useMemo(
    () => CONGRATS_PHRASES[Math.floor(Math.random() * CONGRATS_PHRASES.length)],
    [],
  );

  // Generate confetti particles once.
  const confetti = useMemo(
    () =>
      Array.from({ length: 26 }).map((_, i) => ({
        id: i,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        x: (Math.random() - 0.5) * 320,
        y: -(120 + Math.random() * 200),
        rot: Math.random() * 720 - 360,
        delay: Math.random() * 0.15,
        size: 6 + Math.random() * 6,
        shape: i % 3 === 0 ? "circle" : i % 3 === 1 ? "square" : "triangle",
      })),
    [],
  );

  // Auto-dismiss after the animation is comfortably done.
  useEffect(() => {
    const t = setTimeout(onDone, 2800);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onDone}
      className="fixed inset-0 z-[100] flex items-end justify-center pointer-events-auto cursor-pointer pb-[12vh] px-4"
    >
      {/* Soft backdrop */}
      <div className="absolute inset-0 bg-black/30 backdrop-blur-[2px]" />

      {/* Confetti — emitted from the bubble's center, fly outward + fall */}
      <div className="relative w-0 h-0">
        {confetti.map((p) => (
          <motion.span
            key={p.id}
            initial={{ x: 0, y: 0, scale: 0, rotate: 0, opacity: 1 }}
            animate={{
              x: p.x,
              y: p.y,
              scale: 1,
              rotate: p.rot,
              opacity: [1, 1, 0],
            }}
            transition={{
              duration: 1.6,
              delay: p.delay,
              ease: [0.2, 0.8, 0.4, 1],
              opacity: { duration: 1.6, times: [0, 0.7, 1] },
            }}
            className="absolute"
            style={{
              width: p.size,
              height: p.size,
              backgroundColor: p.color,
              borderRadius: p.shape === "circle" ? "9999px" : p.shape === "square" ? "2px" : 0,
              clipPath: p.shape === "triangle" ? "polygon(50% 0%, 0% 100%, 100% 100%)" : undefined,
            }}
          />
        ))}
      </div>

      {/* Bravo bubble */}
      <motion.div
        initial={{ y: 80, scale: 0.7, opacity: 0 }}
        animate={{ y: 0, scale: 1, opacity: 1 }}
        exit={{ y: 40, scale: 0.85, opacity: 0 }}
        transition={{ type: "spring", stiffness: 280, damping: 22 }}
        className="relative z-10 max-w-md w-full"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative overflow-hidden rounded-3xl bg-emerald-600 text-white shadow-2xl ring-4 ring-white/20 p-5 sm:p-6">
          {/* Glow blobs */}
          <motion.div
            animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.55, 0.3] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-white/30 blur-3xl"
          />
          <motion.div
            animate={{ scale: [1, 1.15, 1], opacity: [0.25, 0.45, 0.25] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
            className="pointer-events-none absolute -left-12 -bottom-12 h-36 w-36 rounded-full bg-amber-300/30 blur-3xl"
          />
          {/* Dot pattern */}
          <div
            className="pointer-events-none absolute inset-0 opacity-15"
            style={{
              backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)",
              backgroundSize: "16px 16px",
            }}
          />

          <div className="relative flex items-center gap-4">
            {/* Animated check trophy */}
            <motion.div
              initial={{ scale: 0, rotate: -45 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 320, damping: 14, delay: 0.1 }}
              className="relative flex-shrink-0"
            >
              <motion.div
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
                className="absolute inset-0 rounded-2xl bg-white/40 blur-xl"
              />
              <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-2xl">
                <motion.div
                  initial={{ scale: 0, rotate: -90 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 380, damping: 14, delay: 0.25 }}
                >
                  <CheckIcon className="h-9 w-9 text-emerald-500" strokeWidth={3.5} />
                </motion.div>
              </div>
              {/* Sparkle */}
              <motion.span
                initial={{ scale: 0, rotate: 0 }}
                animate={{ scale: [0, 1.4, 1], rotate: 360 }}
                transition={{ duration: 1.2, delay: 0.4, ease: "easeOut" }}
                className="absolute -right-1 -top-1 text-amber-300"
              >
                <SparklesIcon className="h-5 w-5" />
              </motion.span>
            </motion.div>

            <div className="flex-1 min-w-0">
              <motion.p
                initial={{ y: 8, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight"
              >
                {phrase} 🎉
              </motion.p>
              <motion.p
                initial={{ y: 6, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.32 }}
                className="text-sm text-white/95 mt-0.5"
              >
                <span className="font-bold">{matiere}</span>
                <span className="text-white/70"> · </span>
                <span className="font-bold">{chapter}</span>
              </motion.p>
              <motion.p
                initial={{ y: 4, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.44 }}
                className="text-[11px] text-white/85 mt-1.5"
              >
                Chapitre maîtrisé — un pas de plus vers le sommet 💪
              </motion.p>
            </div>
          </div>

          {/* Bottom progress bar that drains, signaling the auto-dismiss */}
          <motion.div
            initial={{ width: "100%" }}
            animate={{ width: 0 }}
            transition={{ duration: 2.6, ease: "linear", delay: 0.2 }}
            className="absolute bottom-0 left-0 h-1 bg-white/40"
          />
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Inline file chip — clickable doc reference shown on chapter rows ────────

const FILE_CHIP_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  PDF:  { bg: "bg-rose-500/10",    text: "text-rose-700 dark:text-rose-300",       border: "border-rose-500/30" },
  DOC:  { bg: "bg-blue-500/10",    text: "text-blue-700 dark:text-blue-300",       border: "border-blue-500/30" },
  DOCX: { bg: "bg-blue-500/10",    text: "text-blue-700 dark:text-blue-300",       border: "border-blue-500/30" },
  TXT:  { bg: "bg-blue-500/10",    text: "text-blue-700 dark:text-blue-300",       border: "border-blue-500/30" },
  MD:   { bg: "bg-blue-500/10",    text: "text-blue-700 dark:text-blue-300",       border: "border-blue-500/30" },
  PPT:  { bg: "bg-orange-500/10",  text: "text-orange-700 dark:text-orange-300",   border: "border-orange-500/30" },
  PPTX: { bg: "bg-orange-500/10",  text: "text-orange-700 dark:text-orange-300",   border: "border-orange-500/30" },
  XLS:  { bg: "bg-emerald-500/10", text: "text-emerald-700 dark:text-emerald-300", border: "border-emerald-500/30" },
  XLSX: { bg: "bg-emerald-500/10", text: "text-emerald-700 dark:text-emerald-300", border: "border-emerald-500/30" },
  CSV:  { bg: "bg-emerald-500/10", text: "text-emerald-700 dark:text-emerald-300", border: "border-emerald-500/30" },
  PNG:  { bg: "bg-pink-500/10",    text: "text-pink-700 dark:text-pink-300",       border: "border-pink-500/30" },
  JPG:  { bg: "bg-pink-500/10",    text: "text-pink-700 dark:text-pink-300",       border: "border-pink-500/30" },
  JPEG: { bg: "bg-pink-500/10",    text: "text-pink-700 dark:text-pink-300",       border: "border-pink-500/30" },
  WEBP: { bg: "bg-pink-500/10",    text: "text-pink-700 dark:text-pink-300",       border: "border-pink-500/30" },
  SVG:  { bg: "bg-pink-500/10",    text: "text-pink-700 dark:text-pink-300",       border: "border-pink-500/30" },
  MP3:  { bg: "bg-cyan-500/10",    text: "text-cyan-700 dark:text-cyan-300",       border: "border-cyan-500/30" },
  WAV:  { bg: "bg-cyan-500/10",    text: "text-cyan-700 dark:text-cyan-300",       border: "border-cyan-500/30" },
  M4A:  { bg: "bg-cyan-500/10",    text: "text-cyan-700 dark:text-cyan-300",       border: "border-cyan-500/30" },
  MP4:  { bg: "bg-violet-500/10",  text: "text-violet-700 dark:text-violet-300",   border: "border-violet-500/30" },
  WEBM: { bg: "bg-violet-500/10",  text: "text-violet-700 dark:text-violet-300",   border: "border-violet-500/30" },
  MOV:  { bg: "bg-violet-500/10",  text: "text-violet-700 dark:text-violet-300",   border: "border-violet-500/30" },
};

function fileChipIcon(ext: string): React.ReactNode {
  const e = ext.toUpperCase();
  if (["PNG", "JPG", "JPEG", "WEBP", "GIF", "SVG", "HEIC"].includes(e)) {
    return <span className="text-[10px]">🖼</span>;
  }
  if (["MP3", "WAV", "M4A", "OGG", "FLAC", "AAC"].includes(e)) {
    return <span className="text-[10px]">🎵</span>;
  }
  if (["MP4", "WEBM", "MOV", "AVI", "MKV"].includes(e)) {
    return <span className="text-[10px]">🎬</span>;
  }
  if (["PPT", "PPTX", "ODP", "KEY"].includes(e)) {
    return <span className="text-[10px]">📊</span>;
  }
  if (["XLS", "XLSX", "ODS", "CSV"].includes(e)) {
    return <span className="text-[10px]">📈</span>;
  }
  return <span className="text-[10px]">📄</span>;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function FileChip({
  material,
  onOpen,
}: {
  material: StoredMaterial;
  onOpen: () => void;
}) {
  const tone = FILE_CHIP_COLORS[material.ext.toUpperCase()] ?? {
    bg: "bg-muted/40",
    text: "text-muted-foreground",
    border: "border-border/50",
  };
  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ y: -1, scale: 1.03 }}
      whileTap={{ scale: 0.97 }}
      onClick={(e) => { e.stopPropagation(); onOpen(); }}
      className={`group/chip inline-flex items-center gap-1 rounded-md border ${tone.bg} ${tone.text} ${tone.border} px-1.5 py-0.5 text-[10px] font-semibold max-w-[180px] hover:shadow-sm transition-all`}
      title={`${material.name} · ${formatFileSize(material.sizeBytes)}`}
    >
      {fileChipIcon(material.ext)}
      <span className="truncate flex-1 min-w-0">{material.name}</span>
      <span className={`rounded px-1 text-[8px] font-mono font-bold tabular-nums bg-background/60 ${tone.text}`}>
        {material.ext.toUpperCase()}
      </span>
    </motion.button>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
//  Trash (corbeille) — floating button + drawer
// ═══════════════════════════════════════════════════════════════════════════

function TrashFloatingButton({ count, onClick }: { count: number; onClick: () => void }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      initial={{ opacity: 0, scale: 0.6, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.6, y: 20 }}
      whileHover={{ scale: 1.06, y: -2 }}
      whileTap={{ scale: 0.94 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 rounded-full bg-slate-800 dark:bg-slate-100 px-4 py-2.5 text-white dark:text-slate-900 shadow-2xl border border-white/10 dark:border-slate-300"
      title={`Corbeille · ${count} élément${count > 1 ? "s" : ""}`}
    >
      <ArchiveIcon className="h-4 w-4" />
      <span className="text-sm font-bold">Corbeille</span>
      <motion.span
        key={count}
        initial={{ scale: 0.5 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 320 }}
        className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white shadow-sm tabular-nums"
      >
        {count}
      </motion.span>
    </motion.button>
  );
}

function trashRecency(iso: string): "today" | "week" | "older" {
  const days = (Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60 * 24);
  if (days < 1) return "today";
  if (days < 7) return "week";
  return "older";
}

function TrashDrawer({
  trash,
  onClose,
  onRestore,
  onPurge,
  onEmptyAll,
}: {
  trash: TrashedItem[];
  onClose: () => void;
  onRestore: (item: TrashedItem) => void;
  onPurge: (item: TrashedItem) => void;
  onEmptyAll: () => void;
}) {
  const [tab, setTab] = useState<"all" | "matiere" | "chapter">("all");

  // Filter by tab — chapters cascaded with a matière are hidden in their own
  // tab so we don't double-list them (they appear under the matière card).
  const visible = useMemo(() => {
    return trash.filter((t) => {
      if (tab === "matiere") return t.kind === "matiere";
      if (tab === "chapter") return t.kind === "chapter" && !t.cascade;
      // "all" — hide cascaded chapters because their matière card already
      // represents them. Standalone chapters stay visible.
      if (t.kind === "chapter" && t.cascade) return false;
      return true;
    });
  }, [trash, tab]);

  const grouped = useMemo(() => {
    const buckets: Record<"today" | "week" | "older", TrashedItem[]> = {
      today: [],
      week: [],
      older: [],
    };
    for (const t of visible) buckets[trashRecency(t.deletedAt)].push(t);
    return buckets;
  }, [visible]);

  const counts = useMemo(() => {
    let m = 0;
    let c = 0;
    for (const t of trash) {
      if (t.kind === "matiere") m++;
      else if (!t.cascade) c++;
    }
    return { matiere: m, chapter: c, total: m + c };
  }, [trash]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex justify-end"
    >
      <motion.div
        initial={{ x: 480 }}
        animate={{ x: 0 }}
        exit={{ x: 480 }}
        transition={{ type: "spring", stiffness: 280, damping: 28 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md h-full bg-background border-l border-border shadow-2xl flex flex-col"
      >
        {/* Header */}
        <div className="relative bg-slate-800 px-5 py-4 text-white overflow-hidden flex-shrink-0">
          <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -left-8 -bottom-8 h-28 w-28 rounded-full bg-rose-500/15 blur-2xl" />
          <div className="relative flex items-start justify-between">
            <div className="flex items-center gap-3">
              <motion.div
                initial={{ scale: 0.7, rotate: -12 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 240, damping: 14 }}
                className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm border border-white/25 shadow-lg"
              >
                <ArchiveIcon className="h-5 w-5" />
              </motion.div>
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 backdrop-blur-sm border border-white/25 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider mb-1">
                  Archive
                </span>
                <h2 className="text-xl font-extrabold leading-tight">Corbeille</h2>
                <p className="text-[11px] text-white/75 mt-0.5">
                  {counts.total} élément{counts.total > 1 ? "s" : ""} archivé{counts.total > 1 ? "s" : ""}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-white/15 hover:bg-white/25 transition-colors"
            >
              <XIcon className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 px-3 pt-3 border-b border-border/60 flex-shrink-0">
          {([
            { id: "all" as const,     label: "Tout",      count: counts.total },
            { id: "matiere" as const, label: "Matières", count: counts.matiere },
            { id: "chapter" as const, label: "Chapitres", count: counts.chapter },
          ]).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`relative inline-flex items-center gap-1.5 rounded-t-lg px-3 py-2 text-xs font-bold transition-colors ${
                tab === t.id
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label}
              <span className="text-[10px] tabular-nums opacity-70">({t.count})</span>
              {tab === t.id && (
                <motion.span
                  layoutId="trash-tab-underline"
                  className="absolute -bottom-px left-0 right-0 h-[2px] bg-violet-600 rounded-full"
                />
              )}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3">
          {visible.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-border/40 py-14 text-center">
              <ArchiveIcon className="mx-auto h-9 w-9 text-muted-foreground/40" />
              <p className="mt-3 text-sm font-bold">La corbeille est vide</p>
              <p className="mt-1 text-[11px] text-muted-foreground max-w-xs mx-auto">
                Les chapitres et matières archivés apparaîtront ici. Tu peux les restaurer ou les supprimer définitivement à tout moment.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {([
                { key: "today" as const, label: "Aujourd'hui" },
                { key: "week" as const,  label: "Cette semaine" },
                { key: "older" as const, label: "Plus anciens" },
              ]).map((sec) => {
                const items = grouped[sec.key];
                if (items.length === 0) return null;
                return (
                  <div key={sec.key}>
                    <div className="flex items-center gap-2 mb-2 px-1">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
                        {sec.label}
                      </span>
                      <span className="text-[9px] text-muted-foreground/70">·&nbsp;{items.length}</span>
                      <div className="flex-1 h-px bg-border/40 ml-1" />
                    </div>
                    <AnimatePresence initial={false}>
                      <div className="space-y-1.5">
                        {items.map((t) =>
                          t.kind === "matiere" ? (
                            <TrashMatiereCard
                              key={`m-${t.name}-${t.deletedAt}`}
                              item={t}
                              cascadedChapters={trash.filter(
                                (x): x is Extract<TrashedItem, { kind: "chapter" }> =>
                                  x.kind === "chapter" &&
                                  x.cascade?.matiereName === t.name &&
                                  t.cascadedChapterIds.includes(x.data.id),
                              )}
                              onRestore={() => onRestore(t)}
                              onPurge={() => onPurge(t)}
                            />
                          ) : (
                            <TrashChapterRow
                              key={`c-${t.data.id}-${t.deletedAt}`}
                              item={t}
                              onRestore={() => onRestore(t)}
                              onPurge={() => onPurge(t)}
                            />
                          ),
                        )}
                      </div>
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-border bg-muted/30 p-3 flex items-center justify-between flex-shrink-0">
          <p className="text-[10px] text-muted-foreground">
            Stockage local · réversible tant qu'ils sont ici
          </p>
          {trash.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 border-rose-500/40 text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:hover:text-rose-300"
              onClick={() => {
                if (window.confirm("Vider entièrement la corbeille ? Cette action est définitive.")) {
                  onEmptyAll();
                }
              }}
            >
              <TrashIcon className="h-3.5 w-3.5" />
              Vider la corbeille
            </Button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

function TrashChapterRow({
  item,
  onRestore,
  onPurge,
}: {
  item: Extract<TrashedItem, { kind: "chapter" }>;
  onRestore: () => void;
  onPurge: () => void;
}) {
  const matiere = item.data.courseSubjectLabel?.trim();
  const color = matiere
    ? colorForMatiere(matiere)
    : { grad: "from-slate-400 to-slate-500", chip: "", active: "" };
  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -12, height: 0 }}
      transition={{ type: "spring", stiffness: 280, damping: 24 }}
      className="group/trash flex items-center gap-3 rounded-xl border border-border/60 bg-card hover:bg-muted/40 hover:border-border px-3 py-2 transition-all"
    >
      <div className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${color.grad} text-white shadow-sm opacity-80`}>
        <BookOpenIcon className="h-4 w-4" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold truncate">{item.data.subject || "Sans titre"}</p>
        <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-muted-foreground flex-wrap">
          {matiere && (
            <span className={`font-bold uppercase tracking-wider bg-gradient-to-r ${color.grad} bg-clip-text text-transparent`}>
              {matiere}
            </span>
          )}
          {matiere && <span className="opacity-40">·</span>}
          <span>{item.data.duration}</span>
          <span className="opacity-40">·</span>
          <span>archivé {formatRelativeTime(item.deletedAt)}</span>
        </div>
      </div>
      <div className="flex items-center gap-1 flex-shrink-0 opacity-70 group-hover/trash:opacity-100 transition-opacity">
        <Button
          size="icon"
          variant="ghost"
          className="h-8 w-8 hover:bg-emerald-500/10 hover:text-emerald-700 dark:hover:text-emerald-300"
          onClick={onRestore}
          title="Restaurer"
        >
          <RotateCcwIcon className="h-3.5 w-3.5" />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          className="h-8 w-8 hover:bg-rose-500/10 hover:text-rose-700 dark:hover:text-rose-300"
          onClick={() => {
            if (window.confirm(`Supprimer définitivement « ${item.data.subject ?? "Sans titre"} » ?\nCette action est irréversible.`)) {
              onPurge();
            }
          }}
          title="Supprimer définitivement"
        >
          <Trash2Icon className="h-3.5 w-3.5" />
        </Button>
      </div>
    </motion.div>
  );
}

function TrashMatiereCard({
  item,
  cascadedChapters,
  onRestore,
  onPurge,
}: {
  item: Extract<TrashedItem, { kind: "matiere" }>;
  cascadedChapters: Extract<TrashedItem, { kind: "chapter" }>[];
  onRestore: () => void;
  onPurge: () => void;
}) {
  const isNone = item.name === "_none";
  const color = isNone
    ? { grad: "from-slate-400 to-slate-600", chip: "", active: "" }
    : colorForMatiere(item.name);
  const label = isNone ? "Sans matière" : item.name;
  const [expanded, setExpanded] = useState(false);
  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -12, height: 0 }}
      transition={{ type: "spring", stiffness: 280, damping: 24 }}
      className="group/trash overflow-hidden rounded-xl border border-border/60 bg-card hover:border-border transition-all"
    >
      {/* Top color strip */}
      <div className={`h-1 bg-gradient-to-r ${color.grad} opacity-70`} />
      <div className="px-3 py-2.5">
        <div className="flex items-center gap-3">
          <div className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${color.grad} text-white shadow-md opacity-90`}>
            <GraduationCapIcon className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="text-sm font-bold truncate">{label}</p>
              {cascadedChapters.length > 0 && (
                <Badge className="text-[9px] h-4 gap-1 bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30">
                  +{cascadedChapters.length} chapitre{cascadedChapters.length > 1 ? "s" : ""}
                </Badge>
              )}
            </div>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              archivée {formatRelativeTime(item.deletedAt)}
            </p>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0 opacity-70 group-hover/trash:opacity-100 transition-opacity">
            {cascadedChapters.length > 0 && (
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 hover:bg-muted"
                onClick={() => setExpanded((e) => !e)}
                title={expanded ? "Masquer les chapitres" : "Voir les chapitres"}
              >
                <ChevronDownIcon className={`h-3.5 w-3.5 transition-transform ${expanded ? "rotate-180" : ""}`} />
              </Button>
            )}
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8 hover:bg-emerald-500/10 hover:text-emerald-700 dark:hover:text-emerald-300"
              onClick={onRestore}
              title={`Restaurer la matière${cascadedChapters.length > 0 ? ` et ses ${cascadedChapters.length} chapitres` : ""}`}
            >
              <RotateCcwIcon className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8 hover:bg-rose-500/10 hover:text-rose-700 dark:hover:text-rose-300"
              onClick={() => {
                const msg = cascadedChapters.length > 0
                  ? `Supprimer définitivement « ${label} » et ses ${cascadedChapters.length} chapitre${cascadedChapters.length > 1 ? "s" : ""} ?\nCette action est irréversible.`
                  : `Supprimer définitivement « ${label} » ?\nCette action est irréversible.`;
                if (window.confirm(msg)) onPurge();
              }}
              title="Supprimer définitivement"
            >
              <Trash2Icon className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {/* Cascaded chapters preview */}
        <AnimatePresence initial={false}>
          {expanded && cascadedChapters.length > 0 && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="mt-2.5 ml-12 space-y-1 pl-3 border-l-2 border-border/40">
                {cascadedChapters.map((c) => (
                  <div
                    key={c.data.id}
                    className="flex items-center gap-1.5 text-[11px] text-foreground/70"
                  >
                    <span className={`h-1.5 w-1.5 rounded-full bg-gradient-to-r ${color.grad} flex-shrink-0`} />
                    <span className="truncate">{c.data.subject || "Sans titre"}</span>
                    <span className="ml-auto text-[9px] text-muted-foreground/70">{c.data.duration}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
