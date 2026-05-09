"use client";

/**
 * mindmap-explorer.tsx
 *
 * A student-friendly mind map with:
 *   • Edit mode      → rename / add / delete nodes inline
 *   • Quiz mode      → leaves are hidden; click to reveal (memory test)
 *   • Focus mode     → click a branch to dim the others
 *   • Status dots    → cycle each node: ø → "à réviser" → "maîtrisé"
 *   • Search (⌘K)    → fuzzy-find any node, jumps & highlights
 *   • Pan & zoom     → drag the canvas, +/-/0 keyboard shortcuts
 *   • Settings drawer → theme, density, connection style
 *
 * State is kept local — the caller passes an initial tree and the component
 * owns the editable copy. Resetting via the settings panel rehydrates from
 * the original prop.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ZoomInIcon,
  ZoomOutIcon,
  ScanIcon,
  SearchIcon,
  SettingsIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
  XIcon,
  CheckIcon,
  EyeIcon,
  EyeOffIcon,
  TargetIcon,
  RefreshCwIcon,
  PaletteIcon,
  Layers3Icon,
  GitBranchIcon,
  HelpCircleIcon,
  SparklesIcon,
  ChevronRightIcon,
  CornerDownRightIcon,
  KeyboardIcon,
  Maximize2Icon,
  Minimize2Icon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

// ═══════════════════════════════════════════════════════════════════════════
//  Types
// ═══════════════════════════════════════════════════════════════════════════

export interface MindNode {
  label: string;
  children?: MindNode[];
}

type NodePath = number[];
type NodeKey = string;

type NodeStatus = "review" | "mastered";
type MindTheme = "vivid" | "pastel" | "mono";
type MindDensity = "compact" | "normal" | "spacious";
type MindConnections = "curves" | "straight";
type LineThickness = "slim" | "medium" | "bold";

const THICKNESS_MAP: Record<LineThickness, { branch: number; leaf: number }> = {
  slim:   { branch: 4,   leaf: 2.25 },
  medium: { branch: 6,   leaf: 3.5 },
  bold:   { branch: 8.5, leaf: 5 },
};

// ═══════════════════════════════════════════════════════════════════════════
//  Palettes
// ═══════════════════════════════════════════════════════════════════════════

interface PaletteEntry {
  stroke: string;
  grad: string;
  text: string;
  bg: string;
  border: string;
}

const PALETTES: Record<MindTheme, PaletteEntry[]> = {
  vivid: [
    { stroke: "#3b82f6", grad: "from-blue-500 to-cyan-500",       text: "text-blue-700 dark:text-blue-200",       bg: "bg-blue-500/10",    border: "border-blue-500/30" },
    { stroke: "#10b981", grad: "from-emerald-500 to-teal-500",    text: "text-emerald-700 dark:text-emerald-200", bg: "bg-emerald-500/10", border: "border-emerald-500/30" },
    { stroke: "#f59e0b", grad: "from-amber-500 to-orange-500",    text: "text-amber-700 dark:text-amber-200",     bg: "bg-amber-500/10",   border: "border-amber-500/30" },
    { stroke: "#ec4899", grad: "from-pink-500 to-rose-500",       text: "text-pink-700 dark:text-pink-200",       bg: "bg-pink-500/10",    border: "border-pink-500/30" },
    { stroke: "#8b5cf6", grad: "from-violet-500 to-purple-500",   text: "text-violet-700 dark:text-violet-200",   bg: "bg-violet-500/10",  border: "border-violet-500/30" },
    { stroke: "#06b6d4", grad: "from-cyan-500 to-sky-500",        text: "text-cyan-700 dark:text-cyan-200",       bg: "bg-cyan-500/10",    border: "border-cyan-500/30" },
  ],
  pastel: [
    { stroke: "#93c5fd", grad: "from-blue-300 to-cyan-300",       text: "text-blue-800 dark:text-blue-200",       bg: "bg-blue-300/15",    border: "border-blue-300/40" },
    { stroke: "#86efac", grad: "from-emerald-300 to-teal-300",    text: "text-emerald-800 dark:text-emerald-200", bg: "bg-emerald-300/15", border: "border-emerald-300/40" },
    { stroke: "#fcd34d", grad: "from-amber-300 to-yellow-300",    text: "text-amber-800 dark:text-amber-200",     bg: "bg-amber-300/15",   border: "border-amber-300/40" },
    { stroke: "#f9a8d4", grad: "from-pink-300 to-rose-300",       text: "text-pink-800 dark:text-pink-200",       bg: "bg-pink-300/15",    border: "border-pink-300/40" },
    { stroke: "#c4b5fd", grad: "from-violet-300 to-purple-300",   text: "text-violet-800 dark:text-violet-200",   bg: "bg-violet-300/15",  border: "border-violet-300/40" },
    { stroke: "#a5f3fc", grad: "from-cyan-300 to-sky-300",        text: "text-cyan-800 dark:text-cyan-200",       bg: "bg-cyan-300/15",    border: "border-cyan-300/40" },
  ],
  mono: [
    { stroke: "#475569", grad: "from-slate-500 to-slate-700",     text: "text-slate-700 dark:text-slate-200",     bg: "bg-slate-500/10",   border: "border-slate-500/30" },
    { stroke: "#334155", grad: "from-slate-600 to-slate-800",     text: "text-slate-800 dark:text-slate-100",     bg: "bg-slate-600/10",   border: "border-slate-600/30" },
    { stroke: "#64748b", grad: "from-slate-400 to-slate-600",     text: "text-slate-600 dark:text-slate-300",     bg: "bg-slate-400/10",   border: "border-slate-400/30" },
    { stroke: "#1e293b", grad: "from-slate-700 to-slate-900",     text: "text-slate-800 dark:text-slate-100",     bg: "bg-slate-700/10",   border: "border-slate-700/30" },
    { stroke: "#94a3b8", grad: "from-slate-400 to-slate-500",     text: "text-slate-600 dark:text-slate-300",     bg: "bg-slate-400/10",   border: "border-slate-400/30" },
    { stroke: "#0f172a", grad: "from-slate-800 to-slate-950",     text: "text-slate-900 dark:text-slate-100",     bg: "bg-slate-800/10",   border: "border-slate-800/30" },
  ],
};

const DENSITY: Record<MindDensity, { Rb: number; Rl: number; padding: number }> = {
  compact:  { Rb: 220, Rl: 150, padding: 110 },
  normal:   { Rb: 280, Rl: 195, padding: 130 },
  spacious: { Rb: 360, Rl: 240, padding: 160 },
};

// ═══════════════════════════════════════════════════════════════════════════
//  Tree helpers
// ═══════════════════════════════════════════════════════════════════════════

function pathKey(path: NodePath): NodeKey {
  return path.length === 0 ? "root" : path.join("-");
}

function clone(node: MindNode): MindNode {
  return { label: node.label, children: node.children?.map(clone) };
}

function walkAll(root: MindNode, fn: (n: MindNode, path: NodePath) => void) {
  const visit = (n: MindNode, path: NodePath) => {
    fn(n, path);
    n.children?.forEach((c, i) => visit(c, [...path, i]));
  };
  visit(root, []);
}

function updateNode(root: MindNode, path: NodePath, fn: (n: MindNode) => MindNode): MindNode {
  if (path.length === 0) return fn(root);
  const [head, ...rest] = path;
  return {
    ...root,
    children: root.children?.map((c, i) => (i === head ? updateNode(c, rest, fn) : c)),
  };
}

function removeAt(root: MindNode, path: NodePath): MindNode {
  if (path.length === 0) return root;
  const parentPath = path.slice(0, -1);
  const idx = path[path.length - 1];
  return updateNode(root, parentPath, (n) => ({
    ...n,
    children: n.children?.filter((_, i) => i !== idx),
  }));
}

function addChildAt(root: MindNode, parentPath: NodePath, label: string): MindNode {
  return updateNode(root, parentPath, (n) => ({
    ...n,
    children: [...(n.children ?? []), { label }],
  }));
}

function setLabelAt(root: MindNode, path: NodePath, label: string): MindNode {
  return updateNode(root, path, (n) => ({ ...n, label }));
}

// ═══════════════════════════════════════════════════════════════════════════
//  Main component
// ═══════════════════════════════════════════════════════════════════════════

interface MindMapExplorerProps {
  root: MindNode;
}

export function MindMapExplorer({ root: initialRoot }: MindMapExplorerProps) {
  const [root, setRoot] = useState<MindNode>(() => clone(initialRoot));
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  const [theme, setTheme] = useState<MindTheme>("vivid");
  const [density, setDensity] = useState<MindDensity>("normal");
  const [connections, setConnections] = useState<MindConnections>("curves");
  const [lineThickness, setLineThickness] = useState<LineThickness>("medium");

  const [editMode, setEditMode] = useState(false);
  const [quizMode, setQuizMode] = useState(false);
  const [focusIdx, setFocusIdx] = useState<number | null>(null);

  const [showSettings, setShowSettings] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [highlightedKey, setHighlightedKey] = useState<NodeKey | null>(null);

  const [statuses, setStatuses] = useState<Record<NodeKey, NodeStatus>>({});
  const [revealed, setRevealed] = useState<Set<NodeKey>>(new Set());
  const [editingPath, setEditingPath] = useState<NodePath | null>(null);
  const [isMaximized, setIsMaximized] = useState(false);
  // Per-node positional offset so users can drag nodes to reorganize the map.
  // Branch offsets propagate to their leaves; leaves can then be nudged
  // independently on top of that.
  const [offsets, setOffsets] = useState<Record<NodeKey, { dx: number; dy: number }>>({});

  // Re-hydrate when caller swaps the chapter
  useEffect(() => {
    setRoot(clone(initialRoot));
    setStatuses({});
    setRevealed(new Set());
    setEditingPath(null);
    setFocusIdx(null);
    setPan({ x: 0, y: 0 });
    setZoom(1);
    setOffsets({});
  }, [initialRoot]);

  const setOffsetFor = useCallback((key: NodeKey, off: { dx: number; dy: number }) => {
    setOffsets((prev) => ({ ...prev, [key]: off }));
  }, []);

  const resetOffsets = useCallback(() => {
    setOffsets({});
    toast.success("Positions réinitialisées");
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName ?? "";
      const inField = tag === "INPUT" || tag === "TEXTAREA";
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setShowSearch(true);
        return;
      }
      if (inField) return;
      if (e.key === "Escape") {
        if (editingPath) setEditingPath(null);
        else if (showSearch) setShowSearch(false);
        else if (showSettings) setShowSettings(false);
        else if (focusIdx !== null) setFocusIdx(null);
        else if (isMaximized) setIsMaximized(false);
        return;
      }
      if (e.key === "+" || e.key === "=") setZoom((z) => Math.min(2.5, +(z + 0.15).toFixed(2)));
      else if (e.key === "-" || e.key === "_") setZoom((z) => Math.max(0.4, +(z - 0.15).toFixed(2)));
      else if (e.key === "0") {
        setZoom(1);
        setPan({ x: 0, y: 0 });
      } else if (e.key.toLowerCase() === "e") setEditMode((m) => !m);
      else if (e.key.toLowerCase() === "q") setQuizMode((m) => !m);
      else if (e.key.toLowerCase() === "f") setIsMaximized((m) => !m);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [editingPath, showSettings, showSearch, focusIdx, isMaximized]);

  // Operations
  const cycleStatus = useCallback((key: NodeKey) => {
    setStatuses((prev) => {
      const cur = prev[key];
      const next: NodeStatus | null = cur === undefined ? "review" : cur === "review" ? "mastered" : null;
      const out = { ...prev };
      if (next === null) delete out[key];
      else out[key] = next;
      return out;
    });
  }, []);

  const reveal = useCallback((key: NodeKey) => {
    setRevealed((prev) => {
      if (prev.has(key)) return prev;
      const next = new Set(prev);
      next.add(key);
      return next;
    });
  }, []);

  const handleAddChild = useCallback((parentPath: NodePath) => {
    setRoot((r) => addChildAt(r, parentPath, "Nouveau"));
    toast.success("Nœud ajouté");
  }, []);

  const handleDelete = useCallback((path: NodePath) => {
    if (path.length === 0) {
      toast.error("Le nœud central ne peut pas être supprimé");
      return;
    }
    setRoot((r) => removeAt(r, path));
    setEditingPath(null);
    toast.success("Nœud supprimé");
  }, []);

  const handleRename = useCallback((path: NodePath, label: string) => {
    setRoot((r) => setLabelAt(r, path, label.trim() || "Sans titre"));
  }, []);

  const handleResetTree = useCallback(() => {
    setRoot(clone(initialRoot));
    setStatuses({});
    setRevealed(new Set());
    setEditingPath(null);
    toast.success("Mind map réinitialisée");
  }, [initialRoot]);

  // Stats
  const { totalLeaves, masteredCount, reviewCount } = useMemo(() => {
    let leaves = 0;
    let mastered = 0;
    let review = 0;
    walkAll(root, (n, p) => {
      if (p.length > 0 && (!n.children || n.children.length === 0)) leaves++;
      const s = statuses[pathKey(p)];
      if (s === "mastered") mastered++;
      else if (s === "review") review++;
    });
    return { totalLeaves: leaves, masteredCount: mastered, reviewCount: review };
  }, [root, statuses]);

  const searchResults = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return [];
    const out: { label: string; path: NodePath }[] = [];
    walkAll(root, (n, p) => {
      if (n.label.toLowerCase().includes(q)) out.push({ label: n.label, path: p });
    });
    return out.slice(0, 8);
  }, [root, searchQuery]);

  const palette = PALETTES[theme];
  const dconf = DENSITY[density];

  return (
    <div className="relative w-full">
      <ModeBadgesBar
        editMode={editMode}
        quizMode={quizMode}
        focusLabel={focusIdx !== null ? root.children?.[focusIdx]?.label : null}
        revealedCount={revealed.size}
        totalLeaves={totalLeaves}
        masteredCount={masteredCount}
        reviewCount={reviewCount}
        onClearEdit={() => setEditMode(false)}
        onClearQuiz={() => { setQuizMode(false); setRevealed(new Set()); }}
        onClearFocus={() => setFocusIdx(null)}
        onResetReveal={() => setRevealed(new Set())}
      />

      <div
        className={
          isMaximized
            ? "fixed inset-0 z-40 bg-background/98 backdrop-blur-md p-3 sm:p-4 hidden md:flex flex-col"
            : "hidden md:block relative"
        }
      >
        <RadialCanvas
          root={root}
          palette={palette}
          dconf={dconf}
          connections={connections}
          lineThickness={lineThickness}
          zoom={zoom}
          pan={pan}
          setPan={setPan}
          editMode={editMode}
          quizMode={quizMode}
          focusIdx={focusIdx}
          statuses={statuses}
          revealed={revealed}
          highlightedKey={highlightedKey}
          editingPath={editingPath}
          isMaximized={isMaximized}
          offsets={offsets}
          setOffsetFor={setOffsetFor}
          onClickBranch={(idx) => {
            if (editMode) return;
            setFocusIdx((c) => (c === idx ? null : idx));
          }}
          onCycleStatus={cycleStatus}
          onReveal={reveal}
          onStartEdit={(path) => setEditingPath(path)}
          onCommitEdit={(path, label) => { handleRename(path, label); setEditingPath(null); }}
          onCancelEdit={() => setEditingPath(null)}
          onAddChild={handleAddChild}
          onDelete={handleDelete}
        />
        <Toolbar
          zoom={zoom}
          editMode={editMode}
          quizMode={quizMode}
          panActive={pan.x !== 0 || pan.y !== 0 || zoom !== 1}
          focusActive={focusIdx !== null}
          isMaximized={isMaximized}
          onZoomIn={() => setZoom((z) => Math.min(2.5, +(z + 0.15).toFixed(2)))}
          onZoomOut={() => setZoom((z) => Math.max(0.4, +(z - 0.15).toFixed(2)))}
          onFit={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}
          onToggleMaximize={() => setIsMaximized((m) => !m)}
          onToggleEdit={() => {
            setEditMode((m) => !m);
            if (!editMode) { setQuizMode(false); setFocusIdx(null); }
          }}
          onToggleQuiz={() => {
            setQuizMode((m) => !m);
            if (!quizMode) { setEditMode(false); setRevealed(new Set()); }
          }}
          onClearFocus={() => setFocusIdx(null)}
          onSearch={() => setShowSearch(true)}
          onSettings={() => setShowSettings(true)}
        />
      </div>

      {/* Mobile fallback */}
      <div className="md:hidden">
        <StackedFallback
          root={root}
          palette={palette}
          statuses={statuses}
          quizMode={quizMode}
          revealed={revealed}
          onCycleStatus={cycleStatus}
          onReveal={reveal}
        />
      </div>

      <AnimatePresence>
        {showSettings && (
          <SettingsPanel
            theme={theme}
            density={density}
            connections={connections}
            lineThickness={lineThickness}
            setTheme={setTheme}
            setDensity={setDensity}
            setConnections={setConnections}
            setLineThickness={setLineThickness}
            hasCustomPositions={Object.keys(offsets).length > 0}
            onResetPositions={resetOffsets}
            onClose={() => setShowSettings(false)}
            onResetTree={handleResetTree}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showSearch && (
          <SearchOverlay
            query={searchQuery}
            setQuery={setSearchQuery}
            results={searchResults}
            onClose={() => { setShowSearch(false); setSearchQuery(""); }}
            onPick={(path) => {
              setHighlightedKey(pathKey(path));
              setTimeout(() => setHighlightedKey(null), 2200);
              setShowSearch(false);
              setSearchQuery("");
              if (path.length === 1) setFocusIdx(path[0]);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
//  Top mode badges bar
// ═══════════════════════════════════════════════════════════════════════════

function ModeBadgesBar({
  editMode, quizMode, focusLabel,
  revealedCount, totalLeaves, masteredCount, reviewCount,
  onClearEdit, onClearQuiz, onClearFocus, onResetReveal,
}: {
  editMode: boolean;
  quizMode: boolean;
  focusLabel: string | null | undefined;
  revealedCount: number;
  totalLeaves: number;
  masteredCount: number;
  reviewCount: number;
  onClearEdit: () => void;
  onClearQuiz: () => void;
  onClearFocus: () => void;
  onResetReveal: () => void;
}) {
  const showProgressChips = masteredCount > 0 || reviewCount > 0;
  if (!editMode && !quizMode && !focusLabel && !showProgressChips) return null;

  return (
    <div className="mb-3 flex flex-wrap items-center gap-2">
      {editMode && (
        <ModeBadge tone="violet" icon={<PencilIcon className="h-3 w-3" />} label="Mode édition" onClose={onClearEdit} />
      )}
      {quizMode && (
        <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-bold text-amber-700 dark:text-amber-300">
          <EyeOffIcon className="h-3 w-3" />
          Quiz · {revealedCount}/{totalLeaves}
          <button onClick={onResetReveal} className="ml-1.5 text-amber-600/80 hover:text-amber-700 dark:text-amber-300/80" title="Tout cacher">
            <RefreshCwIcon className="h-3 w-3" />
          </button>
          <button onClick={onClearQuiz} className="text-amber-600/80 hover:text-amber-700 dark:text-amber-300/80" title="Quitter le quiz">
            <XIcon className="h-3 w-3" />
          </button>
        </div>
      )}
      {focusLabel && (
        <ModeBadge tone="blue" icon={<TargetIcon className="h-3 w-3" />} label={`Focus · ${focusLabel}`} onClose={onClearFocus} />
      )}
      {showProgressChips && (
        <>
          {masteredCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
              <CheckIcon className="h-2.5 w-2.5" /> {masteredCount} maîtrisé{masteredCount > 1 ? "s" : ""}
            </span>
          )}
          {reviewCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
              <CornerDownRightIcon className="h-2.5 w-2.5" /> {reviewCount} à réviser
            </span>
          )}
        </>
      )}
    </div>
  );
}

function ModeBadge({
  tone, icon, label, onClose,
}: { tone: "violet" | "blue"; icon: React.ReactNode; label: string; onClose: () => void }) {
  const c =
    tone === "violet"
      ? "border-violet-500/40 bg-violet-500/10 text-violet-700 dark:text-violet-300"
      : "border-blue-500/40 bg-blue-500/10 text-blue-700 dark:text-blue-300";
  return (
    <div className={`inline-flex items-center gap-1.5 rounded-full border ${c} px-2.5 py-1 text-[11px] font-bold`}>
      {icon}
      {label}
      <button onClick={onClose} className="ml-1 opacity-70 hover:opacity-100" title="Quitter ce mode">
        <XIcon className="h-3 w-3" />
      </button>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
//  Toolbar (floating, top-right)
// ═══════════════════════════════════════════════════════════════════════════

function Toolbar({
  zoom, editMode, quizMode, panActive, focusActive, isMaximized,
  onZoomIn, onZoomOut, onFit, onToggleMaximize, onToggleEdit, onToggleQuiz, onClearFocus, onSearch, onSettings,
}: {
  zoom: number;
  editMode: boolean;
  quizMode: boolean;
  panActive: boolean;
  focusActive: boolean;
  isMaximized: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
  onToggleMaximize: () => void;
  onToggleEdit: () => void;
  onToggleQuiz: () => void;
  onClearFocus: () => void;
  onSearch: () => void;
  onSettings: () => void;
}) {
  return (
    <div
      data-mind-toolbar
      className="absolute top-3 right-3 z-30 flex flex-col gap-1 rounded-2xl border border-border/60 bg-background/95 backdrop-blur-md shadow-lg p-1.5"
    >
      {/* Zoom group */}
      <ToolbarButton onClick={onZoomIn} title="Zoom + (touche +)">
        <ZoomInIcon className="h-3.5 w-3.5" />
      </ToolbarButton>
      <div className="text-center text-[9px] font-mono font-bold text-muted-foreground tabular-nums px-1 py-0.5">
        {Math.round(zoom * 100)}%
      </div>
      <ToolbarButton onClick={onZoomOut} title="Zoom − (touche −)">
        <ZoomOutIcon className="h-3.5 w-3.5" />
      </ToolbarButton>
      <ToolbarButton onClick={onFit} title="Ajuster (touche 0)" disabled={!panActive}>
        <ScanIcon className="h-3.5 w-3.5" />
      </ToolbarButton>
      <ToolbarButton
        onClick={onToggleMaximize}
        title={isMaximized ? "Réduire (F ou Échap)" : "Plein écran (touche F)"}
        active={isMaximized}
        activeTone="violet"
      >
        {isMaximized ? <Minimize2Icon className="h-3.5 w-3.5" /> : <Maximize2Icon className="h-3.5 w-3.5" />}
      </ToolbarButton>

      <ToolbarDivider />

      <ToolbarButton onClick={onSearch} title="Rechercher (⌘K)">
        <SearchIcon className="h-3.5 w-3.5" />
      </ToolbarButton>

      <ToolbarDivider />

      {/* Modes */}
      <ToolbarButton
        onClick={onToggleEdit}
        active={editMode}
        activeTone="violet"
        title="Mode édition (E)"
      >
        <PencilIcon className="h-3.5 w-3.5" />
      </ToolbarButton>
      <ToolbarButton
        onClick={onToggleQuiz}
        active={quizMode}
        activeTone="amber"
        title="Mode quiz (Q)"
      >
        <EyeOffIcon className="h-3.5 w-3.5" />
      </ToolbarButton>

      {focusActive && (
        <>
          <ToolbarDivider />
          <ToolbarButton onClick={onClearFocus} title="Quitter le focus (Échap)">
            <XIcon className="h-3.5 w-3.5" />
          </ToolbarButton>
        </>
      )}

      <ToolbarDivider />

      <ToolbarButton onClick={onSettings} title="Paramètres">
        <SettingsIcon className="h-3.5 w-3.5" />
      </ToolbarButton>
    </div>
  );
}

function ToolbarButton({
  children, onClick, title, active, activeTone, disabled,
}: {
  children: React.ReactNode;
  onClick: () => void;
  title?: string;
  active?: boolean;
  activeTone?: "violet" | "amber";
  disabled?: boolean;
}) {
  const activeClass =
    active && activeTone === "violet"
      ? "bg-violet-600 text-white shadow-md shadow-violet-500/30"
      : active && activeTone === "amber"
      ? "bg-amber-600 text-white shadow-md shadow-amber-500/30"
      : "text-muted-foreground hover:bg-muted hover:text-foreground";
  return (
    <button
      onClick={onClick}
      title={title}
      disabled={disabled}
      className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition-all disabled:opacity-30 disabled:cursor-not-allowed ${activeClass}`}
    >
      {children}
    </button>
  );
}

function ToolbarDivider() {
  return <div className="my-0.5 h-px w-full bg-border/60" />;
}

// ═══════════════════════════════════════════════════════════════════════════
//  Settings panel (slide-in drawer, right side)
// ═══════════════════════════════════════════════════════════════════════════

function SettingsPanel({
  theme, density, connections, lineThickness,
  setTheme, setDensity, setConnections, setLineThickness,
  hasCustomPositions, onResetPositions,
  onClose, onResetTree,
}: {
  theme: MindTheme;
  density: MindDensity;
  connections: MindConnections;
  lineThickness: LineThickness;
  setTheme: (t: MindTheme) => void;
  setDensity: (d: MindDensity) => void;
  setConnections: (c: MindConnections) => void;
  setLineThickness: (t: LineThickness) => void;
  hasCustomPositions: boolean;
  onResetPositions: () => void;
  onClose: () => void;
  onResetTree: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm flex justify-end"
    >
      <motion.div
        initial={{ x: 360 }}
        animate={{ x: 0 }}
        exit={{ x: 360 }}
        transition={{ type: "spring", stiffness: 280, damping: 28 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm h-full bg-background border-l border-border shadow-2xl overflow-y-auto"
      >
        <div className="relative bg-violet-700 px-5 py-5 text-white overflow-hidden">
          <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/20 blur-2xl" />
          <div className="relative flex items-start justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider mb-2">
                <SettingsIcon className="h-3 w-3" />
                Paramètres
              </div>
              <h3 className="text-lg font-bold">Personnalise ta mind map</h3>
              <p className="text-[11px] text-white/80 mt-0.5">Apparence, densité et connexions.</p>
            </div>
            <button
              onClick={onClose}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/30 bg-white/20 text-white hover:bg-white/30 transition-colors"
            >
              <XIcon className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-6">
          {/* Theme */}
          <SettingsGroup icon={<PaletteIcon className="h-3.5 w-3.5" />} title="Apparence">
            <SegControl
              value={theme}
              options={[
                { value: "vivid",  label: "Vif",       hint: "couleurs saturées" },
                { value: "pastel", label: "Pastel",    hint: "doux, lecture" },
                { value: "mono",   label: "Mono",      hint: "imprimable" },
              ]}
              onChange={setTheme}
            />
          </SettingsGroup>

          {/* Density */}
          <SettingsGroup icon={<Layers3Icon className="h-3.5 w-3.5" />} title="Densité">
            <SegControl
              value={density}
              options={[
                { value: "compact",  label: "Compact",  hint: "vue resserrée" },
                { value: "normal",   label: "Normal",   hint: "par défaut" },
                { value: "spacious", label: "Spacieux", hint: "plus aéré" },
              ]}
              onChange={setDensity}
            />
          </SettingsGroup>

          {/* Connections */}
          <SettingsGroup icon={<GitBranchIcon className="h-3.5 w-3.5" />} title="Connexions">
            <SegControl
              value={connections}
              options={[
                { value: "curves",   label: "Courbes",  hint: "fluide" },
                { value: "straight", label: "Droites",  hint: "schéma" },
              ]}
              onChange={setConnections}
            />
          </SettingsGroup>

          {/* Line thickness */}
          <SettingsGroup icon={<GitBranchIcon className="h-3.5 w-3.5" />} title="Épaisseur des lignes">
            <SegControl
              value={lineThickness}
              options={[
                { value: "slim",   label: "Fin",    hint: "léger" },
                { value: "medium", label: "Moyen",  hint: "défaut" },
                { value: "bold",   label: "Épais",  hint: "appuyé" },
              ]}
              onChange={setLineThickness}
            />
          </SettingsGroup>

          {/* Shortcuts */}
          <SettingsGroup icon={<KeyboardIcon className="h-3.5 w-3.5" />} title="Raccourcis">
            <div className="space-y-1.5">
              <ShortcutRow keys={["⌘", "K"]} label="Rechercher un nœud" />
              <ShortcutRow keys={["E"]} label="Mode édition" />
              <ShortcutRow keys={["Q"]} label="Mode quiz" />
              <ShortcutRow keys={["F"]} label="Plein écran" />
              <ShortcutRow keys={["+", "−"]} label="Zoom" />
              <ShortcutRow keys={["0"]} label="Ajuster la vue" />
              <ShortcutRow keys={["Échap"]} label="Quitter le mode actuel" />
            </div>
          </SettingsGroup>

          {/* Reset zone */}
          <div className="pt-4 border-t border-border space-y-2">
            <Button
              variant="outline"
              size="sm"
              className="w-full gap-1.5 border-violet-500/30 text-violet-600 hover:bg-violet-500/10 hover:text-violet-700 dark:hover:text-violet-300 disabled:opacity-50"
              onClick={onResetPositions}
              disabled={!hasCustomPositions}
              title={hasCustomPositions ? "Replacer les nœuds à leur position d'origine" : "Aucune position personnalisée"}
            >
              <RefreshCwIcon className="h-3.5 w-3.5" />
              Réorganiser les positions
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="w-full gap-1.5 border-rose-500/30 text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:hover:text-rose-300"
              onClick={() => {
                if (window.confirm("Réinitialiser la mind map ? Tes modifications, statuts et révélations seront effacés.")) {
                  onResetTree();
                  onClose();
                }
              }}
            >
              <RefreshCwIcon className="h-3.5 w-3.5" />
              Réinitialiser la mind map
            </Button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function SettingsGroup({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-2">
        <span className="text-violet-500">{icon}</span>
        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{title}</span>
        <div className="flex-1 h-px bg-border/40" />
      </div>
      {children}
    </div>
  );
}

function SegControl<T extends string>({
  value, options, onChange,
}: {
  value: T;
  options: { value: T; label: string; hint?: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={`relative rounded-xl border px-2 py-2 text-left transition-all ${
              active
                ? "border-transparent bg-violet-600 text-white shadow-md"
                : "border-border/60 bg-muted/30 hover:bg-muted/60 hover:border-border"
            }`}
          >
            <div className="text-[11px] font-bold leading-tight">{o.label}</div>
            {o.hint && (
              <div className={`text-[9px] mt-0.5 leading-tight ${active ? "text-white/80" : "text-muted-foreground"}`}>
                {o.hint}
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}

function ShortcutRow({ keys, label }: { keys: string[]; label: string }) {
  return (
    <div className="flex items-center justify-between gap-2 text-[11px]">
      <span className="text-foreground/80">{label}</span>
      <span className="flex items-center gap-1">
        {keys.map((k) => (
          <kbd
            key={k}
            className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-muted px-1 text-[9px] font-mono font-bold text-foreground/80"
          >
            {k}
          </kbd>
        ))}
      </span>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
//  Search overlay
// ═══════════════════════════════════════════════════════════════════════════

function SearchOverlay({
  query, setQuery, results, onClose, onPick,
}: {
  query: string;
  setQuery: (q: string) => void;
  results: { label: string; path: NodePath }[];
  onClose: () => void;
  onPick: (path: NodePath) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);
  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  const handleKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (results[activeIdx]) onPick(results[activeIdx].path);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-start justify-center pt-[15vh] p-4"
    >
      <motion.div
        initial={{ y: -8, scale: 0.98 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ y: -4, scale: 0.98 }}
        transition={{ type: "spring", stiffness: 320, damping: 26 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-border/60 bg-background/95 backdrop-blur-xl shadow-2xl"
      >
        <div className="flex items-center gap-2 px-3 py-2 border-b border-border">
          <SearchIcon className="h-4 w-4 text-muted-foreground" />
          <Input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Rechercher un nœud…"
            className="h-9 border-0 px-1 focus-visible:ring-0 text-sm"
          />
          <kbd className="hidden sm:inline-flex h-5 items-center rounded border border-border bg-muted px-1.5 text-[9px] font-mono">Échap</kbd>
        </div>
        <div className="max-h-72 overflow-y-auto p-1">
          {results.length === 0 ? (
            <div className="px-4 py-6 text-center">
              <HelpCircleIcon className="mx-auto h-6 w-6 text-muted-foreground/40" />
              <p className="mt-2 text-xs text-muted-foreground">
                {query.trim() ? "Aucun nœud ne correspond." : "Tape pour chercher dans tous les nœuds."}
              </p>
            </div>
          ) : (
            results.map((r, i) => (
              <button
                key={pathKey(r.path) + i}
                onClick={() => onPick(r.path)}
                onMouseEnter={() => setActiveIdx(i)}
                className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left transition-colors ${
                  activeIdx === i ? "bg-violet-500/10" : "hover:bg-muted/60"
                }`}
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-600 text-white shadow-sm">
                  {r.path.length === 0 ? (
                    <SparklesIcon className="h-3.5 w-3.5" />
                  ) : r.path.length === 1 ? (
                    <Layers3Icon className="h-3.5 w-3.5" />
                  ) : (
                    <CornerDownRightIcon className="h-3.5 w-3.5" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{r.label}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {r.path.length === 0 ? "Nœud central" : r.path.length === 1 ? "Branche" : `Feuille · niv. ${r.path.length}`}
                  </p>
                </div>
                <ChevronRightIcon className="h-3.5 w-3.5 text-muted-foreground" />
              </button>
            ))
          )}
        </div>
        <div className="flex items-center gap-3 px-3 py-2 border-t border-border bg-muted/30 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <kbd className="rounded border border-border bg-background px-1 py-0.5 font-mono">↑↓</kbd>
            naviguer
          </span>
          <span className="flex items-center gap-1">
            <kbd className="rounded border border-border bg-background px-1 py-0.5 font-mono">⏎</kbd>
            ouvrir
          </span>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
//  Radial canvas
// ═══════════════════════════════════════════════════════════════════════════

interface RadialCanvasProps {
  root: MindNode;
  palette: PaletteEntry[];
  dconf: { Rb: number; Rl: number; padding: number };
  connections: MindConnections;
  lineThickness: LineThickness;
  zoom: number;
  pan: { x: number; y: number };
  setPan: (p: { x: number; y: number }) => void;
  editMode: boolean;
  quizMode: boolean;
  focusIdx: number | null;
  statuses: Record<NodeKey, NodeStatus>;
  revealed: Set<NodeKey>;
  highlightedKey: NodeKey | null;
  editingPath: NodePath | null;
  isMaximized: boolean;
  offsets: Record<NodeKey, { dx: number; dy: number }>;
  setOffsetFor: (key: NodeKey, off: { dx: number; dy: number }) => void;
  onClickBranch: (idx: number) => void;
  onCycleStatus: (key: NodeKey) => void;
  onReveal: (key: NodeKey) => void;
  onStartEdit: (path: NodePath) => void;
  onCommitEdit: (path: NodePath, label: string) => void;
  onCancelEdit: () => void;
  onAddChild: (parentPath: NodePath) => void;
  onDelete: (path: NodePath) => void;
}

function RadialCanvas(props: RadialCanvasProps) {
  const {
    root, palette, dconf, connections, lineThickness, zoom, pan, setPan,
    editMode, quizMode, focusIdx, statuses, revealed, highlightedKey, editingPath, isMaximized,
    offsets, setOffsetFor,
    onClickBranch, onCycleStatus, onReveal, onStartEdit, onCommitEdit, onCancelEdit, onAddChild, onDelete,
  } = props;
  const stroke = THICKNESS_MAP[lineThickness];

  const branches = root.children ?? [];
  const N = Math.max(branches.length, 1);
  const cx = 0;
  const cy = 0;
  const { Rb, Rl, padding } = dconf;

  const positions = useMemo(
    () =>
      branches.map((branch, i) => {
        const angle = -Math.PI / 2 + (Math.PI * 2 * i) / N;
        const baseX = cx + Rb * Math.cos(angle);
        const baseY = cy + Rb * Math.sin(angle);
        // Apply branch's user-driven offset — leaves inherit it via bp.x / bp.y.
        const off = offsets[pathKey([i])] ?? { dx: 0, dy: 0 };
        return {
          branch,
          angle,
          x: baseX + off.dx,
          y: baseY + off.dy,
          color: palette[i % palette.length],
        };
      }),
    [branches, N, Rb, palette, offsets],
  );

  const getLeafPosition = (
    bp: typeof positions[number],
    bi: number,
    leafIdx: number,
    leafCount: number,
  ) => {
    const sectorAngle = (Math.PI * 2) / N;
    // Wider fan so leaves breathe — was Math.PI/2.6 (≈69°), now up to ≈110°.
    const fanAngle = Math.min(Math.PI * 0.62, sectorAngle * 0.88);
    const t = leafCount === 1 ? 0 : leafIdx / (leafCount - 1) - 0.5;
    const leafAngle = bp.angle + t * fanAngle;
    // Stagger radius slightly (alternate every other leaf) to avoid label
    // collisions when many leaves crowd the same fan.
    const stagger = leafCount > 2 && leafIdx % 2 === 1 ? Rl * 1.18 : Rl;
    const leafOff = offsets[pathKey([bi, leafIdx])] ?? { dx: 0, dy: 0 };
    return {
      x: bp.x + stagger * Math.cos(leafAngle) + leafOff.dx,
      y: bp.y + stagger * Math.sin(leafAngle) + leafOff.dy,
      angle: leafAngle,
    };
  };

  // Sub-leaves orbit their parent leaf, continuing outward in the same
  // angular direction — preserves the "branch growing further" metaphor.
  const Rsl = Rl * 0.6;
  const getSubLeafPosition = (
    parent: { x: number; y: number; angle: number },
    bi: number,
    li: number,
    subIdx: number,
    subCount: number,
  ) => {
    // Tighter fan than leaves — sub-fans of ~70° max so they don't overlap
    // siblings from adjacent leaves.
    const fan = Math.min(Math.PI * 0.4, 0.32 + subCount * 0.12);
    const t = subCount === 1 ? 0 : subIdx / (subCount - 1) - 0.5;
    const subAngle = parent.angle + t * fan;
    const subOff = offsets[pathKey([bi, li, subIdx])] ?? { dx: 0, dy: 0 };
    return {
      x: parent.x + Rsl * Math.cos(subAngle) + subOff.dx,
      y: parent.y + Rsl * Math.sin(subAngle) + subOff.dy,
      angle: subAngle,
    };
  };

  const allPoints: { x: number; y: number }[] = [
    { x: cx, y: cy },
    ...positions.map((p) => ({ x: p.x, y: p.y })),
    ...positions.flatMap((bp, bi) => {
      const leaves = bp.branch.children ?? [];
      return leaves.flatMap((leaf, li) => {
        const lp = getLeafPosition(bp, bi, li, leaves.length);
        const subs = leaf.children ?? [];
        return [
          { x: lp.x, y: lp.y },
          ...subs.map((_, sli) => getSubLeafPosition(lp, bi, li, sli, subs.length)),
        ];
      });
    }),
  ];
  const minX = Math.min(...allPoints.map((p) => p.x)) - padding;
  const maxX = Math.max(...allPoints.map((p) => p.x)) + padding;
  const minY = Math.min(...allPoints.map((p) => p.y)) - padding;
  const maxY = Math.max(...allPoints.map((p) => p.y)) + padding;
  const bbW = maxX - minX;
  const bbH = maxY - minY;
  const xPct = (x: number) => ((x - minX) / bbW) * 100;
  const yPct = (y: number) => ((y - minY) / bbH) * 100;

  // Approximate chip half-widths so lines stop at the chip border instead of
  // running through the label text. Values match the chip padding/font in
  // NodeChip — tweak together if you change those.
  const ROOT_MARGIN = 46;
  const BRANCH_MARGIN = 36;
  const LEAF_MARGIN = 26;

  // Branch curve — single smooth arc, terminated AT THE EDGE of each chip
  // (not at the center) so labels stay readable.
  const branchPath = (bp: typeof positions[number]) => {
    const dx = bp.x - cx;
    const dy = bp.y - cy;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    // Pull start away from the root chip and pull end back from the branch chip
    const sx = cx + ux * ROOT_MARGIN;
    const sy = cy + uy * ROOT_MARGIN;
    const ex = bp.x - ux * BRANCH_MARGIN;
    const ey = bp.y - uy * BRANCH_MARGIN;

    if (connections === "straight") {
      return `M ${sx},${sy} L ${ex},${ey}`;
    }
    // Perpendicular unit vector (rotated 90° CCW)
    const px = -uy;
    const py = ux;
    // Offset scales with the *visible* segment length — short visible spans
    // barely curve, long ones get a soft sweep.
    const visLen = Math.hypot(ex - sx, ey - sy);
    const off = Math.min(48, visLen * 0.18);
    const cmx = (sx + ex) / 2 + px * off;
    const cmy = (sy + ey) / 2 + py * off;
    return `M ${sx},${sy} Q ${cmx},${cmy} ${ex},${ey}`;
  };

  // Leaf curve — gentler arc; also clipped at both ends so it kisses the
  // branch chip and the leaf chip without cutting through them.
  const leafPath = (bp: typeof positions[number], lx: number, ly: number) => {
    const dx = lx - bp.x;
    const dy = ly - bp.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const sx = bp.x + ux * BRANCH_MARGIN;
    const sy = bp.y + uy * BRANCH_MARGIN;
    const ex = lx - ux * LEAF_MARGIN;
    const ey = ly - uy * LEAF_MARGIN;

    if (connections === "straight") {
      return `M ${sx},${sy} L ${ex},${ey}`;
    }
    const px = -uy;
    const py = ux;
    const visLen = Math.hypot(ex - sx, ey - sy);
    const off = Math.min(22, visLen * 0.12);
    const mx = (sx + ex) / 2 + px * off;
    const my = (sy + ey) / 2 + py * off;
    return `M ${sx},${sy} Q ${mx},${my} ${ex},${ey}`;
  };

  // Sub-leaf curve — same shape as leaf but tighter, between a leaf and one
  // of its children. Margins are smaller because both endpoints are small chips.
  const SUBLEAF_MARGIN = 18;
  const subLeafPath = (
    parent: { x: number; y: number },
    sx2: number,
    sy2: number,
  ) => {
    const dx = sx2 - parent.x;
    const dy = sy2 - parent.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const sx = parent.x + ux * LEAF_MARGIN;
    const sy = parent.y + uy * LEAF_MARGIN;
    const ex = sx2 - ux * SUBLEAF_MARGIN;
    const ey = sy2 - uy * SUBLEAF_MARGIN;
    if (connections === "straight") {
      return `M ${sx},${sy} L ${ex},${ey}`;
    }
    const px = -uy;
    const py = ux;
    const visLen = Math.hypot(ex - sx, ey - sy);
    const off = Math.min(14, visLen * 0.1);
    const mx = (sx + ex) / 2 + px * off;
    const my = (sy + ey) / 2 + py * off;
    return `M ${sx},${sy} Q ${mx},${my} ${ex},${ey}`;
  };

  // Pan handling (drag empty canvas)
  const dragRef = useRef({ down: false, sx: 0, sy: 0, px: 0, py: 0, moved: false });
  const onMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest("[data-mind-node]") || target.closest("[data-mind-toolbar]")) return;
    dragRef.current = { down: true, sx: e.clientX, sy: e.clientY, px: pan.x, py: pan.y, moved: false };
  };
  const onMouseMove = (e: React.MouseEvent) => {
    if (!dragRef.current.down) return;
    const dx = e.clientX - dragRef.current.sx;
    const dy = e.clientY - dragRef.current.sy;
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) dragRef.current.moved = true;
    setPan({ x: dragRef.current.px + dx, y: dragRef.current.py + dy });
  };
  const onMouseUpOrLeave = () => {
    dragRef.current.down = false;
  };

  // Per-node drag — students grab a chip and reposition it; the connection
  // line follows automatically because positions go through `offsets`.
  const containerRef = useRef<HTMLDivElement>(null);
  const nodeDragRef = useRef<{
    key: NodeKey;
    sx: number;
    sy: number;
    ox: number;
    oy: number;
    dragged: boolean;
  } | null>(null);

  const startNodeDrag = (e: React.MouseEvent, key: NodeKey) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const cur = offsets[key] ?? { dx: 0, dy: 0 };
    nodeDragRef.current = {
      key,
      sx: e.clientX,
      sy: e.clientY,
      ox: cur.dx,
      oy: cur.dy,
      dragged: false,
    };
    const onMove = (ev: MouseEvent) => {
      const st = nodeDragRef.current;
      if (!st) return;
      const dx = ev.clientX - st.sx;
      const dy = ev.clientY - st.sy;
      if (!st.dragged && Math.hypot(dx, dy) < 4) return;
      st.dragged = true;
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      // Pixels → viewBox units, also undoing the zoom transform
      const scaleX = bbW / rect.width / zoom;
      const scaleY = bbH / rect.height / zoom;
      setOffsetFor(st.key, {
        dx: st.ox + dx * scaleX,
        dy: st.oy + dy * scaleY,
      });
    };
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      // Keep the ref around briefly so the chip's onClick can detect "we just
      // dragged, ignore this click". Cleared on next tick.
      setTimeout(() => {
        nodeDragRef.current = null;
      }, 0);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  const wasDragged = () => !!nodeDragRef.current?.dragged;

  const aspect = bbW / bbH;
  // Canvas grows: default ~85vh capped at 920px, full viewport when maximized.
  const heightCap = isMaximized ? "calc(100vh - 96px)" : "min(85vh, 920px)";

  // Branch dim helper for focus mode
  const branchOpacity = (bi: number) => (focusIdx === null || focusIdx === bi ? 1 : 0.15);

  return (
    <div
      ref={containerRef}
      className={`relative w-full mx-auto overflow-hidden rounded-3xl border border-border/40 bg-background select-none cursor-grab active:cursor-grabbing ${
        isMaximized ? "flex-1" : ""
      }`}
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUpOrLeave}
      onMouseLeave={onMouseUpOrLeave}
      style={{
        aspectRatio: `${bbW} / ${bbH}`,
        maxHeight: heightCap,
        maxWidth: `calc(${heightCap} * ${aspect})`,
      }}
    >
      <div
        className="absolute inset-0 origin-center"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transition: dragRef.current.down ? "none" : "transform 200ms ease-out",
        }}
      >
        <svg viewBox={`${minX} ${minY} ${bbW} ${bbH}`} className="absolute inset-0 w-full h-full overflow-visible">
          <defs>
            <pattern id="mind-dots" x="0" y="0" width="22" height="22" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1" fill="currentColor" opacity="0.06" />
            </pattern>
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

          <rect width="100%" height="100%" fill="url(#mind-dots)" className="text-foreground" />

          {/* Branch curves */}
          {positions.map((bp, i) => (
            <motion.path
              key={`branch-${i}`}
              d={branchPath(bp)}
              fill="none"
              stroke={bp.color.stroke}
              strokeWidth={stroke.branch}
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: branchOpacity(i) }}
              transition={{ duration: 0.7, delay: 0.15 + i * 0.08, ease: "easeOut" }}
              style={{ filter: "url(#mind-soft-shadow)" }}
            />
          ))}

          {/* Leaf curves */}
          {positions.map((bp, bi) => {
            const leaves = bp.branch.children ?? [];
            return leaves.map((_, li) => {
              const lp = getLeafPosition(bp, bi, li, leaves.length);
              return (
                <motion.path
                  key={`leaf-path-${bi}-${li}`}
                  d={leafPath(bp, lp.x, lp.y)}
                  fill="none"
                  stroke={bp.color.stroke}
                  strokeOpacity={0.7}
                  strokeWidth={stroke.leaf}
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1, opacity: branchOpacity(bi) }}
                  transition={{ duration: 0.5, delay: 0.55 + bi * 0.08 + li * 0.05, ease: "easeOut" }}
                />
              );
            });
          })}

          {/* Sub-leaf curves — render every leaf's children as smaller arcs */}
          {positions.map((bp, bi) => {
            const leaves = bp.branch.children ?? [];
            return leaves.map((leaf, li) => {
              const lp = getLeafPosition(bp, bi, li, leaves.length);
              const subs = leaf.children ?? [];
              return subs.map((_, sli) => {
                const slp = getSubLeafPosition(lp, bi, li, sli, subs.length);
                return (
                  <motion.path
                    key={`sub-path-${bi}-${li}-${sli}`}
                    d={subLeafPath(lp, slp.x, slp.y)}
                    fill="none"
                    stroke={bp.color.stroke}
                    strokeOpacity={0.55}
                    strokeWidth={Math.max(1.5, stroke.leaf * 0.7)}
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1, opacity: branchOpacity(bi) }}
                    transition={{ duration: 0.45, delay: 1.1 + bi * 0.08 + li * 0.05 + sli * 0.04, ease: "easeOut" }}
                  />
                );
              });
            });
          })}

          {/* No end-dots — lines now stop cleanly at chip edges. */}
        </svg>

        {/* HTML overlay */}
        <div className="absolute inset-0 pointer-events-none">
          {/* Central node — animated breathing pulse */}
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 220, damping: 18, delay: 0.05 }}
            className="absolute pointer-events-auto"
            style={{ left: `${xPct(cx)}%`, top: `${yPct(cy)}%`, transform: "translate(-50%, -50%)" }}
          >
            <NodeChip
              data-mind-node
              label={root.label}
              path={[]}
              variant="root"
              isHighlighted={highlightedKey === pathKey([])}
              isEditing={editingPath?.length === 0 && editingPath != null}
              status={statuses[pathKey([])]}
              hidden={false}
              editMode={editMode}
              quizMode={false}
              onClick={() => {}}
              onMouseDown={(e) => startNodeDrag(e, pathKey([]))}
              onCycleStatus={() => onCycleStatus(pathKey([]))}
              onStartEdit={() => onStartEdit([])}
              onCommitEdit={(label) => onCommitEdit([], label)}
              onCancelEdit={onCancelEdit}
              onAddChild={() => onAddChild([])}
              onDelete={() => {}}
              canDelete={false}
            />
          </motion.div>

          {/* Branch chips */}
          {positions.map((bp, i) => {
            const path = [i];
            const k = pathKey(path);
            const isEditing = editingPath?.length === 1 && editingPath[0] === i;
            return (
              <motion.div
                key={`branch-label-${i}`}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: branchOpacity(i) }}
                transition={{ type: "spring", stiffness: 220, damping: 18, delay: 0.7 + i * 0.08 }}
                className="absolute pointer-events-auto"
                style={{ left: `${xPct(bp.x)}%`, top: `${yPct(bp.y)}%`, transform: "translate(-50%, -50%)" }}
              >
                <NodeChip
                  data-mind-node
                  label={bp.branch.label}
                  path={path}
                  variant="branch"
                  color={bp.color}
                  isHighlighted={highlightedKey === k}
                  isEditing={isEditing}
                  isFocused={focusIdx === i}
                  status={statuses[k]}
                  hidden={false}
                  editMode={editMode}
                  quizMode={false}
                  onClick={() => {
                    if (dragRef.current.moved || wasDragged()) return;
                    onClickBranch(i);
                  }}
                  onMouseDown={(e) => startNodeDrag(e, k)}
                  onCycleStatus={() => onCycleStatus(k)}
                  onStartEdit={() => onStartEdit(path)}
                  onCommitEdit={(label) => onCommitEdit(path, label)}
                  onCancelEdit={onCancelEdit}
                  onAddChild={() => onAddChild(path)}
                  onDelete={() => onDelete(path)}
                  canDelete={true}
                />
              </motion.div>
            );
          })}

          {/* Leaf chips */}
          {positions.map((bp, bi) => {
            const leaves = bp.branch.children ?? [];
            return leaves.map((leaf, li) => {
              const lp = getLeafPosition(bp, bi, li, leaves.length);
              const path = [bi, li];
              const k = pathKey(path);
              const isEditing =
                editingPath?.length === 2 && editingPath[0] === bi && editingPath[1] === li;
              const hidden = quizMode && !revealed.has(k);
              return (
                <motion.div
                  key={`leaf-label-${bi}-${li}`}
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: branchOpacity(bi), scale: 1 }}
                  transition={{ duration: 0.4, delay: 1.05 + bi * 0.08 + li * 0.05 }}
                  className="absolute pointer-events-auto"
                  style={{ left: `${xPct(lp.x)}%`, top: `${yPct(lp.y)}%`, transform: "translate(-50%, -50%)" }}
                >
                  <NodeChip
                    data-mind-node
                    label={leaf.label}
                    path={path}
                    variant="leaf"
                    color={bp.color}
                    isHighlighted={highlightedKey === k}
                    isEditing={isEditing}
                    status={statuses[k]}
                    hidden={hidden}
                    editMode={editMode}
                    quizMode={quizMode}
                    onClick={() => {
                      if (wasDragged()) return;
                      if (quizMode && hidden) {
                        onReveal(k);
                      }
                    }}
                    onMouseDown={(e) => startNodeDrag(e, k)}
                    onCycleStatus={() => onCycleStatus(k)}
                    onStartEdit={() => onStartEdit(path)}
                    onCommitEdit={(label) => onCommitEdit(path, label)}
                    onCancelEdit={onCancelEdit}
                    onAddChild={() => onAddChild(path)}
                    onDelete={() => onDelete(path)}
                    canDelete={true}
                  />
                </motion.div>
              );
            });
          })}

          {/* Sub-leaf chips — third level (children of leaves) */}
          {positions.map((bp, bi) => {
            const leaves = bp.branch.children ?? [];
            return leaves.map((leaf, li) => {
              const lp = getLeafPosition(bp, bi, li, leaves.length);
              const subs = leaf.children ?? [];
              return subs.map((sub, sli) => {
                const slp = getSubLeafPosition(lp, bi, li, sli, subs.length);
                const path = [bi, li, sli];
                const k = pathKey(path);
                const isEditing =
                  editingPath?.length === 3 &&
                  editingPath[0] === bi &&
                  editingPath[1] === li &&
                  editingPath[2] === sli;
                const hidden = quizMode && !revealed.has(k);
                return (
                  <motion.div
                    key={`sub-label-${bi}-${li}-${sli}`}
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: branchOpacity(bi), scale: 1 }}
                    transition={{ duration: 0.35, delay: 1.5 + bi * 0.08 + li * 0.05 + sli * 0.04 }}
                    className="absolute pointer-events-auto"
                    style={{ left: `${xPct(slp.x)}%`, top: `${yPct(slp.y)}%`, transform: "translate(-50%, -50%)" }}
                  >
                    <NodeChip
                      data-mind-node
                      label={sub.label}
                      path={path}
                      variant="subleaf"
                      color={bp.color}
                      isHighlighted={highlightedKey === k}
                      isEditing={isEditing}
                      status={statuses[k]}
                      hidden={hidden}
                      editMode={editMode}
                      quizMode={quizMode}
                      onClick={() => {
                        if (wasDragged()) return;
                        if (quizMode && hidden) onReveal(k);
                      }}
                      onMouseDown={(e) => startNodeDrag(e, k)}
                      onCycleStatus={() => onCycleStatus(k)}
                      onStartEdit={() => onStartEdit(path)}
                      onCommitEdit={(label) => onCommitEdit(path, label)}
                      onCancelEdit={onCancelEdit}
                      onAddChild={() => onAddChild(path)}
                      onDelete={() => onDelete(path)}
                      canDelete={true}
                    />
                  </motion.div>
                );
              });
            });
          })}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
//  Node chip — handles all three variants + edit/quiz/status
// ═══════════════════════════════════════════════════════════════════════════

interface NodeChipProps {
  label: string;
  path: NodePath;
  variant: "root" | "branch" | "leaf" | "subleaf";
  color?: PaletteEntry;
  isHighlighted: boolean;
  isEditing: boolean;
  isFocused?: boolean;
  status?: NodeStatus;
  hidden: boolean;
  editMode: boolean;
  quizMode: boolean;
  onClick: () => void;
  onMouseDown?: (e: React.MouseEvent) => void;
  onCycleStatus: () => void;
  onStartEdit: () => void;
  onCommitEdit: (label: string) => void;
  onCancelEdit: () => void;
  onAddChild: () => void;
  onDelete: () => void;
  canDelete: boolean;
  "data-mind-node"?: boolean;
}

function NodeChip(props: NodeChipProps) {
  const {
    label, variant, color, isHighlighted, isEditing, isFocused,
    status, hidden, editMode, quizMode,
    onClick, onMouseDown, onCycleStatus, onStartEdit, onCommitEdit, onCancelEdit,
    onAddChild, onDelete, canDelete,
  } = props;

  const [draft, setDraft] = useState(label);
  useEffect(() => setDraft(label), [label, isEditing]);

  const editInputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (isEditing) {
      editInputRef.current?.focus();
      editInputRef.current?.select();
    }
  }, [isEditing]);

  // ─── Visual ─────────────────────────────────────────────────────────────
  const baseChipClasses =
    variant === "root"
      ? "rounded-full bg-violet-600 px-6 py-3.5 text-white font-bold text-base shadow-2xl ring-[5px] ring-background"
      : variant === "branch"
      ? `inline-flex items-center gap-1.5 rounded-full bg-gradient-to-br ${color?.grad ?? "from-violet-500 to-fuchsia-500"} px-3.5 py-1.5 text-white font-bold text-[13px] shadow-xl ring-[3px] ring-background whitespace-nowrap`
      : variant === "leaf"
      ? `inline-block max-w-[150px] line-clamp-2 rounded-lg ${color?.bg ?? "bg-violet-500/10"} ${color?.text ?? "text-violet-700"} border ${color?.border ?? "border-violet-500/30"} px-2 py-1 text-[11.5px] font-semibold leading-tight shadow-sm`
      // sub-leaf — smaller, lighter, dashed border to read as "child of leaf"
      : `inline-block max-w-[120px] line-clamp-2 rounded-md ${color?.bg ?? "bg-violet-500/8"} ${color?.text ?? "text-violet-700"} border border-dashed ${color?.border ?? "border-violet-500/30"} px-1.5 py-0.5 text-[10px] font-semibold leading-tight shadow-sm opacity-95`;

  const interactiveClasses = !isEditing && !hidden ? "cursor-pointer hover:scale-105 hover:shadow-lg transition-all" : "";

  // Status ring color — wraps the chip
  const statusRing =
    status === "mastered"
      ? "ring-emerald-500/60"
      : status === "review"
      ? "ring-amber-500/60"
      : "";

  // Highlight pulse ring (search jump)
  const highlightClass = isHighlighted ? "animate-pulse ring-4 ring-violet-500/70" : "";

  const handleClick = (e: React.MouseEvent) => {
    if (isEditing) return;
    if (editMode) {
      e.stopPropagation();
      onStartEdit();
      return;
    }
    if (quizMode && hidden) {
      e.stopPropagation();
      onClick();
      return;
    }
    onClick();
  };

  // ─── Hidden quiz placeholder ────────────────────────────────────────────
  if (hidden) {
    return (
      <button
        data-mind-node
        onClick={handleClick}
        className={`group/node inline-flex items-center gap-1.5 rounded-lg border-2 border-dashed ${color?.border ?? "border-violet-500/30"} ${color?.bg ?? "bg-violet-500/10"} px-3 py-1 text-[11.5px] font-semibold text-muted-foreground hover:scale-105 hover:shadow-md transition-all cursor-pointer`}
        title="Clique pour révéler"
      >
        <EyeIcon className={`h-3 w-3 ${color?.text ?? "text-violet-500"} opacity-70 group-hover/node:opacity-100`} />
        <span className="select-none tracking-widest">●●●●●</span>
      </button>
    );
  }

  // ─── Editing ─────────────────────────────────────────────────────────────
  if (isEditing) {
    return (
      <div data-mind-node className="flex flex-col items-stretch gap-1.5 rounded-2xl border-2 border-violet-500 bg-background shadow-2xl p-2 min-w-[200px]" onClick={(e) => e.stopPropagation()}>
        <input
          ref={editInputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onCommitEdit(draft);
            } else if (e.key === "Escape") {
              e.preventDefault();
              onCancelEdit();
            }
          }}
          className="rounded-lg border border-border bg-muted/30 px-2 py-1 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-violet-500/40"
          placeholder="Nom du nœud"
        />
        <div className="flex items-center gap-1">
          <Button
            type="button"
            size="sm"
            className="h-7 flex-1 gap-1 text-[10px] bg-violet-600 hover:opacity-90"
            onClick={() => onCommitEdit(draft)}
          >
            <CheckIcon className="h-3 w-3" /> OK
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 gap-1 text-[10px] border-emerald-500/30 text-emerald-600 hover:bg-emerald-500/10"
            onClick={() => { onAddChild(); onCancelEdit(); }}
            title="Ajouter un sous-nœud"
          >
            <PlusIcon className="h-3 w-3" />
          </Button>
          {canDelete && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-7 gap-1 text-[10px] border-rose-500/30 text-rose-600 hover:bg-rose-500/10"
              onClick={onDelete}
              title="Supprimer"
            >
              <Trash2Icon className="h-3 w-3" />
            </Button>
          )}
          <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-[10px]" onClick={onCancelEdit}>
            <XIcon className="h-3 w-3" />
          </Button>
        </div>
      </div>
    );
  }

  // ─── Default rendering ──────────────────────────────────────────────────
  return (
    <div className="relative inline-block group/node">
      {variant === "root" && (
        <>
          <motion.div
            animate={{ scale: [1, 1.15, 1], opacity: [0.4, 0.55, 0.4] }}
            transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
            className="absolute inset-0 rounded-full bg-violet-600 blur-2xl pointer-events-none"
          />
          <motion.span
            animate={{ rotate: 360 }}
            transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
            className="absolute -top-3 -right-3 text-amber-400 pointer-events-none"
          >
            <SparklesIcon className="h-4 w-4" />
          </motion.span>
        </>
      )}

      <div
        data-mind-node
        className={`relative ${baseChipClasses} ${interactiveClasses} ${statusRing ? `ring-4 ${statusRing}` : ""} ${highlightClass} ${isFocused ? "ring-4 ring-blue-500/40" : ""} ${onMouseDown ? "cursor-move" : ""}`}
        onClick={handleClick}
        onMouseDown={onMouseDown}
        onDoubleClick={(e) => { e.stopPropagation(); if (variant !== "root" || true) onStartEdit(); }}
        title={editMode ? "Cliquer pour éditer · glisser pour déplacer" : variant === "branch" ? "Cliquer pour focus · glisser pour déplacer" : variant === "leaf" ? "Double-cliquer pour éditer · glisser pour déplacer" : "Glisser pour déplacer"}
      >
        {variant === "root" && (
          <span className="flex items-center gap-1.5">
            <span className="text-lg">🧠</span>
            {label}
          </span>
        )}
        {variant === "branch" && (
          <>
            <span className="h-1.5 w-1.5 rounded-full bg-white/80" />
            {label}
          </>
        )}
        {variant === "leaf" && label}
        {variant === "subleaf" && label}
      </div>

      {/* Status dot — toggleable */}
      {!editMode && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onCycleStatus();
          }}
          className={`absolute -top-1.5 -right-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full border-2 border-background shadow-sm transition-all opacity-0 group-hover/node:opacity-100 ${
            status === "mastered"
              ? "bg-emerald-500 opacity-100"
              : status === "review"
              ? "bg-amber-500 opacity-100"
              : "bg-muted-foreground/40 hover:bg-muted-foreground/60"
          }`}
          title={
            status === "mastered"
              ? "Maîtrisé · clic pour effacer"
              : status === "review"
              ? "À réviser · clic pour marquer maîtrisé"
              : "Marquer comme à réviser"
          }
        >
          {status === "mastered" && <CheckIcon className="h-2.5 w-2.5 text-white" strokeWidth={3.5} />}
          {status === "review" && <span className="h-1 w-1 rounded-full bg-white" />}
        </button>
      )}

      {/* Edit-mode action chips, visible on hover */}
      {editMode && (
        <div className="absolute -bottom-7 left-1/2 -translate-x-1/2 flex items-center gap-1 opacity-0 group-hover/node:opacity-100 transition-opacity z-20">
          <button
            onClick={(e) => { e.stopPropagation(); onStartEdit(); }}
            className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-violet-500 text-white shadow-md hover:bg-violet-600"
            title="Renommer"
          >
            <PencilIcon className="h-3 w-3" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onAddChild(); }}
            className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white shadow-md hover:bg-emerald-600"
            title="Ajouter un sous-nœud"
          >
            <PlusIcon className="h-3 w-3" />
          </button>
          {canDelete && (
            <button
              onClick={(e) => { e.stopPropagation(); onDelete(); }}
              className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-rose-500 text-white shadow-md hover:bg-rose-600"
              title="Supprimer"
            >
              <Trash2Icon className="h-3 w-3" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
//  Mobile fallback — vertical stack
// ═══════════════════════════════════════════════════════════════════════════

function StackedFallback({
  root, palette, statuses, quizMode, revealed, onCycleStatus, onReveal,
}: {
  root: MindNode;
  palette: PaletteEntry[];
  statuses: Record<NodeKey, NodeStatus>;
  quizMode: boolean;
  revealed: Set<NodeKey>;
  onCycleStatus: (k: NodeKey) => void;
  onReveal: (k: NodeKey) => void;
}) {
  const branches = root.children ?? [];
  return (
    <div className="space-y-3">
      <div className="flex justify-center">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-violet-600 px-5 py-2.5 text-white font-bold shadow-xl">
          <span>🧠</span>
          {root.label}
        </div>
      </div>
      {branches.map((branch, bi) => {
        const c = palette[bi % palette.length];
        const leaves = branch.children ?? [];
        return (
          <motion.div
            key={branch.label + bi}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.05 + bi * 0.05 }}
            className={`relative rounded-2xl border ${c.border} ${c.bg} p-3.5 pl-5`}
          >
            <span className={`absolute left-0 top-3 bottom-3 w-1 rounded-full bg-gradient-to-b ${c.grad}`} />
            <div className="flex items-center gap-2 mb-2">
              <div className={`flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br ${c.grad} text-white text-[10px] font-bold shadow-md`}>
                {bi + 1}
              </div>
              <h4 className={`text-sm font-bold ${c.text}`}>{branch.label}</h4>
              <button
                onClick={() => onCycleStatus(pathKey([bi]))}
                className={`ml-auto h-3 w-3 rounded-full border-2 border-background shadow ${
                  statuses[pathKey([bi])] === "mastered" ? "bg-emerald-500" :
                  statuses[pathKey([bi])] === "review" ? "bg-amber-500" : "bg-muted-foreground/40"
                }`}
                title="Statut"
              />
            </div>
            <div className="flex flex-wrap gap-1.5 ml-9">
              {leaves.map((leaf, li) => {
                const k = pathKey([bi, li]);
                const hidden = quizMode && !revealed.has(k);
                return (
                  <button
                    key={leaf.label + li}
                    onClick={() => {
                      if (hidden) onReveal(k);
                      else onCycleStatus(k);
                    }}
                    className={`relative inline-flex items-center gap-1 rounded-md ${c.bg} border ${c.border} px-2 py-0.5 text-[11px] font-semibold ${c.text} ${
                      statuses[k] === "mastered" ? "ring-2 ring-emerald-500/50" :
                      statuses[k] === "review" ? "ring-2 ring-amber-500/50" : ""
                    }`}
                  >
                    {hidden ? (
                      <>
                        <EyeIcon className="h-2.5 w-2.5 opacity-60" />
                        <span className="tracking-widest">●●●●</span>
                      </>
                    ) : (
                      <>
                        <ChevronRightIcon className="h-2.5 w-2.5 opacity-60" />
                        {leaf.label}
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
