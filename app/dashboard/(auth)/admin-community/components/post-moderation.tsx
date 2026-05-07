"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  SearchIcon,
  CheckCircleIcon,
  XCircleIcon,
  EyeOffIcon,
  TrashIcon,
  ImageIcon,
  FileTextIcon,
  VideoIcon,
  ClockIcon,
  AlertCircleIcon,
  RefreshCwIcon,
  Loader2Icon,
  ShieldCheckIcon,
  ChevronDownIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { ConfirmModal } from "@/components/confirm-modal";
import { PromptModal } from "@/components/prompt-modal";
import {
  listPosts,
  approvePost,
  rejectPost,
  hidePost,
  deletePost,
  postStatusLabel,
  postTypeLabel,
  type CommunityPost,
  type PostStatus,
  type PostType,
} from "@/lib/api/community/posts";

// ─── Visual config ────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<PostStatus, { color: string; bg: string; icon: typeof ClockIcon }> = {
  pending:  { color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-900/30", icon: ClockIcon },
  approved: { color: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-50 dark:bg-emerald-900/30", icon: CheckCircleIcon },
  rejected: { color: "text-red-600 dark:text-red-400", bg: "bg-red-50 dark:bg-red-900/30", icon: XCircleIcon },
};

const TYPE_ICON: Record<PostType, typeof ImageIcon> = {
  image: ImageIcon,
  video: VideoIcon,
  text: FileTextIcon,
};

function timeAgo(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  if (ms < 0) return "À l'instant";
  const m = Math.floor(ms / 60000);
  if (m < 1) return "À l'instant";
  if (m < 60) return `Il y a ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `Il y a ${h} h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `Il y a ${d} j`;
  return new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" });
}

// ─── Component ──────────────────────────────────────────────────────────────

const PAGE_SIZE = 30;

export function PostModeration() {
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [nextCursor, setNextCursor] = useState<string | number | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<PostStatus | "all">("all");
  const [typeFilter, setTypeFilter] = useState<PostType | "all">("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Confirmation + reason modals
  const [deleteConfirm, setDeleteConfirm] = useState<CommunityPost | null>(null);
  const [hideConfirm, setHideConfirm] = useState<CommunityPost | null>(null);
  const [rejectPrompt, setRejectPrompt] = useState<CommunityPost | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    listPosts({ limit: PAGE_SIZE })
      .then(page => {
        if (cancelled) return;
        setPosts(Array.isArray(page?.items) ? page.items : []);
        setNextCursor(page?.next_cursor ?? null);
        setHasMore(Boolean(page?.has_more));
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Erreur de chargement des posts");
      })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [reloadKey]);

  const loadMore = async () => {
    if (loadingMore || !hasMore || nextCursor === null) return;
    setLoadingMore(true);
    try {
      const page = await listPosts({ limit: PAGE_SIZE, cursor: nextCursor });
      setPosts(prev => {
        const seen = new Set(prev.map(p => p.uuid));
        return [...prev, ...(page.items ?? []).filter(p => !seen.has(p.uuid))];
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

  // Client-side filter — the public /posts endpoint doesn't expose status/type
  // filters, so we paginate broadly and filter here.
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter(p => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (typeFilter !== "all" && p.type !== typeFilter) return false;
      if (q) {
        const haystack = `${p.caption ?? ""} ${p.text ?? ""}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [posts, search, statusFilter, typeFilter]);

  // Status counts for the filter pills
  const statusCounts = useMemo(() => {
    const c: Record<PostStatus, number> = { pending: 0, approved: 0, rejected: 0 };
    for (const p of posts) c[p.status]++;
    return c;
  }, [posts]);

  const updateLocal = (id: string, patch: Partial<CommunityPost>) => {
    setPosts(prev => prev.map(p => p.uuid === id ? { ...p, ...patch } : p));
  };

  const handleApprove = async (p: CommunityPost) => {
    setBusyId(p.uuid);
    try {
      const updated = await approvePost(p.uuid);
      updateLocal(p.uuid, updated);
      toast.success("Post approuvé");
    } catch (err) {
      toast.error("Échec de l'approbation", { description: err instanceof Error ? err.message : "Erreur inconnue" });
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectWithReason = async (p: CommunityPost, reason: string) => {
    setBusyId(p.uuid);
    try {
      const updated = await rejectPost(p.uuid, reason || undefined);
      updateLocal(p.uuid, updated);
      toast.success("Post rejeté", { description: reason || undefined });
      setRejectPrompt(null);
    } catch (err) {
      toast.error("Échec du rejet", { description: err instanceof Error ? err.message : "Erreur inconnue" });
    } finally {
      setBusyId(null);
    }
  };

  const handleHideConfirm = async () => {
    if (!hideConfirm) return;
    const p = hideConfirm;
    setBusyId(p.uuid);
    try {
      await hidePost(p.uuid);
      updateLocal(p.uuid, { status: "rejected" });
      toast.success("Post masqué");
    } catch (err) {
      toast.error("Échec du masquage", { description: err instanceof Error ? err.message : "Erreur inconnue" });
    } finally {
      setBusyId(null);
      setHideConfirm(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteConfirm) return;
    const p = deleteConfirm;
    setBusyId(p.uuid);
    try {
      await deletePost(p.uuid);
      setPosts(prev => prev.filter(x => x.uuid !== p.uuid));
      toast.success("Post supprimé");
    } catch (err) {
      toast.error("Échec de la suppression", { description: err instanceof Error ? err.message : "Erreur inconnue" });
    } finally {
      setBusyId(null);
      setDeleteConfirm(null);
    }
  };

  // ─── Loading / error ───────────────────────────────────────────────────────
  if (loading && posts.length === 0) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-16 rounded-xl" />
        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
      </div>
    );
  }

  if (error && posts.length === 0) {
    return (
      <Card className="border-rose-500/30">
        <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
          <AlertCircleIcon className="h-10 w-10 text-rose-500" />
          <p className="text-sm font-medium">Impossible de charger les posts</p>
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
      {/* Status pills (clickable filter) */}
      <div className="flex flex-wrap gap-2">
        {([
          { id: "all" as const, label: "Tous", count: posts.length, tone: "" },
          { id: "pending" as const, label: "En attente", count: statusCounts.pending, tone: "amber" },
          { id: "approved" as const, label: "Approuvés", count: statusCounts.approved, tone: "emerald" },
          { id: "rejected" as const, label: "Rejetés", count: statusCounts.rejected, tone: "rose" },
        ]).map(opt => {
          const active = statusFilter === opt.id;
          return (
            <button
              key={opt.id}
              onClick={() => setStatusFilter(opt.id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? "border-foreground bg-foreground text-background"
                  : "bg-background hover:bg-muted/40"
              }`}
            >
              {opt.label}
              <span className={`rounded-full px-1.5 text-[10px] tabular-nums ${active ? "bg-background/20" : "bg-muted"}`}>
                {opt.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filters row */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher dans le contenu..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as PostType | "all")}>
          <SelectTrigger className="w-[140px]"><SelectValue placeholder="Type" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous types</SelectItem>
            <SelectItem value="text">Texte</SelectItem>
            <SelectItem value="image">Image</SelectItem>
            <SelectItem value="video">Vidéo</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="ghost" size="sm" onClick={() => setReloadKey(k => k + 1)} className="ml-auto gap-1.5">
          <RefreshCwIcon className="h-3.5 w-3.5" />
          Actualiser
        </Button>
      </div>

      {/* Posts list */}
      <div className="space-y-3">
        {filtered.map((post, i) => {
          const status = STATUS_CONFIG[post.status];
          const StatusIcon = status.icon;
          const TypeIcon = TYPE_ICON[post.type];
          const isBusy = busyId === post.uuid;
          const content = post.caption || post.text || "(Pas de contenu textuel)";

          return (
            <motion.div
              key={post.uuid}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
            >
              <Card className="border-0 shadow-sm overflow-hidden">
                <CardContent className="p-4 space-y-3">
                  {/* Header row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className="gap-1 capitalize">
                        <TypeIcon className="h-3 w-3" />
                        {postTypeLabel(post.type)}
                      </Badge>
                      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${status.bg} ${status.color}`}>
                        <StatusIcon className="h-3 w-3" />
                        {postStatusLabel(post.status)}
                      </span>
                      {post.community_id && (
                        <Badge variant="outline" className="text-[10px]">
                          Communauté #{post.community_id}
                        </Badge>
                      )}
                      {(post.report_count ?? 0) > 0 && (
                        <Badge className="gap-1 bg-red-500/10 text-red-600 border-red-500/30 text-[10px]">
                          {post.report_count} signalement{post.report_count! > 1 ? "s" : ""}
                        </Badge>
                      )}
                    </div>
                    <span className="text-[11px] text-muted-foreground shrink-0">{timeAgo(post.created_at)}</span>
                  </div>

                  {/* Author + content */}
                  <div className="flex items-start gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-purple-600 text-white text-xs font-bold">
                      U
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-muted-foreground">Auteur #{post.user_id}</p>
                      <p className="text-sm mt-1 leading-relaxed line-clamp-3">{content}</p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t">
                    {post.status !== "approved" && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs text-emerald-600 border-emerald-200 hover:bg-emerald-50 dark:border-emerald-800 dark:hover:bg-emerald-950/30"
                        onClick={() => handleApprove(post)}
                        disabled={isBusy}
                      >
                        {isBusy ? <Loader2Icon className="h-3.5 w-3.5 mr-1 animate-spin" /> : <CheckCircleIcon className="h-3.5 w-3.5 mr-1" />}
                        Approuver
                      </Button>
                    )}
                    {post.status !== "rejected" && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        onClick={() => setRejectPrompt(post)}
                        disabled={isBusy}
                      >
                        <XCircleIcon className="h-3.5 w-3.5 mr-1" />
                        Rejeter
                      </Button>
                    )}
                    {post.status === "approved" && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs text-amber-600 border-amber-200 hover:bg-amber-50 dark:border-amber-800 dark:hover:bg-amber-950/30"
                        onClick={() => setHideConfirm(post)}
                        disabled={isBusy}
                      >
                        <EyeOffIcon className="h-3.5 w-3.5 mr-1" />
                        Masquer
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 ml-auto"
                      onClick={() => setDeleteConfirm(post)}
                      disabled={isBusy}
                    >
                      <TrashIcon className="h-3.5 w-3.5 mr-1" />
                      Supprimer
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}

        {!loading && filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed py-16 text-center">
            <ShieldCheckIcon className="h-10 w-10 text-emerald-500/30 mb-3" />
            <p className="text-sm font-medium">
              {posts.length === 0 ? "Aucun post à modérer" : "Aucun post ne correspond aux filtres"}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {posts.length === 0 ? "Tout est sous contrôle !" : "Essaie d'élargir les filtres ou la recherche"}
            </p>
          </div>
        )}
      </div>

      {/* Pagination */}
      {hasMore && (
        <div className="flex justify-center pt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadMore}
            disabled={loadingMore}
            className="gap-2"
          >
            {loadingMore ? <Loader2Icon className="h-3.5 w-3.5 animate-spin" /> : <ChevronDownIcon className="h-3.5 w-3.5" />}
            Charger plus
          </Button>
        </div>
      )}

      {/* Confirm + Prompt modals */}
      <ConfirmModal
        open={!!deleteConfirm}
        tone="rose"
        title="Supprimer définitivement ce post ?"
        body={
          <>
            Cette action est <strong>irréversible</strong>. Le post et tous ses commentaires seront perdus.
            <br />
            <span className="text-[11px] text-muted-foreground">Préfère &quot;Masquer&quot; si tu veux pouvoir restaurer plus tard.</span>
          </>
        }
        confirmLabel="Supprimer"
        confirming={!!deleteConfirm && busyId === deleteConfirm.uuid}
        onConfirm={handleDeleteConfirm}
        onClose={() => setDeleteConfirm(null)}
      />

      <ConfirmModal
        open={!!hideConfirm}
        tone="amber"
        title="Masquer ce post ?"
        body={
          <>
            Le post sera <strong>caché côté client</strong> mais conservé dans la base. Tu peux le restaurer plus tard depuis la modération.
          </>
        }
        confirmLabel="Masquer"
        confirming={!!hideConfirm && busyId === hideConfirm.uuid}
        onConfirm={handleHideConfirm}
        onClose={() => setHideConfirm(null)}
      />

      <PromptModal
        open={!!rejectPrompt}
        title="Rejeter ce post"
        description="Indique la raison — l'auteur peut être notifié et ça reste dans l'audit."
        inputLabel="Raison du rejet"
        placeholder="Ex: hors-sujet, contenu de mauvaise qualité, doublon…"
        tone="violet"
        confirmLabel="Rejeter"
        submitting={!!rejectPrompt && busyId === rejectPrompt.uuid}
        onSubmit={(reason) => { if (rejectPrompt) void handleRejectWithReason(rejectPrompt, reason); }}
        onClose={() => setRejectPrompt(null)}
      />
    </div>
  );
}
