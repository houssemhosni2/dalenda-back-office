"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  PlusIcon,
  SearchIcon,
  TrashIcon,
  PencilIcon,
  GlobeIcon,
  LockIcon,
  UsersIcon,
  MessageSquareIcon,
  XIcon,
  AlertCircleIcon,
  RefreshCwIcon,
  Loader2Icon,
  ChevronDownIcon,
  CalendarIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { ConfirmModal } from "@/components/confirm-modal";
import {
  listCommunities,
  createCommunity,
  updateCommunity,
  deleteCommunity,
  type Community,
  type CommunityVisibility,
} from "@/lib/api/community/communities";

// ─── Visual helpers ──────────────────────────────────────────────────────────

const AVATAR_COLORS = [
  "bg-blue-500",
  "bg-pink-500",
  "bg-emerald-500",
  "bg-violet-500",
  "bg-amber-500",
  "bg-cyan-500",
  "bg-rose-500",
  "bg-purple-500",
];

/** Deterministic color from uuid so the same community always gets the same
 *  visual identity across reloads — DJB2 hash is stable + tiny. */
function colorForCommunity(uuid: string): string {
  let hash = 5381;
  for (let i = 0; i < uuid.length; i++) hash = ((hash << 5) + hash) ^ uuid.charCodeAt(i);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

const PAGE_SIZE = 30;

// ─── Component ──────────────────────────────────────────────────────────────

export function CommunityManagement() {
  const [communities, setCommunities] = useState<Community[]>([]);
  const [nextCursor, setNextCursor] = useState<string | number | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Form modal — covers both Create and Edit flows.
  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState<Community | null>(null);
  const [formName, setFormName] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formVisibility, setFormVisibility] = useState<CommunityVisibility>("public");
  const [savingForm, setSavingForm] = useState(false);

  // Detail drawer + delete confirmation
  const [selected, setSelected] = useState<Community | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<Community | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    listCommunities({ limit: PAGE_SIZE, search: search.trim() || undefined })
      .then(page => {
        if (cancelled) return;
        setCommunities(Array.isArray(page?.items) ? page.items : []);
        setNextCursor(page?.next_cursor ?? null);
        setHasMore(Boolean(page?.has_more));
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Erreur de chargement des communautés");
      })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
    // Search runs server-side via the `search` query param — refetch when it
    // changes (debouncing isn't critical at this admin scale).
  }, [reloadKey, search]);

  const loadMore = async () => {
    if (loadingMore || !hasMore || nextCursor === null) return;
    setLoadingMore(true);
    try {
      const page = await listCommunities({
        limit: PAGE_SIZE,
        cursor: nextCursor,
        search: search.trim() || undefined,
      });
      setCommunities(prev => {
        const seen = new Set(prev.map(c => c.uuid));
        return [...prev, ...(page.items ?? []).filter(c => !seen.has(c.uuid))];
      });
      setNextCursor(page.next_cursor ?? null);
      setHasMore(Boolean(page.has_more));
    } catch (err) {
      toast.error("Impossible de charger plus", {
        description: err instanceof Error ? err.message : "Erreur inconnue",
      });
    } finally {
      setLoadingMore(false);
    }
  };

  const stats = useMemo(() => {
    const totalMembers = communities.reduce((sum, c) => sum + (c.member_count ?? 0), 0);
    const publicCount = communities.filter(c => c.visibility === "public").length;
    const privateCount = communities.filter(c => c.visibility === "private").length;
    return { total: communities.length, totalMembers, publicCount, privateCount };
  }, [communities]);

  // ─── Handlers ──────────────────────────────────────────────────────────────

  const openCreate = () => {
    setFormName("");
    setFormDesc("");
    setFormVisibility("public");
    setEditTarget(null);
    setShowForm(true);
  };

  const openEdit = (c: Community) => {
    setFormName(c.name);
    setFormDesc(c.description ?? "");
    setFormVisibility(c.visibility);
    setEditTarget(c);
    setShowForm(true);
  };

  const handleSave = async () => {
    const name = formName.trim();
    if (!name) { toast.error("Le nom est requis"); return; }

    setSavingForm(true);
    try {
      if (editTarget) {
        const updated = await updateCommunity(editTarget.uuid, {
          description: formDesc.trim() || null,
          visibility: formVisibility,
        });
        setCommunities(prev => prev.map(c => c.uuid === editTarget.uuid ? { ...c, ...updated } : c));
        toast.success("Communauté mise à jour", { description: updated.name });
      } else {
        const created = await createCommunity({
          name,
          description: formDesc.trim() || undefined,
          visibility: formVisibility,
        });
        setCommunities(prev => [created, ...prev]);
        toast.success("Communauté créée", { description: created.name });
      }
      setShowForm(false);
    } catch (err) {
      toast.error(editTarget ? "Échec de la mise à jour" : "Échec de la création", {
        description: err instanceof Error ? err.message : "Erreur inconnue",
      });
    } finally {
      setSavingForm(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteConfirm) return;
    const c = deleteConfirm;
    setDeleting(true);
    try {
      await deleteCommunity(c.uuid);
      setCommunities(prev => prev.filter(x => x.uuid !== c.uuid));
      if (selected?.uuid === c.uuid) setSelected(null);
      toast.success("Communauté supprimée", { description: c.name });
      setDeleteConfirm(null);
    } catch (err) {
      toast.error("Échec de la suppression", {
        description: err instanceof Error ? err.message : "Erreur inconnue",
      });
    } finally {
      setDeleting(false);
    }
  };

  // ─── Render states ─────────────────────────────────────────────────────────
  if (loading && communities.length === 0) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 rounded-xl" />
        <div className="grid grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-44 rounded-xl" />)}
        </div>
      </div>
    );
  }

  if (error && communities.length === 0) {
    return (
      <Card className="border-rose-500/30">
        <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
          <AlertCircleIcon className="h-10 w-10 text-rose-500" />
          <p className="text-sm font-medium">Impossible de charger les communautés</p>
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
    <div className="space-y-4">
      {/* Header bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher une communauté..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => setReloadKey(k => k + 1)} className="gap-1.5">
            <RefreshCwIcon className="h-3.5 w-3.5" />
            Actualiser
          </Button>
          <Button onClick={openCreate} className="gap-2">
            <PlusIcon className="h-4 w-4" />
            Nouvelle communauté
          </Button>
        </div>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/40">
              <MessageSquareIcon className="h-5 w-5 text-blue-500" />
            </div>
            <div>
              <p className="text-2xl font-bold tabular-nums">{stats.total}</p>
              <p className="text-xs text-muted-foreground">Communautés</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/40">
              <UsersIcon className="h-5 w-5 text-emerald-500" />
            </div>
            <div>
              <p className="text-2xl font-bold tabular-nums">{stats.totalMembers.toLocaleString("fr-FR")}</p>
              <p className="text-xs text-muted-foreground">Membres total</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 dark:bg-violet-950/40">
              <GlobeIcon className="h-5 w-5 text-violet-500" />
            </div>
            <div>
              <p className="text-2xl font-bold tabular-nums">{stats.publicCount}</p>
              <p className="text-xs text-muted-foreground">Publiques</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/40">
              <LockIcon className="h-5 w-5 text-amber-500" />
            </div>
            <div>
              <p className="text-2xl font-bold tabular-nums">{stats.privateCount}</p>
              <p className="text-xs text-muted-foreground">Privées</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Communities grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {communities.map((community, i) => {
          const color = colorForCommunity(community.uuid);
          return (
            <motion.div
              key={community.uuid}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.04, 0.4) }}
            >
              <Card
                className="border-0 shadow-sm hover:shadow-md transition-all cursor-pointer group overflow-hidden"
                onClick={() => setSelected(community)}
              >
                <div className={`h-1.5 ${color}`} />
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${color} text-white text-sm font-bold`}>
                        {community.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold truncate">{community.name}</h3>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          {community.visibility === "private" ? (
                            <LockIcon className="h-3 w-3 text-muted-foreground" />
                          ) : (
                            <GlobeIcon className="h-3 w-3 text-muted-foreground" />
                          )}
                          <span className="text-[11px] text-muted-foreground capitalize">
                            {community.visibility === "public" ? "Publique" : "Privée"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-muted-foreground line-clamp-2 min-h-[2.5em]">
                    {community.description || <span className="italic">Aucune description</span>}
                  </p>

                  {(community.member_count !== undefined || community.post_count !== undefined) && (
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      {community.member_count !== undefined && (
                        <span className="flex items-center gap-1 tabular-nums">
                          <UsersIcon className="h-3 w-3" />
                          {community.member_count.toLocaleString("fr-FR")}
                        </span>
                      )}
                      {community.post_count !== undefined && (
                        <span className="flex items-center gap-1 tabular-nums">
                          <MessageSquareIcon className="h-3 w-3" />
                          {community.post_count.toLocaleString("fr-FR")}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="flex items-center gap-1.5 pt-1 border-t" onClick={(e) => e.stopPropagation()}>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs flex-1"
                      onClick={() => openEdit(community)}
                      disabled={!community.can_update}
                      title={!community.can_update ? "Pas de permission de modifier" : undefined}
                    >
                      <PencilIcon className="h-3 w-3 mr-1" />
                      Modifier
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-red-500 hover:text-red-600"
                      onClick={() => setDeleteConfirm(community)}
                      disabled={!community.can_delete}
                      title={!community.can_delete ? "Pas de permission de supprimer" : "Supprimer"}
                    >
                      <TrashIcon className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Pagination */}
      {hasMore && (
        <div className="flex justify-center pt-2">
          <Button variant="outline" size="sm" onClick={loadMore} disabled={loadingMore} className="gap-2">
            {loadingMore ? <Loader2Icon className="h-3.5 w-3.5 animate-spin" /> : <ChevronDownIcon className="h-3.5 w-3.5" />}
            Charger plus
          </Button>
        </div>
      )}

      {!loading && communities.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed py-16 text-center">
          <UsersIcon className="h-10 w-10 text-muted-foreground/30 mb-3" />
          <p className="text-sm font-medium">
            {search ? "Aucune communauté ne correspond" : "Aucune communauté pour le moment"}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {search ? "Essaie un autre terme" : "Commence par créer la première"}
          </p>
        </div>
      )}

      {/* Create / Edit modal */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
            onClick={() => !savingForm && setShowForm(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-md rounded-2xl bg-background border shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-5 py-4 border-b">
                <h3 className="font-semibold">{editTarget ? "Modifier la communauté" : "Nouvelle communauté"}</h3>
                <Button size="icon" variant="ghost" onClick={() => setShowForm(false)} disabled={savingForm}>
                  <XIcon className="h-4 w-4" />
                </Button>
              </div>
              <div className="p-5 space-y-4">
                <div>
                  <label className="text-sm font-medium mb-1.5 block">
                    Nom {!editTarget && <span className="text-rose-500">*</span>}
                  </label>
                  <Input
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="Ex: Machine Learning Club"
                    disabled={!!editTarget}
                    autoFocus={!editTarget}
                  />
                  {editTarget && (
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      Le nom n&apos;est pas modifiable côté backend.
                    </p>
                  )}
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Description</label>
                  <Textarea
                    value={formDesc}
                    onChange={(e) => setFormDesc(e.target.value)}
                    placeholder="Décrivez la communauté…"
                    rows={3}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Visibilité</label>
                  <div className="flex gap-2">
                    <Button
                      variant={formVisibility === "public" ? "default" : "outline"}
                      size="sm"
                      className="flex-1 gap-2"
                      onClick={() => setFormVisibility("public")}
                    >
                      <GlobeIcon className="h-4 w-4" /> Publique
                    </Button>
                    <Button
                      variant={formVisibility === "private" ? "default" : "outline"}
                      size="sm"
                      className="flex-1 gap-2"
                      onClick={() => setFormVisibility("private")}
                    >
                      <LockIcon className="h-4 w-4" /> Privée
                    </Button>
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2 px-5 py-4 border-t">
                <Button variant="outline" onClick={() => setShowForm(false)} disabled={savingForm}>
                  Annuler
                </Button>
                <Button onClick={handleSave} disabled={savingForm} className="gap-2">
                  {savingForm && <Loader2Icon className="h-4 w-4 animate-spin" />}
                  {editTarget ? "Enregistrer" : "Créer"}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Detail modal */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
            onClick={() => setSelected(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-lg rounded-2xl bg-background border shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className={`h-2 ${colorForCommunity(selected.uuid)}`} />
              <div className="p-5 space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${colorForCommunity(selected.uuid)} text-white text-lg font-bold`}>
                      {selected.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold">{selected.name}</h3>
                      <div className="flex items-center gap-2 mt-0.5">
                        <Badge variant="outline" className="text-[11px] gap-1">
                          {selected.visibility === "public" ? <><GlobeIcon className="h-3 w-3" />Publique</> : <><LockIcon className="h-3 w-3" />Privée</>}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  <Button size="icon" variant="ghost" onClick={() => setSelected(null)}>
                    <XIcon className="h-4 w-4" />
                  </Button>
                </div>

                <p className="text-sm text-muted-foreground">
                  {selected.description || <span className="italic">Aucune description</span>}
                </p>

                {(selected.member_count !== undefined || selected.post_count !== undefined) && (
                  <div className="grid grid-cols-2 gap-3">
                    {selected.member_count !== undefined && (
                      <div className="rounded-xl bg-muted/30 p-3 text-center">
                        <p className="text-xl font-bold tabular-nums">{selected.member_count.toLocaleString("fr-FR")}</p>
                        <p className="text-[11px] text-muted-foreground">Membres</p>
                      </div>
                    )}
                    {selected.post_count !== undefined && (
                      <div className="rounded-xl bg-muted/30 p-3 text-center">
                        <p className="text-xl font-bold tabular-nums">{selected.post_count.toLocaleString("fr-FR")}</p>
                        <p className="text-[11px] text-muted-foreground">Posts</p>
                      </div>
                    )}
                  </div>
                )}

                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <CalendarIcon className="h-3 w-3" />
                  Créée le {new Date(selected.created_at).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" })}
                </p>
              </div>
              <div className="flex items-center justify-end gap-2 border-t px-5 py-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => { setSelected(null); openEdit(selected); }}
                  disabled={!selected.can_update}
                >
                  <PencilIcon className="h-4 w-4 mr-1.5" /> Modifier
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-red-600 border-red-200 dark:border-red-800"
                  onClick={() => setDeleteConfirm(selected)}
                  disabled={!selected.can_delete}
                >
                  <TrashIcon className="h-4 w-4 mr-1.5" /> Supprimer
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete confirmation */}
      <ConfirmModal
        open={!!deleteConfirm}
        tone="rose"
        title="Supprimer la communauté ?"
        body={
          <>
            La communauté <strong>{deleteConfirm?.name ?? ""}</strong> sera supprimée définitivement avec tous ses posts et commentaires.
            <br />
            <span className="text-[11px] text-muted-foreground">Action irréversible.</span>
          </>
        }
        confirmLabel="Supprimer"
        confirming={deleting}
        onConfirm={handleDeleteConfirm}
        onClose={() => setDeleteConfirm(null)}
      />
    </div>
  );
}
