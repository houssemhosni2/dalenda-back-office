"use client";

import { useState, useMemo } from "react";
import { motion } from "motion/react";
import {
  Search,
  ArrowUpRight,
  CheckCircle2,
  XCircle,
  Heart,
  MessageSquare,
  Eye,
  Flag,
  Star,
  Trash2,
  Lightbulb,
  PlusIcon,
  XIcon,
  CalendarIcon,
  CheckIcon,
  ShieldCheckIcon,
  UsersIcon,
  BuildingIcon,
} from "lucide-react";
import { AnimatePresence } from "motion/react";
import { Textarea } from "@/components/ui/textarea";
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
  allIdeas as initialIdeas,
  statusConfig,
  categoryConfig,
  targetConfig,
  type AdminIdea,
  type IdeaStatus,
  type IdeaCategory,
  type IdeaTarget,
} from "./ideas-shared-data";

export function IdeasTable({ onViewIdea }: { onViewIdea: (id: string) => void }) {
  const [ideas, setIdeas] = useState(initialIdeas);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"votes" | "recent" | "comments">("votes");
  // Create form
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newSummary, setNewSummary] = useState("");
  const [newCategory, setNewCategory] = useState<IdeaCategory>("ia");
  const [newTarget, setNewTarget] = useState<IdeaTarget>("both");
  const [newPublishDate, setNewPublishDate] = useState("");
  const [newTags, setNewTags] = useState("");

  const filtered = useMemo(() => {
    let list = [...ideas];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(i => i.title.toLowerCase().includes(q) || i.id.toLowerCase().includes(q) || i.author.toLowerCase().includes(q) || i.tags.some(t => t.toLowerCase().includes(q)));
    }
    if (statusFilter !== "all") list = list.filter(i => i.status === statusFilter);
    if (categoryFilter !== "all") list = list.filter(i => i.category === categoryFilter);
    if (sortBy === "votes") list.sort((a, b) => b.votes - a.votes);
    else if (sortBy === "comments") list.sort((a, b) => b.comments - a.comments);
    else list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return list;
  }, [ideas, search, statusFilter, categoryFilter, sortBy]);

  const handleStatusChange = (ideaId: string, newStatus: IdeaStatus) => {
    setIdeas(prev => prev.map(i => i.id === ideaId ? { ...i, status: newStatus, updatedAt: "Aujourd'hui" } : i));
    toast.success(`Statut de ${ideaId} → ${statusConfig[newStatus].label}`);
  };

  const handleDelete = (ideaId: string) => {
    setIdeas(prev => prev.filter(i => i.id !== ideaId));
    toast.success(`${ideaId} supprimée`);
  };

  const handleToggleFeatured = (ideaId: string) => {
    setIdeas(prev => prev.map(i => i.id === ideaId ? { ...i, featured: !i.featured } : i));
    toast.success("Mise en avant mise à jour");
  };

  const handleToggleFlagged = (ideaId: string) => {
    setIdeas(prev => prev.map(i => i.id === ideaId ? { ...i, flagged: !i.flagged } : i));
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

  const handleCreate = () => {
    if (!newTitle.trim()) { toast.error("Le titre est requis"); return; }
    const newIdea: AdminIdea = {
      id: `IDEA-${String(ideas.length + 1).padStart(3, "0")}`,
      title: newTitle.trim(),
      summary: newSummary.trim(),
      author: "Admin",
      authorEmail: "admin@jaido.fr",
      authorInitials: "AD",
      category: newCategory,
      tags: newTags.split(",").map(t => t.trim()).filter(Boolean),
      status: newPublishDate ? "planifiee" : "nouvelle",
      votes: 0, comments: 0, views: 0,
      createdAt: "Aujourd'hui",
      updatedAt: "Aujourd'hui",
      adminResponse: null,
      assignedTo: null,
      featured: false,
      flagged: false,
      target: newTarget,
      publishDate: newPublishDate || undefined,
      createdByAdmin: true,
    };
    setIdeas(prev => [newIdea, ...prev]);
    setShowCreate(false);
    setNewTitle(""); setNewSummary(""); setNewCategory("ia"); setNewTarget("both"); setNewPublishDate(""); setNewTags("");
    toast.success(`Idée "${newIdea.title}" créée${newPublishDate ? ` — publication planifiée le ${newPublishDate}` : ""}`);
  };

  return (
    <div className="space-y-4">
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

      {/* Create Idea Modal */}
      <AnimatePresence>
        {showCreate && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowCreate(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              onClick={e => e.stopPropagation()} className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl border bg-background shadow-2xl">
              <div className="flex items-center justify-between border-b px-6 py-4">
                <div>
                  <h2 className="font-semibold">Créer une idée (Admin)</h2>
                  <p className="text-xs text-muted-foreground">L&apos;idée sera publiée au nom de l&apos;administration</p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => setShowCreate(false)}><XIcon className="h-4 w-4" /></Button>
              </div>
              <div className="p-6 space-y-4">
                {/* Title */}
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Titre de l&apos;idée *</label>
                  <Input value={newTitle} onChange={e => setNewTitle(e.target.value)} placeholder="Ex: Nouveau système de notifications..." className="mt-1" />
                </div>

                {/* Summary */}
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Description</label>
                  <Textarea value={newSummary} onChange={e => setNewSummary(e.target.value)}
                    placeholder="Décrivez l'idée en détail..." className="mt-1" rows={3} />
                </div>

                {/* Category + Target (side by side) */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Catégorie</label>
                    <Select value={newCategory} onValueChange={v => setNewCategory(v as IdeaCategory)}>
                      <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {categories.map(c => <SelectItem key={c} value={c}>{categoryConfig[c].label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Cible</label>
                    <div className="flex gap-2 mt-1">
                      {(["b2b", "b2c", "both"] as IdeaTarget[]).map(t => (
                        <button key={t} onClick={() => setNewTarget(t)}
                          className={`flex-1 rounded-lg border py-2 text-xs font-medium transition-all ${newTarget === t ? `${targetConfig[t].bg} border-primary/30 ${targetConfig[t].color}` : "hover:bg-muted/50"}`}>
                          {targetConfig[t].label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Publish Date */}
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Date de publication (optionnel)</label>
                  <Input type="date" value={newPublishDate} onChange={e => setNewPublishDate(e.target.value)} className="mt-1" />
                  <p className="text-[10px] text-muted-foreground mt-1">
                    {newPublishDate ? `Sera publiée le ${newPublishDate} avec le statut "Planifiée"` : "Si vide, l'idée sera publiée immédiatement avec le statut \"Nouvelle\""}
                  </p>
                </div>

                {/* Tags */}
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Tags (séparés par des virgules)</label>
                  <Input value={newTags} onChange={e => setNewTags(e.target.value)} placeholder="Ex: IA, Productivité, UX..." className="mt-1" />
                </div>
              </div>
              <div className="flex justify-end gap-3 border-t px-6 py-4">
                <Button variant="outline" onClick={() => setShowCreate(false)}>Annuler</Button>
                <Button onClick={handleCreate} className="gap-1.5"><CheckIcon className="h-4 w-4" /> Créer l&apos;idée</Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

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
                          <div>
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
                          {idea.target && <Badge variant="outline" className={`text-[9px] ${targetConfig[idea.target].bg} ${targetConfig[idea.target].color}`}>{targetConfig[idea.target].label}</Badge>}
                          {idea.createdByAdmin && <Badge className="bg-primary/10 text-primary text-[8px] h-4">Admin</Badge>}
                          {idea.publishDate && <Badge variant="outline" className="text-[8px] h-4 gap-0.5"><CalendarIcon className="h-2.5 w-2.5" />{idea.publishDate}</Badge>}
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
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleToggleFeatured(idea.id)} title={idea.featured ? "Retirer de la une" : "Mettre en avant"}>
                            <Star className={`h-3.5 w-3.5 ${idea.featured ? "text-amber-400 fill-amber-400" : "text-muted-foreground"}`} />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDelete(idea.id)} title="Supprimer">
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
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
          {filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Lightbulb className="h-8 w-8 text-muted-foreground/50 mb-2" />
              <p className="text-sm text-muted-foreground">Aucune idée trouvée</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
