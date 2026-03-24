"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  PlusIcon,
  TrashIcon,
  SearchIcon,
  ShieldAlertIcon,
  XIcon,
  AlertTriangleIcon,
  FilterIcon,
  ToggleLeftIcon,
  ToggleRightIcon,
  ZapIcon,
  MessageSquareIcon,
  HashIcon,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

// ─── Types ──────────────────────────────────────────────────────────────────

type FilterAction = "block" | "flag" | "replace";

interface BannedWord {
  id: string;
  word: string;
  category: string;
  action: FilterAction;
  enabled: boolean;
  matchCount: number;
  addedBy: string;
  addedAt: string;
}

interface ContentFilter {
  id: string;
  name: string;
  description: string;
  type: "auto" | "manual";
  enabled: boolean;
  triggers: number;
  icon: typeof ShieldAlertIcon;
  color: string;
  bg: string;
}

// ─── Mock Data ──────────────────────────────────────────────────────────────

const initialWords: BannedWord[] = [
  { id: "w-1", word: "scam", category: "Spam", action: "block", enabled: true, matchCount: 45, addedBy: "admin", addedAt: "2025-12-10" },
  { id: "w-2", word: "free money", category: "Spam", action: "block", enabled: true, matchCount: 32, addedBy: "admin", addedAt: "2025-12-15" },
  { id: "w-3", word: "click here", category: "Spam", action: "flag", enabled: true, matchCount: 78, addedBy: "admin", addedAt: "2026-01-05" },
  { id: "w-4", word: "crypto giveaway", category: "Arnaque", action: "block", enabled: true, matchCount: 23, addedBy: "admin", addedAt: "2026-01-12" },
  { id: "w-5", word: "insulte1", category: "Haine", action: "block", enabled: true, matchCount: 12, addedBy: "admin", addedAt: "2026-02-01" },
  { id: "w-6", word: "fake news", category: "Désinformation", action: "flag", enabled: false, matchCount: 56, addedBy: "admin", addedAt: "2026-01-20" },
  { id: "w-7", word: "buy followers", category: "Spam", action: "block", enabled: true, matchCount: 19, addedBy: "admin", addedAt: "2026-02-10" },
  { id: "w-8", word: "dm me for deals", category: "Arnaque", action: "block", enabled: true, matchCount: 27, addedBy: "admin", addedAt: "2026-02-15" },
  { id: "w-9", word: "insulte2", category: "Haine", action: "replace", enabled: true, matchCount: 8, addedBy: "admin", addedAt: "2026-03-01" },
];

const contentFilters: ContentFilter[] = [
  { id: "f-1", name: "Détection de spam", description: "Filtre automatique basé sur l'IA pour détecter les messages de spam et publicités non sollicitées", type: "auto", enabled: true, triggers: 156, icon: ShieldAlertIcon, color: "text-red-500", bg: "bg-red-50 dark:bg-red-950/40" },
  { id: "f-2", name: "Contenu explicite", description: "Détection automatique d'images et textes à contenu explicite ou NSFW", type: "auto", enabled: true, triggers: 23, icon: AlertTriangleIcon, color: "text-orange-500", bg: "bg-orange-50 dark:bg-orange-950/40" },
  { id: "f-3", name: "Liens suspects", description: "Vérification automatique des URLs partagées contre les bases de données de phishing", type: "auto", enabled: true, triggers: 89, icon: ZapIcon, color: "text-amber-500", bg: "bg-amber-50 dark:bg-amber-950/40" },
  { id: "f-4", name: "Flood / Répétition", description: "Limite les messages répétitifs et le flood dans les commentaires", type: "auto", enabled: false, triggers: 34, icon: MessageSquareIcon, color: "text-blue-500", bg: "bg-blue-50 dark:bg-blue-950/40" },
  { id: "f-5", name: "Hashtags abusifs", description: "Détecte l'utilisation excessive de hashtags non pertinents (>10 par post)", type: "auto", enabled: true, triggers: 67, icon: HashIcon, color: "text-violet-500", bg: "bg-violet-50 dark:bg-violet-950/40" },
];

const actionConfig: Record<FilterAction, { label: string; color: string; bg: string }> = {
  block: { label: "Bloquer", color: "text-red-600", bg: "bg-red-50 dark:bg-red-900/30" },
  flag: { label: "Signaler", color: "text-amber-600", bg: "bg-amber-50 dark:bg-amber-900/30" },
  replace: { label: "Remplacer", color: "text-blue-600", bg: "bg-blue-50 dark:bg-blue-900/30" },
};

const categories = ["Spam", "Arnaque", "Haine", "Désinformation", "Violence", "Autre"];

// ─── Component ──────────────────────────────────────────────────────────────

export function BannedWordsManager() {
  const [words, setWords] = useState(initialWords);
  const [filters, setFilters] = useState(contentFilters);
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [newWord, setNewWord] = useState("");
  const [newCategory, setNewCategory] = useState("Spam");
  const [newAction, setNewAction] = useState<FilterAction>("block");

  const filtered = words.filter((w) =>
    w.word.toLowerCase().includes(search.toLowerCase()) ||
    w.category.toLowerCase().includes(search.toLowerCase())
  );

  const handleAdd = () => {
    if (!newWord.trim()) { toast.error("Le mot est requis"); return; }
    if (words.some((w) => w.word.toLowerCase() === newWord.toLowerCase())) { toast.error("Ce mot existe déjà"); return; }
    const newItem: BannedWord = {
      id: `w-${Date.now()}`,
      word: newWord.toLowerCase().trim(),
      category: newCategory,
      action: newAction,
      enabled: true,
      matchCount: 0,
      addedBy: "admin",
      addedAt: new Date().toISOString().split("T")[0],
    };
    setWords((prev) => [newItem, ...prev]);
    setNewWord("");
    setShowAdd(false);
    toast.success("Mot interdit ajouté");
  };

  const handleDelete = (id: string) => {
    setWords((prev) => prev.filter((w) => w.id !== id));
    toast.success("Mot supprimé");
  };

  const handleToggleWord = (id: string) => {
    setWords((prev) => prev.map((w) => w.id === id ? { ...w, enabled: !w.enabled } : w));
  };

  const handleToggleFilter = (id: string) => {
    setFilters((prev) => prev.map((f) => f.id === id ? { ...f, enabled: !f.enabled } : f));
    toast.success("Filtre mis à jour");
  };

  return (
    <div className="space-y-6">
      {/* Auto Filters Section */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <ZapIcon className="h-4 w-4 text-amber-500" />
          <h3 className="text-sm font-semibold">Filtres automatiques</h3>
          <Badge variant="outline" className="text-[10px]">Propulsé par IA</Badge>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filters.map((filter, i) => (
            <motion.div key={filter.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
              <Card className={`border-0 shadow-sm hover:shadow-md transition-all ${!filter.enabled ? "opacity-60" : ""}`}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${filter.bg}`}>
                        <filter.icon className={`h-4 w-4 ${filter.color}`} />
                      </div>
                      <div>
                        <p className="text-sm font-semibold">{filter.name}</p>
                        <Badge variant="outline" className="text-[9px] mt-0.5">{filter.triggers} détections</Badge>
                      </div>
                    </div>
                    <button onClick={() => handleToggleFilter(filter.id)} className="shrink-0">
                      {filter.enabled ? (
                        <ToggleRightIcon className="h-6 w-6 text-emerald-500" />
                      ) : (
                        <ToggleLeftIcon className="h-6 w-6 text-muted-foreground" />
                      )}
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{filter.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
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
          <Input placeholder="Rechercher un mot..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>

        {/* Add inline */}
        <AnimatePresence>
          {showAdd && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
              <Card className="border-0 shadow-sm border-l-4 border-l-primary">
                <CardContent className="p-4">
                  <div className="flex items-end gap-3 flex-wrap">
                    <div className="flex-1 min-w-[200px]">
                      <label className="text-xs font-medium mb-1 block">Mot / Expression</label>
                      <Input value={newWord} onChange={(e) => setNewWord(e.target.value)} placeholder="Ex: scam, arnaque..." onKeyDown={(e) => e.key === "Enter" && handleAdd()} />
                    </div>
                    <div>
                      <label className="text-xs font-medium mb-1 block">Catégorie</label>
                      <select value={newCategory} onChange={(e) => setNewCategory(e.target.value)} className="h-9 rounded-md border bg-background px-3 text-sm">
                        {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium mb-1 block">Action</label>
                      <div className="flex gap-1">
                        {(["block", "flag", "replace"] as FilterAction[]).map((a) => (
                          <button key={a} onClick={() => setNewAction(a)} className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${newAction === a ? `${actionConfig[a].bg} ${actionConfig[a].color}` : "bg-muted/30 text-muted-foreground hover:bg-muted/50"}`}>
                            {actionConfig[a].label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={handleAdd}>Ajouter</Button>
                      <Button size="sm" variant="ghost" onClick={() => setShowAdd(false)}><XIcon className="h-4 w-4" /></Button>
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
                  const action = actionConfig[word.action];
                  return (
                    <motion.tr key={word.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }} className={`hover:bg-muted/20 transition-colors ${!word.enabled ? "opacity-50" : ""}`}>
                      <td className="px-4 py-3">
                        <code className="rounded bg-muted px-2 py-0.5 text-sm font-mono">{word.word}</code>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="outline" className="text-[11px]">{word.category}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${action.bg} ${action.color}`}>
                          {action.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center text-sm">{word.matchCount}</td>
                      <td className="px-4 py-3 text-center">
                        <button onClick={() => handleToggleWord(word.id)}>
                          {word.enabled ? (
                            <ToggleRightIcon className="h-5 w-5 text-emerald-500 mx-auto" />
                          ) : (
                            <ToggleLeftIcon className="h-5 w-5 text-muted-foreground mx-auto" />
                          )}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button size="icon" variant="ghost" className="h-7 w-7 text-red-500 hover:text-red-600" onClick={() => handleDelete(word.id)}>
                          <TrashIcon className="h-3.5 w-3.5" />
                        </Button>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
