"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import { motion } from "motion/react";
import {
  Search,
  ArrowUpRight,
  Heart,
  MessageSquare,
  Eye,
  Flag,
  Star,
  Trash2,
  Pencil,
  Lightbulb,
  Loader2,
  PlusIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  statusConfig,
  categoryConfig,
  targetConfig,
  type IdeaStatus,
  type IdeaCategory,
} from "./ideas-shared-data";
import { adminIdeasService, toProxiedMediaUrl } from "@/lib/services/admin-ideas-service";
import { adaptIdea, type AdaptedIdea } from "./adapt-idea";
import { CreateIdeaDialog, EditIdeaDialog } from "./create-idea-dialog";
import { ReportIdeaDialog } from "./report-idea-dialog";

// Map the table's local sort key onto the API's `sort_by` enum.
const SORT_TO_API: Record<"votes" | "comments" | "recent", "most_voted" | "most_commented" | "most_recent"> = {
  votes: "most_voted",
  comments: "most_commented",
  recent: "most_recent",
};

export function IdeasTable({ onViewIdea }: { onViewIdea: (id: string) => void }) {
  const [search, setSearch] = useState("");
  // Debounced version of `search` — the actual query sent to the API.
  // 300 ms is short enough to feel reactive without spamming on every keystroke.
  const [debouncedSearch, setDebouncedSearch] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"votes" | "recent" | "comments">("votes");
  const [page] = useState(1);
  const PAGE_SIZE = 50;

  // Unified data state. When `debouncedSearch` is non-empty we hit
  // /ideas/search; otherwise the admin listing endpoint with its sort param.
  // Both return paginated DTOs that `adaptIdea` handles via its union input.
  const [ideas, setIdeas] = useState<AdaptedIdea[]>([]);
  const [total, setTotal] = useState(0);
  const [listStatus, setListStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [listError, setListError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setListStatus("loading");
    setListError(null);
    try {
      const q = debouncedSearch.trim();
      const res = q
        ? await adminIdeasService.searchIdeas(q, { page, size: PAGE_SIZE })
        : await adminIdeasService.listAdminIdeas({ sort_by: SORT_TO_API[sortBy], page, size: PAGE_SIZE });
      setIdeas((res.items ?? []).map(adaptIdea));
      setTotal(res.total ?? 0);
      setListStatus("success");
    } catch (err) {
      setListError(err instanceof Error ? err.message : String(err));
      setListStatus("error");
    }
  }, [debouncedSearch, sortBy, page]);

  useEffect(() => { reload(); }, [reload]);

  // Per-row pending state so we can disable buttons while a write is in flight.
  const [pendingId, setPendingId] = useState<string | null>(null);
  // The idea currently being edited via the EditIdeaDialog. `null` = closed.
  const [editingIdea, setEditingIdea] = useState<AdaptedIdea | null>(null);
  // The idea currently being reported via the ReportIdeaDialog. `null` = closed.
  const [reportingIdea, setReportingIdea] = useState<AdaptedIdea | null>(null);
  // Create wizard open state — the wizard itself owns its form state.
  const [showCreate, setShowCreate] = useState(false);

  // Text search now hits the server (via `debouncedSearch`); we only keep
  // the status/category filters client-side since they're cheap and the
  // user expects instant feedback on those dropdowns.
  const filtered = useMemo(() => {
    let list = [...ideas];
    if (statusFilter !== "all") list = list.filter((i) => i.status === statusFilter);
    if (categoryFilter !== "all") list = list.filter((i) => i.category === categoryFilter);
    return list;
  }, [ideas, statusFilter, categoryFilter]);

  const handleStatusChange = async (ideaId: string, newStatus: IdeaStatus) => {
    setPendingId(ideaId);
    try {
      await adminIdeasService.updateIdeaStatus(ideaId, newStatus);
      toast.success(`Statut → ${statusConfig[newStatus].label}`);
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec du changement de statut");
    } finally {
      setPendingId(null);
    }
  };

  const handleDelete = async (idea: AdaptedIdea) => {
    const label = idea.ideaCode ?? idea.title;
    if (!window.confirm(`Mettre l'idée "${label}" à la corbeille ?\n\nElle sera restaurable depuis l'onglet Corbeille.`)) return;
    setPendingId(idea.id);
    try {
      await adminIdeasService.deleteIdea(idea.id);
      toast.success("Idée déplacée vers la corbeille");
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec de la suppression");
    } finally {
      setPendingId(null);
    }
  };

  const handleToggleFeatured = async (idea: AdaptedIdea) => {
    setPendingId(idea.id);
    try {
      await adminIdeasService.toggleFeatured(idea.id, !idea.featured);
      toast.success(idea.featured ? "Retirée de la une" : "Mise en avant");
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec de la mise à jour");
    } finally {
      setPendingId(null);
    }
  };

  const statusCounts = {
    all: ideas.length,
    nouvelle: ideas.filter(i => i.status === "nouvelle").length,
    en_cours: ideas.filter(i => i.status === "en_cours").length,
    planifiee: ideas.filter(i => i.status === "planifiee").length,
    realisee: ideas.filter(i => i.status === "realisee").length,
    rejetee: ideas.filter(i => i.status === "rejetee").length
  };

  const categories = Object.keys(categoryConfig) as IdeaCategory[];

  return (
    <div className="space-y-4">
      {/* API status pill */}
      <div className="flex items-center gap-2 text-[11px]">
        {listStatus === "loading" && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-muted bg-muted/30 px-2.5 py-1 text-muted-foreground">
            <Loader2 className="h-3 w-3 animate-spin" />
            Chargement…
          </span>
        )}
        {listStatus === "success" && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-medium text-emerald-600 dark:text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            API connectée · {total ?? ideas.length} idées
          </span>
        )}
        {listStatus === "error" && (
          <span
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 font-medium text-amber-700 dark:text-amber-300"
            title={listError ?? undefined}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            Erreur API · {listError}
          </span>
        )}
      </div>

      {/* Status pills */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap gap-2">
        {(["all", "nouvelle", "en_cours", "planifiee", "realisee", "rejetee"] as const).map((s) => {
          const config = s === "all" ? { label: "Toutes", dot: "bg-primary" } : statusConfig[s];
          const count = statusCounts[s];
          return (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${statusFilter === s ? "bg-primary/10 border-primary/30 text-primary" : "hover:bg-muted/50"}`}
            >
              <div className={`h-2 w-2 rounded-full ${config.dot}`} />
              {config.label}
              <span className="font-bold">{count}</span>
            </button>
          );
        })}
      </motion.div>

      {/* Filters */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Rechercher par titre, ID, auteur, tag..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-[180px]"><SelectValue placeholder="Catégorie" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes catégories</SelectItem>
            {categories.map(c => <SelectItem key={c} value={c}>{categoryConfig[c].label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={sortBy} onValueChange={(v) => setSortBy(v as typeof sortBy)}>
          <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="votes">Plus votées</SelectItem>
            <SelectItem value="comments">Plus commentées</SelectItem>
            <SelectItem value="recent">Plus récentes</SelectItem>
          </SelectContent>
        </Select>
        <Button className="gap-1.5 ml-auto" onClick={() => setShowCreate(true)}>
          <PlusIcon className="h-4 w-4" /> Créer une idée
        </Button>
      </motion.div>

      <CreateIdeaDialog
        open={showCreate}
        onOpenChange={setShowCreate}
        onCreated={() => { reload(); }}
      />

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b text-xs text-muted-foreground">
                  <th className="px-4 py-3 text-left font-medium">Idée</th>
                  <th className="px-4 py-3 text-left font-medium">Auteur</th>
                  <th className="px-4 py-3 text-left font-medium">Catégorie</th>
                  <th className="px-3 py-3 text-center font-medium">Votes</th>
                  <th className="px-3 py-3 text-center font-medium">Msg</th>
                  <th className="px-3 py-3 text-center font-medium">Vues</th>
                  <th className="px-4 py-3 text-left font-medium">Statut</th>
                  <th className="px-4 py-3 text-left font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((idea, index) => {
                  const status = statusConfig[idea.status];
                  const cat = categoryConfig[idea.category];
                  return (
                    <motion.tr
                      key={idea.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.02 * index }}
                      className={`border-b last:border-0 hover:bg-muted/30 transition-colors cursor-pointer ${idea.flagged ? "bg-red-500/5" : ""}`}
                      onClick={() => onViewIdea(idea.id)}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {idea.featured && <Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400 shrink-0" />}
                          {idea.flagged && <Flag className="h-3.5 w-3.5 text-red-500 shrink-0" />}
                          {idea.mediaUrl && (() => {
                            const isVideo = idea.mediaType === "video";
                            const src = idea.mediaUrl.startsWith("data:")
                              ? idea.mediaUrl
                              : toProxiedMediaUrl(idea.mediaUrl);
                            return isVideo ? (
                              <video src={src} className="h-9 w-12 rounded object-cover border bg-black shrink-0" muted />
                            ) : (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={src} alt="" className="h-9 w-12 rounded object-cover border shrink-0" />
                            );
                          })()}
                          <div className="min-w-0">
                            <span className="text-[10px] font-mono text-muted-foreground">{idea.id}</span>
                            <p className="text-sm font-medium truncate max-w-[280px]">{idea.title}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Avatar className="h-6 w-6"><AvatarFallback className="text-[9px] bg-primary/10 text-primary">{idea.authorInitials}</AvatarFallback></Avatar>
                          <span className="text-sm">{idea.author}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 flex-wrap">
                          <Badge variant="outline" className={`text-[9px] ${cat.bg} ${cat.color}`}>{cat.label}</Badge>
                          {idea.categories && idea.categories.length > 1 && idea.categories.slice(1).map(c => (
                            <Badge key={c} variant="outline" className={`text-[8px] ${categoryConfig[c].bg} ${categoryConfig[c].color}`}>{categoryConfig[c].label.split(" ")[0]}</Badge>
                          ))}
                          {idea.target && <Badge variant="outline" className={`text-[9px] ${targetConfig[idea.target].bg} ${targetConfig[idea.target].color}`}>{targetConfig[idea.target].label}</Badge>}
                          {idea.ideaCode && <Badge variant="outline" className="text-[8px] h-4 font-mono">{idea.ideaCode}</Badge>}
                          {idea.countries && idea.countries.length > 0 && (
                            <span className="inline-flex items-center gap-0.5">
                              {idea.countries.slice(0, 4).map(c => {
                                const countryMap: Record<string, string> = { fr: "fr", en: "gb", de: "de", es: "es", it: "it", pt: "pt", nl: "nl", pl: "pl", ro: "ro", sv: "se", da: "dk", fi: "fi", el: "gr", cs: "cz", hu: "hu", bg: "bg", hr: "hr", sk: "sk", sl: "si", et: "ee", lv: "lv", lt: "lt", ga: "ie", mt: "mt" };
                                return (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img key={c} src={`https://flagcdn.com/16x12/${countryMap[c] || c}.png`} alt={c} className="h-3 w-4 rounded-[1px] object-cover" />
                                );
                              })}
                              {idea.countries.length > 4 && <span className="text-[8px] text-muted-foreground">+{idea.countries.length - 4}</span>}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span className="flex items-center justify-center gap-1 text-xs"><Heart className="h-3 w-3 text-rose-400" />{idea.votes}</span>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span className="flex items-center justify-center gap-1 text-xs"><MessageSquare className="h-3 w-3 text-muted-foreground" />{idea.comments}</span>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span className="flex items-center justify-center gap-1 text-xs"><Eye className="h-3 w-3 text-muted-foreground" />{idea.views}</span>
                      </td>
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <Select value={idea.status} onValueChange={(v) => handleStatusChange(idea.id, v as IdeaStatus)}>
                          <SelectTrigger className={`h-7 w-[120px] text-xs ${status.bg} ${status.color} border-0`}>
                            <div className="flex items-center gap-1.5">
                              <div className={`h-2 w-2 rounded-full ${status.dot}`} />
                              <SelectValue />
                            </div>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="nouvelle">Nouvelle</SelectItem>
                            <SelectItem value="en_cours">En cours</SelectItem>
                            <SelectItem value="planifiee">Planifiée</SelectItem>
                            <SelectItem value="realisee">Réalisée</SelectItem>
                            <SelectItem value="rejetee">Rejetée</SelectItem>
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleToggleFeatured(idea)} disabled={pendingId === idea.id} title={idea.featured ? "Retirer de la une" : "Mettre en avant"}>
                            {pendingId === idea.id
                              ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              : <Star className={`h-3.5 w-3.5 ${idea.featured ? "text-amber-400 fill-amber-400" : "text-muted-foreground"}`} />}
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setEditingIdea(idea)} title="Modifier">
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setReportingIdea(idea)} title="Signaler">
                            <Flag className="h-3.5 w-3.5 text-amber-500" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDelete(idea)} disabled={pendingId === idea.id} title="Mettre à la corbeille">
                            {pendingId === idea.id
                              ? <Loader2 className="h-3.5 w-3.5 animate-spin text-destructive" />
                              : <Trash2 className="h-3.5 w-3.5 text-destructive" />}
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onViewIdea(idea.id)} title="Voir détail">
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 && listStatus === "loading" && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground/70 mb-2" />
              <p className="text-sm text-muted-foreground">Chargement des idées…</p>
            </div>
          )}
          {filtered.length === 0 && listStatus === "success" && ideas.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Lightbulb className="h-8 w-8 text-muted-foreground/50 mb-2" />
              <p className="text-sm text-muted-foreground">Aucune idée pour le moment</p>
              <p className="text-xs text-muted-foreground mt-1">Crée la première via le bouton « Nouvelle idée ».</p>
            </div>
          )}
          {filtered.length === 0 && ideas.length > 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Lightbulb className="h-8 w-8 text-muted-foreground/50 mb-2" />
              <p className="text-sm text-muted-foreground">Aucune idée ne correspond aux filtres</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit dialog — opened from each row's pencil icon. */}
      {editingIdea && (
        <EditIdeaDialog
          open={!!editingIdea}
          onOpenChange={(o) => { if (!o) setEditingIdea(null); }}
          existing={editingIdea}
          onUpdated={() => { setEditingIdea(null); reload(); }}
        />
      )}

      {/* Report dialog — opened from each row's flag icon. */}
      <ReportIdeaDialog
        open={!!reportingIdea}
        onOpenChange={(o) => { if (!o) setReportingIdea(null); }}
        idea={reportingIdea}
        onReported={() => { setReportingIdea(null); reload(); }}
      />
    </div>
  );
}
