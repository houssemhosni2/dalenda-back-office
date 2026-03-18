"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  Eye,
  BookOpen,
  Clock,
  Tag,
  Save,
  X,
  GripVertical,
  FileText,
  ExternalLink
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { toast } from "sonner";

// ─── Data ────────────────────────────────────────────────────────────────────

interface Article {
  id: string;
  title: string;
  description: string;
  content: string;
  category: string;
  tag: string;
  readTime: string;
  status: "published" | "draft";
  views: number;
  helpful: number;
  updatedAt: string;
}

const initialArticles: Article[] = [
  { id: "KB-001", title: "Guide de démarrage rapide", description: "Apprenez les bases de Jaido en 5 minutes", content: "# Guide de démarrage\n\nBienvenue sur Jaido...", category: "Général", tag: "Débutant", readTime: "5 min", status: "published", views: 1247, helpful: 89, updatedAt: "15 Mar 2026" },
  { id: "KB-002", title: "Maîtriser l'AI Chat", description: "Techniques avancées pour l'intelligence artificielle", content: "# AI Chat Avancé\n\nDécouvrez les fonctionnalités...", category: "AI Chat", tag: "Avancé", readTime: "10 min", status: "published", views: 892, helpful: 76, updatedAt: "14 Mar 2026" },
  { id: "KB-003", title: "Automatisations avancées", description: "Créez des workflows multi-étapes complexes", content: "# Automatisations\n\nCréez des workflows...", category: "Automatisation", tag: "Avancé", readTime: "15 min", status: "published", views: 634, helpful: 62, updatedAt: "12 Mar 2026" },
  { id: "KB-004", title: "Gestion d'équipe et permissions", description: "Rôles, permissions et collaboration efficace", content: "# Gestion d'équipe\n\nApprenez à gérer...", category: "Général", tag: "Intermédiaire", readTime: "8 min", status: "published", views: 521, helpful: 54, updatedAt: "10 Mar 2026" },
  { id: "KB-005", title: "API REST & Intégrations", description: "Connectez Jaido à vos outils existants", content: "# API & Intégrations\n\nNotre API REST...", category: "Développeur", tag: "Développeur", readTime: "12 min", status: "published", views: 345, helpful: 41, updatedAt: "8 Mar 2026" },
  { id: "KB-006", title: "Migration depuis un autre outil", description: "Guide étape par étape pour migrer vos données", content: "# Migration\n\nSuivez ce guide...", category: "Général", tag: "Intermédiaire", readTime: "7 min", status: "draft", views: 0, helpful: 0, updatedAt: "18 Mar 2026" },
  { id: "KB-007", title: "Webhooks et événements", description: "Recevez des notifications en temps réel", content: "# Webhooks\n\nConfigurez des webhooks...", category: "Développeur", tag: "Avancé", readTime: "10 min", status: "draft", views: 0, helpful: 0, updatedAt: "17 Mar 2026" }
];

const categories = ["Général", "AI Chat", "Automatisation", "Développeur", "Facturation"];
const tags = ["Débutant", "Intermédiaire", "Avancé", "Développeur"];

// ─── Component ───────────────────────────────────────────────────────────────

export function KnowledgeBaseManager() {
  const [articles, setArticles] = useState(initialArticles);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Form state
  const [formTitle, setFormTitle] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formContent, setFormContent] = useState("");
  const [formCategory, setFormCategory] = useState("Général");
  const [formTag, setFormTag] = useState("Débutant");
  const [formReadTime, setFormReadTime] = useState("5 min");

  const filtered = articles.filter(a => {
    if (search && !a.title.toLowerCase().includes(search.toLowerCase())) return false;
    if (statusFilter !== "all" && a.status !== statusFilter) return false;
    return true;
  });

  const publishedCount = articles.filter(a => a.status === "published").length;
  const draftCount = articles.filter(a => a.status === "draft").length;
  const totalViews = articles.reduce((s, a) => s + a.views, 0);

  const resetForm = () => {
    setFormTitle("");
    setFormDesc("");
    setFormContent("");
    setFormCategory("Général");
    setFormTag("Débutant");
    setFormReadTime("5 min");
  };

  const handleCreate = () => {
    setIsCreating(true);
    setEditingId(null);
    resetForm();
  };

  const handleEdit = (article: Article) => {
    setEditingId(article.id);
    setIsCreating(false);
    setFormTitle(article.title);
    setFormDesc(article.description);
    setFormContent(article.content);
    setFormCategory(article.category);
    setFormTag(article.tag);
    setFormReadTime(article.readTime);
  };

  const handleSave = () => {
    if (!formTitle.trim()) { toast.error("Le titre est requis"); return; }
    if (isCreating) {
      const newArticle: Article = {
        id: `KB-${String(articles.length + 1).padStart(3, "0")}`,
        title: formTitle,
        description: formDesc,
        content: formContent,
        category: formCategory,
        tag: formTag,
        readTime: formReadTime,
        status: "draft",
        views: 0,
        helpful: 0,
        updatedAt: "Aujourd'hui"
      };
      setArticles(prev => [newArticle, ...prev]);
      toast.success("Article créé (brouillon)");
    } else if (editingId) {
      setArticles(prev => prev.map(a => a.id === editingId ? {
        ...a, title: formTitle, description: formDesc, content: formContent,
        category: formCategory, tag: formTag, readTime: formReadTime, updatedAt: "Aujourd'hui"
      } : a));
      toast.success("Article mis à jour");
    }
    setIsCreating(false);
    setEditingId(null);
    resetForm();
  };

  const handleDelete = (id: string) => {
    setArticles(prev => prev.filter(a => a.id !== id));
    toast.success("Article supprimé");
  };

  const handleToggleStatus = (id: string) => {
    setArticles(prev => prev.map(a => a.id === id ? { ...a, status: a.status === "published" ? "draft" : "published" } : a));
    toast.success("Statut mis à jour");
  };

  const handleCancel = () => {
    setIsCreating(false);
    setEditingId(null);
    resetForm();
  };

  const isEditing = isCreating || editingId !== null;

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { label: "Articles publiés", value: publishedCount, icon: BookOpen, color: "text-emerald-500", bg: "bg-emerald-500/10" },
          { label: "Brouillons", value: draftCount, icon: FileText, color: "text-amber-500", bg: "bg-amber-500/10" },
          { label: "Vues totales", value: totalViews.toLocaleString("fr-FR"), icon: Eye, color: "text-blue-500", bg: "bg-blue-500/10" }
        ].map((stat, i) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
            <Card>
              <CardContent className="p-4 flex items-center gap-3">
                <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${stat.bg}`}>
                  <stat.icon className={`h-4 w-4 ${stat.color}`} />
                </div>
                <div>
                  <p className="text-lg font-bold">{stat.value}</p>
                  <p className="text-[11px] text-muted-foreground">{stat.label}</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Editor Panel */}
      <AnimatePresence>
        {isEditing && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <Card className="border-primary/20">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium">
                    {isCreating ? "Nouvel article" : "Modifier l'article"}
                  </CardTitle>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={handleCancel}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Titre</label>
                    <Input value={formTitle} onChange={(e) => setFormTitle(e.target.value)} placeholder="Titre de l'article" />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Description courte</label>
                    <Input value={formDesc} onChange={(e) => setFormDesc(e.target.value)} placeholder="Description" />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Catégorie</label>
                    <Select value={formCategory} onValueChange={setFormCategory}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Niveau</label>
                    <Select value={formTag} onValueChange={setFormTag}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {tags.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Temps de lecture</label>
                    <Input value={formReadTime} onChange={(e) => setFormReadTime(e.target.value)} placeholder="5 min" />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Contenu (Markdown)</label>
                  <Textarea value={formContent} onChange={(e) => setFormContent(e.target.value)} placeholder="Contenu de l'article en Markdown..." className="min-h-[150px] font-mono text-sm" />
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={handleCancel}>Annuler</Button>
                  <Button onClick={handleSave} className="gap-1.5">
                    <Save className="h-3.5 w-3.5" />
                    {isCreating ? "Créer (brouillon)" : "Enregistrer"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toolbar */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.15 }}
        className="flex flex-wrap items-center gap-3"
      >
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Rechercher un article..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[140px]"><SelectValue placeholder="Statut" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous</SelectItem>
            <SelectItem value="published">Publiés</SelectItem>
            <SelectItem value="draft">Brouillons</SelectItem>
          </SelectContent>
        </Select>
        {!isEditing && (
          <Button onClick={handleCreate} className="gap-1.5">
            <Plus className="h-4 w-4" />
            Nouvel article
          </Button>
        )}
      </motion.div>

      {/* Articles List */}
      <Card>
        <CardContent className="p-0">
          <div className="divide-y">
            {filtered.map((article, index) => (
              <motion.div
                key={article.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.02 * index }}
                className="flex items-center gap-4 px-4 py-3 hover:bg-muted/30 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-mono text-muted-foreground">{article.id}</span>
                    <h3 className="text-sm font-medium">{article.title}</h3>
                    <Badge variant="outline" className={`text-[9px] ${article.status === "published" ? "bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800" : "bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800"}`}>
                      {article.status === "published" ? "Publié" : "Brouillon"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">{article.description}</p>
                  <div className="flex items-center gap-3 mt-1 text-[10px] text-muted-foreground">
                    <span className="flex items-center gap-1"><Tag className="h-3 w-3" />{article.category}</span>
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{article.readTime}</span>
                    <span className="flex items-center gap-1"><Eye className="h-3 w-3" />{article.views} vues</span>
                    <span>Modifié: {article.updatedAt}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleToggleStatus(article.id)} title={article.status === "published" ? "Dépublier" : "Publier"}>
                    {article.status === "published" ? <Eye className="h-3.5 w-3.5 text-emerald-500" /> : <ExternalLink className="h-3.5 w-3.5 text-amber-500" />}
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleEdit(article)}>
                    <Edit3 className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDelete(article.id)}>
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                </div>
              </motion.div>
            ))}
          </div>
          {filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <BookOpen className="h-8 w-8 text-muted-foreground/50 mb-2" />
              <p className="text-sm text-muted-foreground">Aucun article trouvé</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
