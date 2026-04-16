"use client";

import { useState, useMemo, useEffect } from "react";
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
  ImageIcon,
  VideoIcon,
  SparklesIcon,
  ChevronRightIcon,
  SaveIcon,
  FileTextIcon,
  BoldIcon,
  ItalicIcon,
  UnderlineIcon,
  StrikethroughIcon,
  CodeIcon,
  LinkIcon,
  MaximizeIcon,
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
import { RichTextEditorDemo } from "@/components/ui/custom/tiptap/rich-text-editor";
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

export function IdeasTable({ onViewIdea, onIdeasChange }: { onViewIdea: (id: string) => void; onIdeasChange?: (ideas: AdminIdea[]) => void }) {
  const [ideas, setIdeas] = useState<AdminIdea[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("jaido-admin-ideas");
      if (saved) {
        try {
          const parsed = JSON.parse(saved) as AdminIdea[];
          const savedIds = new Set(parsed.map((i: AdminIdea) => i.id));
          const newFromCode = initialIdeas.filter(i => !savedIds.has(i.id));
          if (newFromCode.length > 0) return [...parsed, ...newFromCode];
          return parsed;
        } catch { /* ignore */ }
      }
    }
    return initialIdeas;
  });
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"votes" | "recent" | "comments">("votes");
  // Create form (wizard)
  const [showCreate, setShowCreate] = useState(false);
  const [createStep, setCreateStep] = useState(1);
  const [newTitle, setNewTitle] = useState("");
  const [newSummary, setNewSummary] = useState("");
  const [newCategories, setNewCategories] = useState<IdeaCategory[]>(["ia"]);
  const [newTarget, setNewTarget] = useState<IdeaTarget>("both");
  const [newPublishDate, setNewPublishDate] = useState("");
  const [newTags, setNewTags] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newImageMethod, setNewImageMethod] = useState<"image" | "video" | "ia">("ia");
  const [newImagePrompt, setNewImagePrompt] = useState("");
  const [newMediaFiles, setNewMediaFiles] = useState<{ name: string; type: "image" | "video" }[]>([]);
  const [newCountries, setNewCountries] = useState<string[]>(["fr"]);
  const [showAllCountries, setShowAllCountries] = useState(false);

  // Sync ideas to parent (for Agenda)
  useEffect(() => { if (onIdeasChange) onIdeasChange(ideas); }, [ideas, onIdeasChange]);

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
      category: newCategories[0] || "ia",
      tags: [...newTags.split(",").map(t => t.trim()).filter(Boolean), ...newCategories.slice(1).map(c => categoryConfig[c].label)],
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
      countries: newCountries.length > 0 ? newCountries : undefined,
      content: newContent.trim() || undefined,
      categories: newCategories.length > 1 ? newCategories : undefined,
      mediaFiles: newMediaFiles.length > 0 ? newMediaFiles : undefined,
    };
    setIdeas(prev => [newIdea, ...prev]);
    setShowCreate(false);
    setNewTitle(""); setNewSummary(""); setNewCategories(["ia"]); setNewTarget("both"); setNewPublishDate(""); setNewTags("");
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

      {/* Create Idea Modal — 3-Step Wizard (like reference) */}
      <AnimatePresence>
        {showCreate && (() => {
          const stepNames = ["Titre & Catégorie", "Résumé", "Contenu", "Cible", "Confirmation"];
          const isSubmitted = createStep === 6;
          const canNext = createStep === 1 ? newTitle.length > 5 : createStep === 2 ? newSummary.length > 10 : true;
          return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200"
              onClick={() => { if (!isSubmitted) { setShowCreate(false); setCreateStep(1); } }} />

            {/* Modal */}
            <div className={`relative z-10 w-full overflow-hidden rounded-2xl sm:rounded-3xl bg-background shadow-2xl animate-in zoom-in-95 slide-in-from-bottom-4 duration-300 transition-all ${createStep === 3 ? "max-w-3xl" : "max-w-lg"}`}>

              {/* Submitted success */}
              {isSubmitted ? (
                <div className="flex flex-col items-center justify-center gap-4 px-6 py-12 animate-in zoom-in-50 fade-in duration-500">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30 animate-in zoom-in-0 duration-500">
                    <CheckIcon className="h-10 w-10 text-green-600 dark:text-green-400" strokeWidth={3} />
                  </div>
                  <div className="text-center">
                    <h3 className="text-lg font-bold">Idée soumise !</h3>
                    <p className="mt-1 text-sm text-muted-foreground">Votre idée est maintenant visible par la communauté</p>
                  </div>
                  <div className="mt-2 flex items-center gap-3">
                    {[0, 1, 2].map(i => (
                      <span key={i} className="h-2 w-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: `${i * 0.2}s` }} />
                    ))}
                  </div>
                </div>
              ) : (
                <>
                {/* Header gradient */}
                <div className="relative overflow-hidden bg-gradient-to-br from-primary to-violet-600 px-6 py-5 text-white">
                  <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
                  <div className="pointer-events-none absolute left-1/2 top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/5 blur-xl" />
                  <div className="relative z-10">
                    <div className="mb-1 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Lightbulb className="h-5 w-5" />
                        <span className="font-bold">Soumettre une idée</span>
                      </div>
                      <button onClick={() => { setShowCreate(false); setCreateStep(1); }}
                        className="rounded-full p-1 hover:bg-white/20 transition-colors">
                        <XIcon className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="text-xs text-white/70">Vos idées façonnent le produit</p>
                  </div>
                  {/* Stepper */}
                  <div className="relative z-10 mt-4 flex items-center gap-2">
                    {stepNames.map((name, si) => (
                      <div key={si} className="contents">
                        <div className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold transition-all ${
                          createStep > si + 1 ? "bg-white text-primary" :
                          createStep === si + 1 ? "bg-white/30 text-white ring-2 ring-white" :
                          "bg-white/10 text-white/50"}`}>
                          {createStep > si + 1 ? <CheckIcon className="h-3 w-3" /> : si + 1}
                        </div>
                        <span className={`text-[10px] font-medium ${createStep === si + 1 ? "text-white" : "text-white/50"}`}>{name}</span>
                        {si < stepNames.length - 1 && <div className={`flex-1 h-px ${createStep > si + 1 ? "bg-white" : "bg-white/20"}`} />}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Form content */}
                <div className="p-6">
                  {/* Step 1: Titre & Catégorie */}
                  {createStep === 1 && (
                    <div className="space-y-4 animate-in slide-in-from-right-4 fade-in duration-300">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-muted-foreground uppercase tracking-wide">Titre de l&apos;idée</label>
                        <Input autoFocus value={newTitle} onChange={e => setNewTitle(e.target.value)}
                          placeholder="Ex: Assistant IA pour automatiser les rapports hebdomadaires"
                          className="rounded-xl" />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-muted-foreground uppercase tracking-wide">Catégorie <span className="font-normal text-muted-foreground/60">(multi-sélection)</span></label>
                        <div className="grid grid-cols-3 gap-2">
                          {categories.map(c => {
                            const isSelected = newCategories.includes(c);
                            return (
                              <button key={c} onClick={() => setNewCategories(prev => isSelected ? prev.filter(x => x !== c) : [...prev, c])}
                                className={`rounded-xl border px-3 py-2 text-xs font-medium transition-all hover:scale-105 ${isSelected
                                  ? "border-primary bg-primary/10 text-primary"
                                  : "border-border/60 text-muted-foreground hover:border-primary/40 hover:text-foreground"}`}>
                                {isSelected && <CheckIcon className="h-3 w-3 inline mr-1" />}
                                {categoryConfig[c].label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-muted-foreground uppercase tracking-wide">Image ou vidéo (optionnel)</label>
                        <div className="grid grid-cols-3 gap-2">
                          {([
                            { id: "image" as const, accept: "image/*", label: "Image", icon: ImageIcon },
                            { id: "video" as const, accept: "video/*", label: "Vidéo", icon: VideoIcon },
                            { id: "ia" as const, accept: "", label: "IA", icon: SparklesIcon },
                          ]).map(m => (
                            <label key={m.id}
                              className={`flex flex-col items-center gap-2 rounded-xl border-2 border-dashed p-4 transition-all hover:scale-105 cursor-pointer ${newImageMethod === m.id ? "border-primary/50 bg-primary/5" : "border-border/40 hover:border-border/60"}`}>
                              {m.id !== "ia" && (
                                <input type="file" accept={m.accept} multiple className="hidden"
                                  onChange={e => {
                                    setNewImageMethod(m.id);
                                    const files = e.target.files;
                                    if (files) {
                                      const items = Array.from(files).map(f => ({ name: f.name, type: m.id as "image" | "video" }));
                                      setNewMediaFiles(prev => [...prev, ...items]);
                                      toast.success(`${files.length} ${m.label.toLowerCase()}${files.length > 1 ? "s" : ""} ajouté${files.length > 1 ? "s" : ""}`);
                                    }
                                    e.target.value = "";
                                  }} />
                              )}
                              {m.id === "ia" && <input type="button" className="hidden" onClick={() => setNewImageMethod("ia")} />}
                              <m.icon className={`h-6 w-6 ${newImageMethod === m.id || newMediaFiles.some(f => f.type === m.id) ? "text-primary" : "text-muted-foreground/30"}`}
                                onClick={() => { if (m.id === "ia") setNewImageMethod("ia"); }} />
                              <span className={`text-[10px] font-medium ${newImageMethod === m.id || newMediaFiles.some(f => f.type === m.id) ? "text-primary" : "text-muted-foreground/50"}`}>{m.label}</span>
                            </label>
                          ))}
                        </div>
                        {/* Uploaded media files */}
                        {newMediaFiles.length > 0 && (
                          <div className="mt-2 space-y-1">
                            {newMediaFiles.map((f, fi) => (
                              <div key={fi} className="flex items-center gap-2 rounded-lg border border-border/50 bg-muted/20 px-2.5 py-1.5">
                                {f.type === "image" ? <ImageIcon className="h-3 w-3 text-violet-500" /> : <VideoIcon className="h-3 w-3 text-blue-500" />}
                                <span className="text-[10px] font-medium truncate flex-1">{f.name}</span>
                                <button onClick={() => setNewMediaFiles(prev => prev.filter((_, i) => i !== fi))}
                                  className="text-muted-foreground/40 hover:text-red-500 transition-colors">
                                  <XIcon className="h-3 w-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                        {newImageMethod === "ia" && (
                          <Input value={newImagePrompt} onChange={e => setNewImagePrompt(e.target.value)}
                            placeholder="Décrivez l'image à générer (ou laissez vide pour utiliser le titre)"
                            className="mt-2 text-xs rounded-xl" />
                        )}
                      </div>
                    </div>
                  )}

                  {/* Step 2: Résumé */}
                  {createStep === 2 && (
                    <div className="space-y-4 animate-in slide-in-from-right-4 fade-in duration-300">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-muted-foreground uppercase tracking-wide">Résumé de l&apos;idée</label>
                        <Textarea autoFocus value={newSummary} onChange={e => setNewSummary(e.target.value)}
                          placeholder="Décrivez le problème que ça résout et comment. Plus c'est précis, plus c'est impactant..."
                          className="min-h-[120px] rounded-xl resize-none" />
                        <p className="mt-1 text-right text-[10px] text-muted-foreground">{newSummary.length} caractères</p>
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-muted-foreground uppercase tracking-wide">Tags (optionnel)</label>
                        <Input value={newTags} onChange={e => setNewTags(e.target.value)} placeholder="Ex: IA, Productivité, Équipe" className="rounded-xl" />
                      </div>
                    </div>
                  )}

                  {/* Step 3: Contenu détaillé (Tiptap) */}
                  {createStep === 3 && (
                    <div className="space-y-3 animate-in slide-in-from-right-4 fade-in duration-300">
                      <div>
                        <label className="text-xs font-bold text-primary uppercase tracking-wider">Contenu détaillé</label>
                        <p className="text-[10px] text-muted-foreground mt-0.5">Rédigez votre idée en détail. Vous pouvez ajouter des images, du texte formaté, des listes, etc.</p>
                      </div>
                      <RichTextEditorDemo
                        value={newContent}
                        onChange={v => setNewContent(typeof v === "string" ? v : "")}
                        output="html"
                        placeholder="Décrivez votre idée en détail : le problème, la solution, l'impact attendu... Ajoutez des images pour illustrer."
                        autofocus
                        className="rounded-xl min-h-[250px] max-h-[350px] border-border/60"
                        editorContentClassName="min-h-[200px] px-4 py-3 text-sm"
                      />
                    </div>
                  )}

                  {/* Step 4: Cible & Planification */}
                  {createStep === 4 && (
                    <div className="space-y-5 animate-in slide-in-from-right-4 fade-in duration-300">
                      <div>
                        <label className="mb-2 block text-xs font-semibold text-muted-foreground uppercase tracking-wide">Cible de l&apos;idée</label>
                        <div className="grid grid-cols-3 gap-3">
                          {(["b2b", "b2c", "both"] as IdeaTarget[]).map(t => (
                            <button key={t} onClick={() => setNewTarget(t)}
                              className={`flex flex-col items-center gap-2 rounded-2xl border-2 p-4 transition-all hover:scale-105 ${newTarget === t
                                ? `${targetConfig[t].bg} border-current ${targetConfig[t].color} shadow-md`
                                : "border-border/50 text-muted-foreground hover:border-border"}`}>
                              {t === "b2b" && <span className="text-2xl">🏢</span>}
                              {t === "b2c" && <span className="text-2xl">👤</span>}
                              {t === "both" && <span className="text-2xl">🌐</span>}
                              <span className="text-sm font-bold">{targetConfig[t].label}</span>
                              <span className="text-[10px] text-muted-foreground text-center">
                                {t === "b2b" ? "Entreprises & Professionnels" : t === "b2c" ? "Utilisateurs finaux" : "Les deux audiences"}
                              </span>
                              {newTarget === t && <CheckIcon className="h-4 w-4" />}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="mb-2 block text-xs font-semibold text-muted-foreground uppercase tracking-wide">Date de publication <span className="font-normal text-muted-foreground/60">(optionnel)</span></label>
                        <Input type="date" value={newPublishDate} onChange={e => setNewPublishDate(e.target.value)}
                          className="rounded-xl" />
                        <div className={`mt-2 flex items-start gap-2 rounded-xl p-3 ${newPublishDate ? "bg-violet-500/10 border border-violet-500/20" : "bg-muted/30 border border-border/50"}`}>
                          <CalendarIcon className={`h-4 w-4 mt-0.5 flex-shrink-0 ${newPublishDate ? "text-violet-500" : "text-muted-foreground/40"}`} />
                          <p className="text-xs text-muted-foreground">
                            {newPublishDate
                              ? <>Publication planifiée le <span className="font-semibold text-violet-600">{new Date(newPublishDate).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}</span> — statut &quot;Planifiée&quot;</>
                              : "Si aucune date n'est définie, l'idée sera publiée immédiatement avec le statut \"Nouvelle\""}
                          </p>
                        </div>
                      </div>

                      {/* Pays cibles */}
                      <div>
                        <label className="mb-2 block text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                          Pays cibles <span className="font-normal text-muted-foreground/60">({newCountries.length} sélectionné{newCountries.length > 1 ? "s" : ""})</span>
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {[
                            { code: "fr", label: "Français", country: "fr" },
                            { code: "en", label: "English", country: "gb" },
                            { code: "de", label: "Deutsch", country: "de" },
                            { code: "es", label: "Español", country: "es" },
                            { code: "it", label: "Italiano", country: "it" },
                            { code: "pt", label: "Português", country: "pt" },
                            { code: "nl", label: "Nederlands", country: "nl" },
                            { code: "pl", label: "Polski", country: "pl" },
                            ...(showAllCountries ? [
                              { code: "ro", label: "Română", country: "ro" },
                              { code: "sv", label: "Svenska", country: "se" },
                              { code: "da", label: "Dansk", country: "dk" },
                              { code: "fi", label: "Suomi", country: "fi" },
                              { code: "el", label: "Ελληνικά", country: "gr" },
                              { code: "cs", label: "Čeština", country: "cz" },
                              { code: "hu", label: "Magyar", country: "hu" },
                              { code: "bg", label: "Български", country: "bg" },
                              { code: "hr", label: "Hrvatski", country: "hr" },
                              { code: "sk", label: "Slovenčina", country: "sk" },
                              { code: "sl", label: "Slovenščina", country: "si" },
                              { code: "et", label: "Eesti", country: "ee" },
                              { code: "lv", label: "Latviešu", country: "lv" },
                              { code: "lt", label: "Lietuvių", country: "lt" },
                              { code: "ga", label: "Gaeilge", country: "ie" },
                              { code: "mt", label: "Malti", country: "mt" },
                            ] : []),
                          ].map(lang => {
                            const isSelected = newCountries.includes(lang.code);
                            return (
                              <button key={lang.code} onClick={() => setNewCountries(prev => isSelected ? prev.filter(c => c !== lang.code) : [...prev, lang.code])}
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] font-medium transition-all hover:scale-105 ${isSelected
                                  ? "border-primary bg-primary/10 text-primary shadow-sm"
                                  : "border-border/60 text-muted-foreground hover:border-primary/40"}`}>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={`https://flagcdn.com/16x12/${lang.country}.png`} alt={lang.label} className="h-3 w-4 rounded-[2px] object-cover" />
                                <span className="uppercase text-[10px]">{lang.code}</span>
                                <span className="hidden sm:inline">{lang.label}</span>
                                {isSelected && <CheckIcon className="h-3 w-3" />}
                              </button>
                            );
                          })}
                          <button onClick={() => setShowAllCountries(!showAllCountries)}
                            className="inline-flex items-center gap-1 rounded-full border border-dashed border-border/50 px-2.5 py-1.5 text-[10px] font-medium text-muted-foreground hover:text-foreground hover:border-border transition-all">
                            {showAllCountries ? "Moins" : `+17 pays`}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Step 5: Confirmation */}
                  {createStep === 5 && (
                    <div className="space-y-4 animate-in slide-in-from-right-4 fade-in duration-300">
                      <div className="rounded-2xl border border-border/50 bg-muted/20 p-4">
                        <div className="mb-3 flex items-center gap-2 flex-wrap">
                          {newCategories.map(c => (
                            <span key={c} className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ${categoryConfig[c].bg} ${categoryConfig[c].color}`}>
                              {categoryConfig[c].label}
                            </span>
                          ))}
                        </div>
                        <h3 className="font-semibold leading-snug">{newTitle || "Sans titre"}</h3>
                        <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{newSummary}</p>
                        {/* Media files preview */}
                        {newMediaFiles.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {newMediaFiles.map((f, fi) => (
                              <span key={fi} className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-background px-2 py-0.5 text-[10px]">
                                {f.type === "image" ? <ImageIcon className="h-2.5 w-2.5 text-violet-500" /> : <VideoIcon className="h-2.5 w-2.5 text-blue-500" />}
                                {f.name.length > 20 ? f.name.slice(0, 20) + "..." : f.name}
                              </span>
                            ))}
                          </div>
                        )}
                        {/* Target + Date */}
                        <div className="mt-3 flex items-center gap-2 flex-wrap">
                          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${targetConfig[newTarget].bg} ${targetConfig[newTarget].color}`}>
                            {newTarget === "b2b" ? "🏢" : newTarget === "b2c" ? "👤" : "🌐"} {targetConfig[newTarget].label}
                          </span>
                          {newPublishDate && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/10 text-violet-600 px-2 py-0.5 text-[10px] font-medium">
                              <CalendarIcon className="h-2.5 w-2.5" /> {new Date(newPublishDate).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
                            </span>
                          )}
                        </div>
                        {newTags && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {newTags.split(",").map(t => t.trim()).filter(Boolean).map(t => (
                              <span key={t} className="rounded-full border border-border/60 bg-background px-2 py-0.5 text-[10px]">{t}</span>
                            ))}
                          </div>
                        )}
                        {/* Countries */}
                        {newCountries.length > 0 && (
                          <div className="mt-2 flex items-center gap-1">
                            <span className="text-[10px] text-muted-foreground mr-1">🌍</span>
                            {newCountries.slice(0, 6).map(c => {
                              const countryMap: Record<string, string> = { fr: "fr", en: "gb", de: "de", es: "es", it: "it", pt: "pt", nl: "nl", pl: "pl", ro: "ro", sv: "se", da: "dk", fi: "fi", el: "gr", cs: "cz", hu: "hu", bg: "bg", hr: "hr", sk: "sk", sl: "si", et: "ee", lv: "lv", lt: "lt", ga: "ie", mt: "mt" };
                              return (
                                <span key={c} className="inline-flex items-center rounded-full border border-border/40 bg-background px-1.5 py-0.5">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img src={`https://flagcdn.com/16x12/${countryMap[c] || c}.png`} alt={c} className="h-2.5 w-3.5 rounded-[1px] object-cover" />
                                </span>
                              );
                            })}
                            {newCountries.length > 6 && <span className="text-[9px] text-muted-foreground">+{newCountries.length - 6}</span>}
                          </div>
                        )}
                      </div>
                      <div className="flex items-start gap-2 rounded-xl border border-green-200/60 bg-green-50/60 p-3 dark:border-green-900/30 dark:bg-green-950/20">
                        <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
                        <p className="text-xs text-muted-foreground">Votre idée sera examinée par l&apos;équipe produit et soumise au vote de la communauté.</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between border-t border-border/40 px-6 py-4">
                  <div className="flex items-center gap-3">
                    <button onClick={() => createStep > 1 ? setCreateStep(s => s - 1) : (() => { setShowCreate(false); setCreateStep(1); })()}
                      className="rounded-full px-4 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground">
                      {createStep === 1 ? "Annuler" : "Retour"}
                    </button>
                    <button className="flex items-center gap-1 rounded-full px-3 py-2 text-xs text-muted-foreground transition-colors hover:text-foreground"
                      onClick={() => toast.success("Brouillon sauvegardé")}>
                      <SaveIcon className="h-3 w-3" /> Brouillon
                    </button>
                  </div>
                  <Button onClick={() => {
                    if (createStep < 5) {
                      setCreateStep(s => s + 1);
                    } else {
                      setCreateStep(6);
                      setTimeout(() => {
                        handleCreate();
                        setCreateStep(1);
                        setNewContent(""); setNewImageMethod("ia"); setNewImagePrompt(""); setNewMediaFiles([]);
                        setShowCreate(false);
                      }, 1800);
                    }
                  }} disabled={!canNext} className="rounded-full px-6">
                    {createStep < 5 ? (
                      <>Suivant <ChevronRightIcon className="ml-1 h-3.5 w-3.5" /></>
                    ) : (
                      <><SparklesIcon className="mr-1.5 h-3.5 w-3.5" />Soumettre l&apos;idée</>
                    )}
                  </Button>
                </div>
                </>
              )}
            </div>
          </div>
          );
        })()}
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
                          {idea.categories && idea.categories.length > 1 && idea.categories.slice(1).map(c => (
                            <Badge key={c} variant="outline" className={`text-[8px] ${categoryConfig[c].bg} ${categoryConfig[c].color}`}>{categoryConfig[c].label.split(" ")[0]}</Badge>
                          ))}
                          {idea.target && <Badge variant="outline" className={`text-[9px] ${targetConfig[idea.target].bg} ${targetConfig[idea.target].color}`}>{targetConfig[idea.target].label}</Badge>}
                          {idea.createdByAdmin && <Badge className="bg-primary/10 text-primary text-[8px] h-4">Admin</Badge>}
                          {idea.publishDate && <Badge variant="outline" className="text-[8px] h-4 gap-0.5"><CalendarIcon className="h-2.5 w-2.5" />{idea.publishDate}</Badge>}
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
