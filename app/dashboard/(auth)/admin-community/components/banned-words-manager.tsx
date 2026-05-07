"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  PlusIcon,
  TrashIcon,
  SearchIcon,
  ShieldAlertIcon,
  XIcon,
  ToggleLeftIcon,
  ToggleRightIcon,
  HashIcon,
  ZapIcon,
  AlertCircleIcon,
  RefreshCwIcon,
  Loader2Icon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  listBannedWords,
  createBannedWord,
  updateBannedWord,
  deleteBannedWord,
  getBannedWordsStats,
  categoryLabel,
  actionLabel,
  type BannedWord,
  type BannedWordCategory,
  type BannedWordAction,
  type BannedWordsStats,
} from "@/lib/api/community/banned-words";

// ─── Visual config ────────────────────────────────────────────────────────────

const ACTION_CONFIG: Record<BannedWordAction, { color: string; bg: string }> = {
  block:   { color: "text-red-600 dark:text-red-400", bg: "bg-red-50 dark:bg-red-900/30" },
  flag:    { color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-900/30" },
  replace: { color: "text-blue-600 dark:text-blue-400", bg: "bg-blue-50 dark:bg-blue-900/30" },
};

const CATEGORIES: BannedWordCategory[] = ["spam", "hate", "scam", "misinformation", "other"];
const ACTIONS: BannedWordAction[] = ["block", "flag", "replace"];

// ─── Component ──────────────────────────────────────────────────────────────

export function BannedWordsManager() {
  const [words, setWords] = useState<BannedWord[]>([]);
  const [stats, setStats] = useState<BannedWordsStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [newWord, setNewWord] = useState("");
  const [newCategory, setNewCategory] = useState<BannedWordCategory>("spam");
  const [newAction, setNewAction] = useState<BannedWordAction>("block");
  const [savingNew, setSavingNew] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([
      listBannedWords(),
      getBannedWordsStats().catch((err) => {
        console.warn("Filter stats unavailable:", err);
        return null;
      }),
    ])
      .then(([list, st]) => {
        if (cancelled) return;
        setWords(Array.isArray(list) ? list : []);
        setStats(st);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Erreur de chargement des mots filtrés");
      })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [reloadKey]);

  const filtered = words.filter((w) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return w.word.toLowerCase().includes(q) || categoryLabel(w.category).toLowerCase().includes(q);
  });

  const handleAdd = async () => {
    const trimmed = newWord.trim().toLowerCase();
    if (!trimmed) { toast.error("Le mot est requis"); return; }
    if (words.some((w) => w.word.toLowerCase() === trimmed)) {
      toast.error("Ce mot existe déjà");
      return;
    }
    setSavingNew(true);
    try {
      const created = await createBannedWord({ word: trimmed, category: newCategory, action: newAction });
      setWords((prev) => [created, ...prev]);
      setNewWord("");
      setShowAdd(false);
      toast.success("Mot interdit ajouté");
    } catch (err) {
      toast.error("Échec de l'ajout", {
        description: err instanceof Error ? err.message : "Erreur inconnue",
      });
    } finally {
      setSavingNew(false);
    }
  };

  const handleDelete = async (w: BannedWord) => {
    setBusyId(w.uuid);
    try {
      await deleteBannedWord(w.uuid);
      setWords((prev) => prev.filter((x) => x.uuid !== w.uuid));
      toast.success("Mot supprimé");
    } catch (err) {
      toast.error("Échec de la suppression", {
        description: err instanceof Error ? err.message : "Erreur inconnue",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleActive = async (w: BannedWord) => {
    setBusyId(w.uuid);
    const next = !w.is_active;
    // Optimistic update — feels instant.
    setWords((prev) => prev.map((x) => x.uuid === w.uuid ? { ...x, is_active: next } : x));
    try {
      await updateBannedWord(w.uuid, { is_active: next });
    } catch (err) {
      // Roll back on failure.
      setWords((prev) => prev.map((x) => x.uuid === w.uuid ? { ...x, is_active: w.is_active } : x));
      toast.error("Échec de la mise à jour", {
        description: err instanceof Error ? err.message : "Erreur inconnue",
      });
    } finally {
      setBusyId(null);
    }
  };

  // ─── Render states ─────────────────────────────────────────────────────────
  if (loading && words.length === 0) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (error && words.length === 0) {
    return (
      <Card className="border-rose-500/30">
        <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
          <AlertCircleIcon className="h-10 w-10 text-rose-500" />
          <p className="text-sm font-medium">Impossible de charger les mots filtrés</p>
          <p className="max-w-md text-xs text-muted-foreground">{error}</p>
          <Button variant="outline" size="sm" onClick={() => setReloadKey(k => k + 1)} className="gap-2 mt-2">
            <RefreshCwIcon className="h-3.5 w-3.5" />
            Réessayer
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          icon={ShieldAlertIcon}
          label="Mots filtrés"
          value={stats?.banned_words_count ?? words.length}
          tone="rose"
        />
        <StatCard
          icon={ZapIcon}
          label="Détections totales"
          value={stats?.total_detections ?? 0}
          tone="amber"
        />
        <StatCard
          icon={HashIcon}
          label="Violations hashtags"
          value={stats?.hashtag_violations ?? 0}
          tone="violet"
        />
      </div>

      {/* Banned Words Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlertIcon className="h-4 w-4 text-red-500" />
            <h3 className="text-sm font-semibold">Mots et expressions interdits</h3>
            <Badge variant="secondary" className="text-[10px]">{words.length}</Badge>
          </div>
          <Button size="sm" className="gap-1.5" onClick={() => setShowAdd(true)}>
            <PlusIcon className="h-4 w-4" /> Ajouter
          </Button>
        </div>

        {/* Search */}
        <div className="relative max-w-sm">
          <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher un mot..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Add inline */}
        <AnimatePresence>
          {showAdd && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
              <Card className="border-0 shadow-sm border-l-4 border-l-primary">
                <CardContent className="p-4">
                  <div className="flex items-end gap-3 flex-wrap">
                    <div className="flex-1 min-w-[200px]">
                      <label className="text-xs font-medium mb-1 block">Mot / Expression *</label>
                      <Input
                        value={newWord}
                        onChange={(e) => setNewWord(e.target.value)}
                        placeholder="Ex: scam, arnaque…"
                        onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                        autoFocus
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium mb-1 block">Catégorie</label>
                      <select
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value as BannedWordCategory)}
                        className="h-9 rounded-md border bg-background px-3 text-sm"
                      >
                        {CATEGORIES.map((c) => <option key={c} value={c}>{categoryLabel(c)}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium mb-1 block">Action</label>
                      <div className="flex gap-1">
                        {ACTIONS.map((a) => (
                          <button
                            key={a}
                            onClick={() => setNewAction(a)}
                            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                              newAction === a
                                ? `${ACTION_CONFIG[a].bg} ${ACTION_CONFIG[a].color}`
                                : "bg-muted/30 text-muted-foreground hover:bg-muted/50"
                            }`}
                          >
                            {actionLabel(a)}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={handleAdd} disabled={savingNew} className="gap-1.5">
                        {savingNew && <Loader2Icon className="h-3.5 w-3.5 animate-spin" />}
                        Ajouter
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setShowAdd(false)} disabled={savingNew}>
                        <XIcon className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Words table */}
        <Card className="border-0 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b bg-muted/30">
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">Mot / Expression</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">Catégorie</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">Action</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">Détections</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">Actif</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filtered.map((word, i) => {
                  const action = ACTION_CONFIG[word.action];
                  const isBusy = busyId === word.uuid;
                  return (
                    <motion.tr
                      key={word.uuid}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: i * 0.02 }}
                      className={`hover:bg-muted/20 transition-colors ${!word.is_active ? "opacity-50" : ""}`}
                    >
                      <td className="px-4 py-3">
                        <code className="rounded bg-muted px-2 py-0.5 text-sm font-mono">{word.word}</code>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="outline" className="text-[11px]">{categoryLabel(word.category)}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${action.bg} ${action.color}`}>
                          {actionLabel(word.action)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center text-sm tabular-nums">{word.detections}</td>
                      <td className="px-4 py-3 text-center">
                        <button onClick={() => handleToggleActive(word)} disabled={isBusy}>
                          {word.is_active ? (
                            <ToggleRightIcon className={`h-5 w-5 mx-auto ${isBusy ? "text-emerald-300" : "text-emerald-500"}`} />
                          ) : (
                            <ToggleLeftIcon className="h-5 w-5 text-muted-foreground mx-auto" />
                          )}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-red-500 hover:text-red-600"
                          onClick={() => handleDelete(word)}
                          disabled={isBusy}
                          title="Supprimer"
                        >
                          {isBusy ? <Loader2Icon className="h-3.5 w-3.5 animate-spin" /> : <TrashIcon className="h-3.5 w-3.5" />}
                        </Button>
                      </td>
                    </motion.tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-xs text-muted-foreground">
                      {search ? "Aucun mot ne correspond à la recherche" : "Aucun mot filtré pour le moment"}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}

// ─── Mini stat card (inline, since it's local to this view) ─────────────────

function StatCard({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof ShieldAlertIcon;
  label: string;
  value: number;
  tone: "rose" | "amber" | "violet";
}) {
  const palette = {
    rose: { color: "text-red-500", bg: "bg-red-50 dark:bg-red-950/40" },
    amber: { color: "text-amber-500", bg: "bg-amber-50 dark:bg-amber-950/40" },
    violet: { color: "text-violet-500", bg: "bg-violet-50 dark:bg-violet-950/40" },
  }[tone];
  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="flex items-center gap-3 p-4">
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${palette.bg}`}>
          <Icon className={`h-5 w-5 ${palette.color}`} />
        </div>
        <div>
          <p className="text-2xl font-bold tracking-tight tabular-nums">{value.toLocaleString("fr-FR")}</p>
          <p className="text-[11px] text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}
