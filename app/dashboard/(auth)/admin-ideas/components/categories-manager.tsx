"use client";

import { useCallback, useEffect, useState } from "react";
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
  Loader2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { categoryConfig, type IdeaCategory } from "./ideas-shared-data";
import { useAdminCategories, useAdminTags } from "@/hooks/use-admin-ideas";
import { adminIdeasService, type CategoryDTO, type TagDTO, type TagCountDTO } from "@/lib/services/admin-ideas-service";

// ─── Color palette (derived from slug — API doesn't store color) ─────────────
// Six bundled categories keep their hand-picked colors via `categoryConfig`.
// Anything else hashes its slug to one of the palette entries below so new
// categories created by an admin still get a stable, distinct color.

const colorPalette: { color: string; bg: string }[] = [
  { color: "text-violet-600", bg: "bg-violet-500/10" },
  { color: "text-blue-600", bg: "bg-blue-500/10" },
  { color: "text-emerald-600", bg: "bg-emerald-500/10" },
  { color: "text-amber-600", bg: "bg-amber-500/10" },
  { color: "text-rose-600", bg: "bg-rose-500/10" },
  { color: "text-teal-600", bg: "bg-teal-500/10" },
  { color: "text-orange-600", bg: "bg-orange-500/10" },
  { color: "text-cyan-600", bg: "bg-cyan-500/10" },
];

function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function colorFor(slug: string): { color: string; bg: string } {
  const known = categoryConfig[slug as IdeaCategory];
  if (known) return { color: known.color, bg: known.bg };
  return colorPalette[hashString(slug) % colorPalette.length];
}

// Slugify: lowercase, strip diacritics, replace runs of non-alphanum with "-".
// Keeps the form auto-filled while still letting the admin override it.
function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

// ─── Component ───────────────────────────────────────────────────────────────

export function CategoriesManager() {
  const categoriesState = useAdminCategories();
  const liveCategories: CategoryDTO[] = categoriesState.data ?? [];

  // Live tags from /admin/tags. We sort by `idea_count` desc so the most-used
  // tags are first (the API may already do this, but sorting client-side
  // guarantees the order is stable across endpoints).
  const tagsState = useAdminTags();
  const tags: TagDTO[] = (tagsState.data ?? [])
    .slice()
    .sort((a, b) => (b.idea_count ?? 0) - (a.idea_count ?? 0));
  const [newTagName, setNewTagName] = useState("");
  const [creatingTag, setCreatingTag] = useState(false);
  const [deletingTagId, setDeletingTagId] = useState<string | null>(null);

  // Popular tags + tag cloud — separate endpoints that return the lighter
  // `{name, count}` shape (no IDs). We fetch them once on mount; refetched
  // alongside `tagsState` after each create/delete so the widgets stay in sync.
  const [popularTags, setPopularTags] = useState<TagCountDTO[]>([]);
  const [tagCloud, setTagCloud] = useState<TagCountDTO[]>([]);
  const fetchTagStats = useCallback(async () => {
    try {
      const [pop, cloud] = await Promise.all([
        adminIdeasService.getPopularTags(10),
        adminIdeasService.getTagCloud(),
      ]);
      setPopularTags(pop ?? []);
      setTagCloud(cloud ?? []);
    } catch { /* non-blocking — the widget just shows empty state */ }
  }, []);
  useEffect(() => { fetchTagStats(); }, [fetchTagStats]);

  // Category form state
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [isCreatingCat, setIsCreatingCat] = useState(false);
  const [formName, setFormName] = useState("");
  const [formSlug, setFormSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [formDesc, setFormDesc] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const resetForm = () => {
    setFormName("");
    setFormSlug("");
    setSlugTouched(false);
    setFormDesc("");
  };

  const handleNameChange = (v: string) => {
    setFormName(v);
    if (!slugTouched) setFormSlug(slugify(v));
  };

  const handleSlugChange = (v: string) => {
    setSlugTouched(true);
    setFormSlug(v);
  };

  const handleEditCat = (cat: CategoryDTO) => {
    setEditingCatId(cat.id);
    setIsCreatingCat(false);
    setFormName(cat.name);
    setFormSlug(cat.slug);
    setSlugTouched(true);
    setFormDesc(cat.description ?? "");
  };

  const handleCreateCat = () => {
    setIsCreatingCat(true);
    setEditingCatId(null);
    resetForm();
  };

  const cancelEdit = () => {
    setIsCreatingCat(false);
    setEditingCatId(null);
    resetForm();
  };

  const handleSaveCat = async () => {
    const name = formName.trim();
    const slug = formSlug.trim() || slugify(name);
    if (!name) { toast.error("Le nom est requis"); return; }
    if (!slug) { toast.error("Le slug est requis"); return; }

    setSaving(true);
    try {
      if (isCreatingCat) {
        await adminIdeasService.createCategory({
          name,
          slug,
          description: formDesc.trim() || undefined,
        });
        toast.success("Catégorie créée");
      } else if (editingCatId) {
        await adminIdeasService.updateCategory(editingCatId, {
          name,
          slug,
          description: formDesc.trim() || undefined,
        });
        toast.success("Catégorie mise à jour");
      }
      cancelEdit();
      await categoriesState.refetch();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec de l'enregistrement");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCat = async (cat: CategoryDTO) => {
    if (!window.confirm(`Supprimer la catégorie "${cat.name}" ?`)) return;
    setDeletingId(cat.id);
    try {
      await adminIdeasService.deleteCategory(cat.id);
      toast.success("Catégorie supprimée");
      await categoriesState.refetch();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec de la suppression");
    } finally {
      setDeletingId(null);
    }
  };

  // ── Tags (live API) ───────────────────────────────────────────────────────
  const handleAddTag = async () => {
    const name = newTagName.trim();
    if (!name) return;
    if (tags.find(t => t.name.toLowerCase() === name.toLowerCase())) {
      toast.error("Ce tag existe déjà");
      return;
    }
    setCreatingTag(true);
    try {
      await adminIdeasService.createTag({ name });
      setNewTagName("");
      toast.success("Tag ajouté");
      await tagsState.refetch();
      await fetchTagStats();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec de la création");
    } finally {
      setCreatingTag(false);
    }
  };

  const handleDeleteTag = async (tag: TagDTO) => {
    setDeletingTagId(tag.id);
    try {
      await adminIdeasService.deleteTag(tag.id);
      toast.success("Tag supprimé");
      await tagsState.refetch();
      await fetchTagStats();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec de la suppression");
    } finally {
      setDeletingTagId(null);
    }
  };

  const isEditing = isCreatingCat || editingCatId !== null;

  return (
    <div className="space-y-6">
      {/* API status pill */}
      <div className="flex items-center gap-2 text-[11px]">
        {categoriesState.status === "loading" && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-muted bg-muted/30 px-2.5 py-1 text-muted-foreground">
            <Loader2 className="h-3 w-3 animate-spin" />
            Chargement des catégories…
          </span>
        )}
        {categoriesState.status === "success" && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-medium text-emerald-600 dark:text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            API connectée · /admin/categories
          </span>
        )}
        {categoriesState.status === "error" && (
          <span
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 font-medium text-amber-700 dark:text-amber-300"
            title={categoriesState.error ?? undefined}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            Erreur API · {categoriesState.error}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Categories */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold flex items-center gap-2">
              <Palette className="h-4 w-4 text-muted-foreground" />
              Catégories ({liveCategories.length})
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
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={cancelEdit} disabled={saving}>
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1.5 block">Nom</label>
                      <Input value={formName} onChange={(e) => handleNameChange(e.target.value)} placeholder="Ex. Intelligence Artificielle" disabled={saving} />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1.5 block">Slug</label>
                      <Input value={formSlug} onChange={(e) => handleSlugChange(e.target.value)} placeholder="ex. intelligence-artificielle" disabled={saving} />
                      <p className="text-[10px] text-muted-foreground mt-1">Identifiant url-friendly, généré automatiquement depuis le nom.</p>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1.5 block">Description</label>
                      <Input value={formDesc} onChange={(e) => setFormDesc(e.target.value)} placeholder="Description courte (optionnelle)" disabled={saving} />
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" size="sm" onClick={cancelEdit} disabled={saving}>Annuler</Button>
                      <Button size="sm" onClick={handleSaveCat} className="gap-1.5" disabled={saving}>
                        {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                        {isCreatingCat ? "Créer" : "Enregistrer"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Categories list */}
          <div className="space-y-2">
            {categoriesState.status === "loading" && liveCategories.length === 0 && (
              <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Chargement…
              </div>
            )}
            {categoriesState.status === "success" && liveCategories.length === 0 && (
              <Card>
                <CardContent className="p-8 text-center text-sm text-muted-foreground">
                  Aucune catégorie pour le moment. Crée la première via le bouton ci-dessus.
                </CardContent>
              </Card>
            )}
            {liveCategories.map((cat, index) => {
              const palette = colorFor(cat.slug);
              return (
                <motion.div
                  key={cat.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.03 * index }}
                >
                  <Card className="hover:shadow-sm transition-all">
                    <CardContent className="p-4 flex items-center gap-4">
                      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${palette.bg}`}>
                        <Lightbulb className={`h-5 w-5 ${palette.color}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-semibold">{cat.name}</h4>
                          <Badge variant="outline" className="text-[10px]">{cat.idea_count ?? 0} idées</Badge>
                          <code className="text-[10px] text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded">{cat.slug}</code>
                        </div>
                        {cat.description && (
                          <p className="text-xs text-muted-foreground mt-0.5">{cat.description}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleEditCat(cat)} disabled={saving || deletingId === cat.id}>
                          <Edit3 className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDeleteCat(cat)} disabled={saving || deletingId === cat.id}>
                          {deletingId === cat.id
                            ? <Loader2 className="h-3.5 w-3.5 animate-spin text-destructive" />
                            : <Trash2 className="h-3.5 w-3.5 text-destructive" />}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Tags (live API) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold flex items-center gap-2">
              <Hash className="h-4 w-4 text-muted-foreground" />
              Tags ({tags.length})
            </h3>
            {tagsState.status === "success" && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-300">
                <span className="h-1 w-1 rounded-full bg-emerald-500" />
                /admin/tags
              </span>
            )}
            {tagsState.status === "error" && (
              <span
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300"
                title={tagsState.error ?? undefined}
              >
                <span className="h-1 w-1 rounded-full bg-amber-500" />
                Erreur API
              </span>
            )}
          </div>

          {/* Add tag */}
          <div className="flex gap-2">
            <Input
              value={newTagName}
              onChange={(e) => setNewTagName(e.target.value)}
              placeholder="Nouveau tag..."
              onKeyDown={(e) => { if (e.key === "Enter" && !creatingTag) handleAddTag(); }}
              disabled={creatingTag}
            />
            <Button size="sm" onClick={handleAddTag} disabled={!newTagName.trim() || creatingTag} className="shrink-0 gap-1.5">
              {creatingTag ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              Ajouter
            </Button>
          </div>

          {/* Tags cloud */}
          <Card>
            <CardContent className="p-4">
              {tagsState.status === "loading" && tags.length === 0 && (
                <div className="flex items-center justify-center py-6 text-xs text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-2" />
                  Chargement…
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {tags.map((tag, index) => {
                  const count = tag.idea_count ?? 0;
                  const isDeleting = deletingTagId === tag.id;
                  return (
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
                        <span className="text-[10px] text-muted-foreground font-normal">({count})</span>
                        <button
                          onClick={() => handleDeleteTag(tag)}
                          disabled={isDeleting}
                          className="ml-0.5 opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-50"
                        >
                          {isDeleting
                            ? <Loader2 className="h-3 w-3 animate-spin text-destructive" />
                            : <X className="h-3 w-3 text-destructive" />}
                        </button>
                      </Badge>
                    </motion.div>
                  );
                })}
              </div>
              {tagsState.status === "success" && tags.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">Aucun tag pour le moment</p>
              )}
            </CardContent>
          </Card>

          {/* Tags populaires — bar chart from GET /admin/tags/popular */}
          {popularTags.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Tags populaires</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {popularTags.slice(0, 10).map((tag, index) => {
                  const maxCount = popularTags[0]?.count || 1;
                  return (
                    <motion.div
                      key={tag.name}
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
                          animate={{ width: `${(tag.count / maxCount) * 100}%` }}
                          transition={{ duration: 0.6, delay: 0.2 + index * 0.03 }}
                        />
                      </div>
                      <span className="text-xs text-muted-foreground w-6 text-right">{tag.count}</span>
                    </motion.div>
                  );
                })}
              </CardContent>
            </Card>
          )}

          {/* Nuage de tags — weighted by usage count, from GET /admin/tags/cloud.
              Tag size scales linearly between 10px (count=1) and 22px (max). */}
          {tagCloud.length > 0 && (() => {
            const maxCount = Math.max(...tagCloud.map((t) => t.count), 1);
            const minSize = 10;
            const maxSize = 22;
            return (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Nuage de tags</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-2">
                    {tagCloud.map((tag, index) => {
                      const ratio = (tag.count - 1) / Math.max(maxCount - 1, 1);
                      const fontSize = minSize + ratio * (maxSize - minSize);
                      const opacity = 0.5 + ratio * 0.5;
                      return (
                        <motion.span
                          key={tag.name}
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity, scale: 1 }}
                          transition={{ delay: 0.02 * index }}
                          className="font-medium text-primary hover:text-primary/80 cursor-default"
                          style={{ fontSize: `${fontSize}px` }}
                          title={`${tag.count} idée${tag.count > 1 ? "s" : ""}`}
                        >
                          {tag.name}
                        </motion.span>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
