"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  Save,
  X,
  HelpCircle,
  ChevronDown,
  ChevronRight,
  GripVertical,
  Eye,
  EyeOff,
  MessageSquare,
  Sparkles,
  Zap,
  Clock,
  LifeBuoy,
  CreditCard,
  FolderOpen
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

interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
  visible: boolean;
  order: number;
  views: number;
  helpful: number;
}

const categoryIcons: Record<string, typeof HelpCircle> = {
  "Général": LifeBuoy,
  "AI Chat": Sparkles,
  "Automatisation": Zap,
  "Tâches planifiées": Clock,
  "Facturation": CreditCard
};

const categoryColors: Record<string, { color: string; bg: string }> = {
  "Général": { color: "text-violet-500", bg: "bg-violet-500/10" },
  "AI Chat": { color: "text-blue-500", bg: "bg-blue-500/10" },
  "Automatisation": { color: "text-amber-500", bg: "bg-amber-500/10" },
  "Tâches planifiées": { color: "text-green-500", bg: "bg-green-500/10" },
  "Facturation": { color: "text-pink-500", bg: "bg-pink-500/10" }
};

const initialFaqs: FaqItem[] = [
  { id: "FAQ-001", question: "Comment démarrer avec Jaido ?", answer: "Après votre inscription, accédez au tableau de bord et commencez par configurer votre profil. Ensuite, explorez les fonctionnalités AI Chat ou configurez vos premières automatisations.", category: "Général", visible: true, order: 1, views: 2340, helpful: 89 },
  { id: "FAQ-002", question: "Quelles sont les limites de mon plan actuel ?", answer: "Consultez les détails dans Paramètres > Facturation. Chaque plan inclut un nombre défini de requêtes AI, d'automatisations et de tâches planifiées.", category: "Général", visible: true, order: 2, views: 1890, helpful: 76 },
  { id: "FAQ-003", question: "Comment inviter des membres dans mon équipe ?", answer: "Rendez-vous dans Paramètres > Membres d'équipe, cliquez sur 'Inviter'. Entrez l'email et définissez le rôle.", category: "Général", visible: true, order: 3, views: 1560, helpful: 82 },
  { id: "FAQ-004", question: "Comment fonctionne l'AI Chat ?", answer: "L'AI Chat utilise des modèles de langage avancés pour comprendre vos questions et fournir des réponses pertinentes.", category: "AI Chat", visible: true, order: 1, views: 3120, helpful: 91 },
  { id: "FAQ-005", question: "Puis-je entraîner l'AI avec mes propres données ?", answer: "Oui ! Uploadez des documents pour que l'AI les utilise comme contexte. Accédez à AI Chat > Configuration.", category: "AI Chat", visible: true, order: 2, views: 2450, helpful: 85 },
  { id: "FAQ-006", question: "Comment créer ma première automatisation ?", answer: "Allez dans Automatisation, cliquez sur 'Nouvelle automatisation'. Choisissez un déclencheur, ajoutez vos actions, puis activez.", category: "Automatisation", visible: true, order: 1, views: 1780, helpful: 78 },
  { id: "FAQ-007", question: "Quels services puis-je connecter ?", answer: "Jaido supporte Google Workspace, Slack, Notion, Airtable, et bien d'autres. Consultez Automatisation > Intégrations.", category: "Automatisation", visible: true, order: 2, views: 1340, helpful: 72 },
  { id: "FAQ-008", question: "Comment planifier une tâche récurrente ?", answer: "Dans Tâches planifiées, créez une nouvelle tâche et définissez la fréquence (quotidienne, hebdomadaire, mensuelle ou via cron).", category: "Tâches planifiées", visible: true, order: 1, views: 980, helpful: 65 },
  { id: "FAQ-009", question: "Comment modifier mon abonnement ?", answer: "Allez dans Paramètres > Facturation > Changer de plan. Le prorata sera calculé automatiquement.", category: "Facturation", visible: true, order: 1, views: 1120, helpful: 88 },
  { id: "FAQ-010", question: "L'AI conserve-t-elle l'historique ?", answer: "Oui, toutes vos conversations sont sauvegardées. Vous pouvez les organiser, renommer ou supprimer depuis la barre latérale.", category: "AI Chat", visible: false, order: 3, views: 670, helpful: 58 }
];

const allCategories = ["Général", "AI Chat", "Automatisation", "Tâches planifiées", "Facturation"];

// ─── Component ───────────────────────────────────────────────────────────────

export function FaqManager() {
  const [faqs, setFaqs] = useState(initialFaqs);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Form
  const [formQuestion, setFormQuestion] = useState("");
  const [formAnswer, setFormAnswer] = useState("");
  const [formCategory, setFormCategory] = useState("Général");

  const filtered = faqs.filter(f => {
    if (search && !f.question.toLowerCase().includes(search.toLowerCase())) return false;
    if (categoryFilter !== "all" && f.category !== categoryFilter) return false;
    return true;
  });

  const groupedByCategory = allCategories.reduce<Record<string, FaqItem[]>>((acc, cat) => {
    const items = filtered.filter(f => f.category === cat);
    if (items.length > 0) acc[cat] = items;
    return acc;
  }, {});

  const totalFaqs = faqs.length;
  const visibleFaqs = faqs.filter(f => f.visible).length;
  const totalViews = faqs.reduce((s, f) => s + f.views, 0);

  const resetForm = () => {
    setFormQuestion("");
    setFormAnswer("");
    setFormCategory("Général");
  };

  const handleCreate = () => {
    setIsCreating(true);
    setEditingId(null);
    resetForm();
  };

  const handleEdit = (faq: FaqItem) => {
    setEditingId(faq.id);
    setIsCreating(false);
    setFormQuestion(faq.question);
    setFormAnswer(faq.answer);
    setFormCategory(faq.category);
  };

  const handleSave = () => {
    if (!formQuestion.trim() || !formAnswer.trim()) { toast.error("Question et réponse requises"); return; }
    if (isCreating) {
      const newFaq: FaqItem = {
        id: `FAQ-${String(faqs.length + 1).padStart(3, "0")}`,
        question: formQuestion,
        answer: formAnswer,
        category: formCategory,
        visible: true,
        order: faqs.filter(f => f.category === formCategory).length + 1,
        views: 0,
        helpful: 0
      };
      setFaqs(prev => [...prev, newFaq]);
      toast.success("Question ajoutée");
    } else if (editingId) {
      setFaqs(prev => prev.map(f => f.id === editingId ? { ...f, question: formQuestion, answer: formAnswer, category: formCategory } : f));
      toast.success("Question mise à jour");
    }
    setIsCreating(false);
    setEditingId(null);
    resetForm();
  };

  const handleDelete = (id: string) => {
    setFaqs(prev => prev.filter(f => f.id !== id));
    toast.success("Question supprimée");
  };

  const handleToggleVisibility = (id: string) => {
    setFaqs(prev => prev.map(f => f.id === id ? { ...f, visible: !f.visible } : f));
    toast.success("Visibilité mise à jour");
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
          { label: "Total questions", value: totalFaqs, icon: HelpCircle, color: "text-primary", bg: "bg-primary/10" },
          { label: "Visibles", value: visibleFaqs, icon: Eye, color: "text-emerald-500", bg: "bg-emerald-500/10" },
          { label: "Vues totales", value: totalViews.toLocaleString("fr-FR"), icon: MessageSquare, color: "text-blue-500", bg: "bg-blue-500/10" }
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
                    {isCreating ? "Nouvelle question" : "Modifier la question"}
                  </CardTitle>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={handleCancel}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                  <div className="sm:col-span-3">
                    <label className="text-xs text-muted-foreground mb-1 block">Question</label>
                    <Input value={formQuestion} onChange={(e) => setFormQuestion(e.target.value)} placeholder="La question fréquente..." />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Catégorie</label>
                    <Select value={formCategory} onValueChange={setFormCategory}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {allCategories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Réponse</label>
                  <Textarea value={formAnswer} onChange={(e) => setFormAnswer(e.target.value)} placeholder="La réponse détaillée..." className="min-h-[100px]" />
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={handleCancel}>Annuler</Button>
                  <Button onClick={handleSave} className="gap-1.5">
                    <Save className="h-3.5 w-3.5" />
                    {isCreating ? "Ajouter" : "Enregistrer"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toolbar */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Rechercher une question..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Catégorie" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes catégories</SelectItem>
            {allCategories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
        {!isEditing && (
          <Button onClick={handleCreate} className="gap-1.5">
            <Plus className="h-4 w-4" />
            Nouvelle question
          </Button>
        )}
      </motion.div>

      {/* FAQ List grouped by category */}
      <div className="space-y-4">
        {Object.entries(groupedByCategory).map(([category, items]) => {
          const Icon = categoryIcons[category] || HelpCircle;
          const colors = categoryColors[category] || { color: "text-gray-500", bg: "bg-gray-500/10" };
          return (
            <motion.div key={category} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2">
                    <div className={`flex h-7 w-7 items-center justify-center rounded-lg ${colors.bg}`}>
                      <Icon className={`h-3.5 w-3.5 ${colors.color}`} />
                    </div>
                    <CardTitle className="text-sm font-medium">{category}</CardTitle>
                    <Badge variant="outline" className="text-[10px]">{items.length} questions</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-1">
                  {items.map((faq, index) => (
                    <motion.div
                      key={faq.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.02 * index }}
                      className={`rounded-lg border transition-colors ${!faq.visible ? "opacity-50" : ""}`}
                    >
                      <div
                        className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-muted/30"
                        onClick={() => setExpandedId(expandedId === faq.id ? null : faq.id)}
                      >
                        {expandedId === faq.id ? (
                          <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium">{faq.question}</p>
                          <div className="flex items-center gap-3 mt-0.5 text-[10px] text-muted-foreground">
                            <span>{faq.views} vues</span>
                            <span>{faq.helpful}% utile</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleToggleVisibility(faq.id)} title={faq.visible ? "Masquer" : "Afficher"}>
                            {faq.visible ? <Eye className="h-3.5 w-3.5 text-emerald-500" /> : <EyeOff className="h-3.5 w-3.5 text-muted-foreground" />}
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleEdit(faq)}>
                            <Edit3 className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDelete(faq.id)}>
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </Button>
                        </div>
                      </div>
                      <AnimatePresence>
                        {expandedId === faq.id && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="px-4 pb-3 pl-11">
                              <p className="text-sm text-muted-foreground leading-relaxed">{faq.answer}</p>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  ))}
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <HelpCircle className="h-8 w-8 text-muted-foreground/50 mb-2" />
          <p className="text-sm text-muted-foreground">Aucune question trouvée</p>
        </div>
      )}
    </div>
  );
}
