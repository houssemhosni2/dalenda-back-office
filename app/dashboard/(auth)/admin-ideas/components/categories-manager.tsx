"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Plus,
  Edit3,
  Trash2,
  Save,
  X,
  Tag,
  Palette,
  Hash,
  Lightbulb,
  GripVertical,
  Eye
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { allIdeas } from "./ideas-shared-data";

// ─── Data ────────────────────────────────────────────────────────────────────

interface Category {
  id: string;
  name: string;
  color: string;
  bgColor: string;
  ideasCount: number;
  description: string;
}

interface TagItem {
  id: string;
  name: string;
  usageCount: number;
  category: string | null;
}

const initialCategories: Category[] = [
  { id: "ia", name: "Intelligence Artificielle", color: "text-violet-600", bgColor: "bg-violet-500/10", ideasCount: allIdeas.filter(i => i.category === "ia").length, description: "Idées liées à l'IA et au machine learning" },
  { id: "automatisation", name: "Automatisation", color: "text-amber-600", bgColor: "bg-amber-500/10", ideasCount: allIdeas.filter(i => i.category === "automatisation").length, description: "Workflows et processus automatisés" },
  { id: "ux", name: "Expérience utilisateur", color: "text-rose-600", bgColor: "bg-rose-500/10", ideasCount: allIdeas.filter(i => i.category === "ux").length, description: "Interface, design et ergonomie" },
  { id: "integration", name: "Intégrations", color: "text-blue-600", bgColor: "bg-blue-500/10", ideasCount: allIdeas.filter(i => i.category === "integration").length, description: "Connexions avec des services tiers" },
  { id: "analytics", name: "Analytics", color: "text-emerald-600", bgColor: "bg-emerald-500/10", ideasCount: allIdeas.filter(i => i.category === "analytics").length, description: "Tableaux de bord et rapports" },
  { id: "securite", name: "Sécurité", color: "text-teal-600", bgColor: "bg-teal-500/10", ideasCount: allIdeas.filter(i => i.category === "securite").length, description: "Protection des données et conformité" }
];

const allTags = allIdeas.flatMap(i => i.tags);
const tagCounts = allTags.reduce<Record<string, number>>((acc, t) => { acc[t] = (acc[t] || 0) + 1; return acc; }, {});
const initialTags: TagItem[] = Object.entries(tagCounts)
  .map(([name, count], i) => ({ id: `tag-${i}`, name, usageCount: count, category: null }))
  .sort((a, b) => b.usageCount - a.usageCount);

const colorOptions = [
  { value: "text-violet-600", bg: "bg-violet-500/10", label: "Violet" },
  { value: "text-blue-600", bg: "bg-blue-500/10", label: "Bleu" },
  { value: "text-emerald-600", bg: "bg-emerald-500/10", label: "Vert" },
  { value: "text-amber-600", bg: "bg-amber-500/10", label: "Ambre" },
  { value: "text-rose-600", bg: "bg-rose-500/10", label: "Rose" },
  { value: "text-teal-600", bg: "bg-teal-500/10", label: "Teal" },
  { value: "text-orange-600", bg: "bg-orange-500/10", label: "Orange" },
  { value: "text-cyan-600", bg: "bg-cyan-500/10", label: "Cyan" }
];

// ─── Component ───────────────────────────────────────────────────────────────

export function CategoriesManager() {
  const [categories, setCategories] = useState(initialCategories);
  const [tags, setTags] = useState(initialTags);
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [isCreatingCat, setIsCreatingCat] = useState(false);
  const [newTagName, setNewTagName] = useState("");

  // Category form
  const [formName, setFormName] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formColor, setFormColor] = useState(colorOptions[0].value);

  const resetForm = () => { setFormName(""); setFormDesc(""); setFormColor(colorOptions[0].value); };

  const handleEditCat = (cat: Category) => {
    setEditingCatId(cat.id);
    setIsCreatingCat(false);
    setFormName(cat.name);
    setFormDesc(cat.description);
    setFormColor(cat.color);
  };

  const handleCreateCat = () => {
    setIsCreatingCat(true);
    setEditingCatId(null);
    resetForm();
  };

  const handleSaveCat = () => {
    if (!formName.trim()) { toast.error("Le nom est requis"); return; }
    const selectedColor = colorOptions.find(c => c.value === formColor);
    if (isCreatingCat) {
      setCategories(prev => [...prev, {
        id: formName.toLowerCase().replace(/\s+/g, "-"),
        name: formName,
        color: formColor,
        bgColor: selectedColor?.bg || "bg-gray-500/10",
        ideasCount: 0,
        description: formDesc
      }]);
      toast.success("Catégorie créée");
    } else if (editingCatId) {
      setCategories(prev => prev.map(c => c.id === editingCatId ? {
        ...c, name: formName, description: formDesc, color: formColor,
        bgColor: selectedColor?.bg || c.bgColor
      } : c));
      toast.success("Catégorie mise à jour");
    }
    setIsCreatingCat(false);
    setEditingCatId(null);
    resetForm();
  };

  const handleDeleteCat = (id: string) => {
    setCategories(prev => prev.filter(c => c.id !== id));
    toast.success("Catégorie supprimée");
  };

  const handleAddTag = () => {
    if (!newTagName.trim()) return;
    if (tags.find(t => t.name.toLowerCase() === newTagName.toLowerCase())) {
      toast.error("Ce tag existe déjà");
      return;
    }
    setTags(prev => [{ id: `tag-${prev.length}`, name: newTagName, usageCount: 0, category: null }, ...prev]);
    setNewTagName("");
    toast.success("Tag ajouté");
  };

  const handleDeleteTag = (id: string) => {
    setTags(prev => prev.filter(t => t.id !== id));
    toast.success("Tag supprimé");
  };

  const isEditing = isCreatingCat || editingCatId !== null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Categories */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold flex items-center gap-2">
              <Palette className="h-4 w-4 text-muted-foreground" />
              Catégories ({categories.length})
            </h3>
            {!isEditing && (
              <Button size="sm" onClick={handleCreateCat} className="gap-1.5">
                <Plus className="h-3.5 w-3.5" /> Nouvelle catégorie
              </Button>
            )}
          </div>

          {/* Editor */}
          <AnimatePresence>
            {isEditing && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                <Card className="border-primary/20">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">{isCreatingCat ? "Nouvelle catégorie" : "Modifier"}</span>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setIsCreatingCat(false); setEditingCatId(null); resetForm(); }}>
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                    <Input value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="Nom de la catégorie" />
                    <Input value={formDesc} onChange={(e) => setFormDesc(e.target.value)} placeholder="Description courte" />
                    <div>
                      <label className="text-xs text-muted-foreground mb-1.5 block">Couleur</label>
                      <div className="flex flex-wrap gap-2">
                        {colorOptions.map((opt) => (
                          <button
                            key={opt.value}
                            onClick={() => setFormColor(opt.value)}
                            className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-all ${
                              formColor === opt.value ? "border-primary bg-primary/5" : "hover:bg-muted/50"
                            }`}
                          >
                            <div className={`h-3 w-3 rounded-full ${opt.bg} border`} />
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" size="sm" onClick={() => { setIsCreatingCat(false); setEditingCatId(null); resetForm(); }}>Annuler</Button>
                      <Button size="sm" onClick={handleSaveCat} className="gap-1.5"><Save className="h-3.5 w-3.5" />{isCreatingCat ? "Créer" : "Enregistrer"}</Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Categories list */}
          <div className="space-y-2">
            {categories.map((cat, index) => (
              <motion.div
                key={cat.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.03 * index }}
              >
                <Card className="hover:shadow-sm transition-all">
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${cat.bgColor}`}>
                      <Lightbulb className={`h-5 w-5 ${cat.color}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-semibold">{cat.name}</h4>
                        <Badge variant="outline" className="text-[10px]">{cat.ideasCount} idées</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{cat.description}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleEditCat(cat)}>
                        <Edit3 className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDeleteCat(cat.id)}>
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Tags */}
        <div className="lg:col-span-5 space-y-4">
          <h3 className="text-base font-semibold flex items-center gap-2">
            <Hash className="h-4 w-4 text-muted-foreground" />
            Tags ({tags.length})
          </h3>

          {/* Add tag */}
          <div className="flex gap-2">
            <Input
              value={newTagName}
              onChange={(e) => setNewTagName(e.target.value)}
              placeholder="Nouveau tag..."
              onKeyDown={(e) => e.key === "Enter" && handleAddTag()}
            />
            <Button size="sm" onClick={handleAddTag} disabled={!newTagName.trim()} className="shrink-0 gap-1.5">
              <Plus className="h-3.5 w-3.5" /> Ajouter
            </Button>
          </div>

          {/* Tags cloud */}
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-wrap gap-2">
                {tags.map((tag, index) => (
                  <motion.div
                    key={tag.id}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.02 * index }}
                    className="group"
                  >
                    <Badge
                      variant="outline"
                      className="gap-1.5 py-1.5 px-3 text-xs hover:bg-muted/50 transition-all cursor-default"
                    >
                      <Tag className="h-3 w-3 text-muted-foreground" />
                      {tag.name}
                      <span className="text-[10px] text-muted-foreground font-normal">({tag.usageCount})</span>
                      <button
                        onClick={() => handleDeleteTag(tag.id)}
                        className="ml-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="h-3 w-3 text-destructive" />
                      </button>
                    </Badge>
                  </motion.div>
                ))}
              </div>
              {tags.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">Aucun tag</p>
              )}
            </CardContent>
          </Card>

          {/* Tag stats */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Tags populaires</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {tags.slice(0, 8).map((tag, index) => {
                const maxUsage = tags[0]?.usageCount || 1;
                return (
                  <motion.div
                    key={tag.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.03 * index }}
                    className="flex items-center gap-3"
                  >
                    <span className="text-xs font-medium w-20 truncate">{tag.name}</span>
                    <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                      <motion.div
                        className="h-full rounded-full bg-primary"
                        initial={{ width: 0 }}
                        animate={{ width: `${(tag.usageCount / maxUsage) * 100}%` }}
                        transition={{ duration: 0.6, delay: 0.2 + index * 0.03 }}
                      />
                    </div>
                    <span className="text-xs text-muted-foreground w-6 text-right">{tag.usageCount}</span>
                  </motion.div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
