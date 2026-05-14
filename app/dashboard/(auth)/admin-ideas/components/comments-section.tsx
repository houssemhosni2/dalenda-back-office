"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  Loader2,
  MessageSquare,
  RotateCcw,
  Send,
  Shield,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  adminIdeasService,
  getCurrentAdminUuid,
  type CommentDTO,
} from "@/lib/services/admin-ideas-service";

interface CommentsSectionProps {
  ideaId: string;
  /** Author UUIDs that should be badged as "Admin" in the UI. */
  adminAuthorIds?: string[];
}

// Format a UTC ISO timestamp into a short relative label ("Il y a 2h").
// Avoid the `Intl.RelativeTimeFormat` API hassle — comments don't need
// minute-level precision in admin moderation.
function relTime(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diffMs = Date.now() - then;
  const diffMin = Math.round(diffMs / 60000);
  if (diffMin < 1) return "à l'instant";
  if (diffMin < 60) return `il y a ${diffMin} min`;
  const diffH = Math.round(diffMin / 60);
  if (diffH < 24) return `il y a ${diffH}h`;
  const diffD = Math.round(diffH / 24);
  if (diffD < 30) return `il y a ${diffD}j`;
  return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

function initialsFor(authorId: string): string {
  // No directory lookup yet — fall back to the first two hex chars of the
  // UUID. Stable per author, good enough for moderation context.
  return authorId.slice(0, 2).toUpperCase();
}

export function CommentsSection({ ideaId, adminAuthorIds = [] }: CommentsSectionProps) {
  const [comments, setComments] = useState<CommentDTO[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  // Composer state — top-level (parent_id undefined) vs replying to a comment.
  const [newText, setNewText] = useState("");
  const [replyTo, setReplyTo] = useState<CommentDTO | null>(null);
  const [posting, setPosting] = useState(false);

  // Per-comment in-flight write (delete / restore / hard delete) so we can
  // disable buttons row-by-row without one slow request locking the whole list.
  const [pendingId, setPendingId] = useState<string | null>(null);

  // Locally-tracked deletion state. The listing endpoint doesn't return
  // soft-deleted comments anymore, so the only way to see "deleted" is right
  // after the admin clicks 🗑️ — we keep the row around with a deleted badge
  // and a Restore button until the next fetch.
  const [softDeletedIds, setSoftDeletedIds] = useState<Set<string>>(new Set());

  const adminSet = new Set([...(adminAuthorIds ?? []), getCurrentAdminUuid()].filter(Boolean) as string[]);

  const fetchComments = useCallback(async () => {
    setStatus("loading");
    setError(null);
    try {
      const data = await adminIdeasService.listComments(ideaId, { limit: 50 });
      setComments(Array.isArray(data) ? data : []);
      setStatus("success");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setStatus("error");
    }
  }, [ideaId]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  const handlePost = async () => {
    const text = newText.trim();
    if (!text) { toast.error("Le commentaire est vide"); return; }
    setPosting(true);
    try {
      await adminIdeasService.createComment(ideaId, {
        text,
        ...(replyTo && { parent_id: replyTo.id }),
      });
      toast.success(replyTo ? "Réponse publiée" : "Commentaire publié");
      setNewText("");
      setReplyTo(null);
      await fetchComments();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec de la publication");
    } finally {
      setPosting(false);
    }
  };

  const handleSoftDelete = async (comment: CommentDTO) => {
    if (!window.confirm("Masquer ce commentaire ? Il sera restaurable.")) return;
    setPendingId(comment.id);
    try {
      await adminIdeasService.softDeleteComment(ideaId, comment.id);
      // Mark locally rather than immediately re-fetching: the backend may not
      // return soft-deleted comments in the next list, and we want the admin
      // to still see the row with a Restore button until they manually refresh.
      setSoftDeletedIds((prev) => new Set(prev).add(comment.id));
      toast.success("Commentaire masqué");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec du masquage");
    } finally {
      setPendingId(null);
    }
  };

  const handleRestore = async (comment: CommentDTO) => {
    setPendingId(comment.id);
    try {
      await adminIdeasService.restoreComment(ideaId, comment.id);
      setSoftDeletedIds((prev) => {
        const next = new Set(prev);
        next.delete(comment.id);
        return next;
      });
      toast.success("Commentaire restauré");
      await fetchComments();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec de la restauration");
    } finally {
      setPendingId(null);
    }
  };

  const handleHardDelete = async (comment: CommentDTO) => {
    if (!window.confirm("Supprimer DÉFINITIVEMENT ce commentaire ?\n\nCette action est irréversible.")) return;
    setPendingId(comment.id);
    try {
      await adminIdeasService.hardDeleteComment(ideaId, comment.id);
      // Drop it from the local tree entirely.
      setComments((prev) => removeCommentDeep(prev, comment.id));
      setSoftDeletedIds((prev) => {
        const next = new Set(prev);
        next.delete(comment.id);
        return next;
      });
      toast.success("Commentaire supprimé définitivement");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec de la suppression définitive");
    } finally {
      setPendingId(null);
    }
  };

  // Recursive renderer — handles nested replies up to whatever depth the
  // backend returns. We indent each reply level by an extra ml-9.
  const renderComment = (comment: CommentDTO, depth = 0): React.ReactNode => {
    const isAdminAuthor = adminSet.has(comment.author_id);
    const isDeleted = softDeletedIds.has(comment.id);
    const isPending = pendingId === comment.id;

    return (
      <motion.div
        key={comment.id}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        className={`${depth > 0 ? "ml-9" : ""} ${isDeleted ? "opacity-60" : ""}`}
      >
        <div className={`flex gap-3 ${isAdminAuthor ? "bg-primary/5 rounded-lg p-3 border border-primary/10" : "p-1"}`}>
          <Avatar className="h-7 w-7 shrink-0">
            <AvatarFallback className={`text-[10px] ${isAdminAuthor ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
              {initialsFor(comment.author_id)}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-0.5 flex-wrap">
              <span className="text-xs font-mono text-muted-foreground truncate max-w-[120px]" title={comment.author_id}>
                {comment.author_id.slice(0, 8)}…
              </span>
              {isAdminAuthor && (
                <Badge variant="outline" className="text-[8px] px-1 py-0 bg-primary/10 text-primary border-primary/20 gap-0.5">
                  <Shield className="h-2.5 w-2.5" /> Admin
                </Badge>
              )}
              {isDeleted && (
                <Badge variant="outline" className="text-[8px] px-1 py-0 bg-red-500/10 text-red-600 border-red-500/20">
                  Masqué
                </Badge>
              )}
              <span className="text-[10px] text-muted-foreground">{relTime(comment.created_at)}</span>
            </div>
            <p className={`text-sm ${isDeleted ? "line-through text-muted-foreground/60" : "text-foreground/90"} whitespace-pre-wrap`}>
              {comment.text}
            </p>

            <div className="mt-1 flex items-center gap-1 flex-wrap">
              {!isDeleted && (
                <button
                  type="button"
                  onClick={() => { setReplyTo(comment); }}
                  className="text-[10px] text-muted-foreground hover:text-primary transition-colors"
                >
                  Répondre
                </button>
              )}
            </div>
          </div>

          <div className="flex items-start gap-1 shrink-0">
            {isDeleted ? (
              <>
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleRestore(comment)} disabled={isPending} title="Restaurer">
                  {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <RotateCcw className="h-3 w-3 text-emerald-600" />}
                </Button>
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleHardDelete(comment)} disabled={isPending} title="Supprimer définitivement">
                  <Trash2 className="h-3 w-3 text-destructive" />
                </Button>
              </>
            ) : (
              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleSoftDelete(comment)} disabled={isPending} title="Masquer">
                {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3 text-muted-foreground" />}
              </Button>
            )}
          </div>
        </div>

        {comment.replies && comment.replies.length > 0 && (
          <div className="mt-2 space-y-2">
            {comment.replies.map((child) => renderComment(child, depth + 1))}
          </div>
        )}
      </motion.div>
    );
  };

  const totalCount = countCommentsDeep(comments);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <MessageSquare className="h-4 w-4 text-muted-foreground" />
          Commentaires
          {status === "success" && <span className="text-muted-foreground">({totalCount})</span>}
          {status === "loading" && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {status === "error" && (
          <div className="rounded-md border border-amber-500/30 bg-amber-50/60 dark:bg-amber-950/20 p-2 text-xs text-amber-700 dark:text-amber-400">
            Erreur API · {error}
          </div>
        )}

        {status === "success" && comments.length === 0 && (
          <p className="text-xs text-muted-foreground text-center py-4">Aucun commentaire pour l&apos;instant.</p>
        )}

        {comments.length > 0 && (
          <div className="space-y-3">
            {comments.map((c) => renderComment(c))}
          </div>
        )}

        {/* Composer */}
        <div className="pt-2 border-t space-y-2">
          {replyTo && (
            <div className="flex items-center justify-between gap-2 rounded-md bg-muted/40 px-2 py-1.5 text-[11px]">
              <span className="text-muted-foreground">
                Réponse à <span className="font-mono">{replyTo.author_id.slice(0, 8)}…</span> · &quot;{replyTo.text.slice(0, 40)}{replyTo.text.length > 40 ? "…" : ""}&quot;
              </span>
              <button
                type="button"
                onClick={() => setReplyTo(null)}
                className="text-muted-foreground hover:text-foreground"
                aria-label="Annuler la réponse"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          )}
          <Textarea
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                handlePost();
              }
            }}
            placeholder={replyTo ? "Tape ta réponse…" : "Ajouter un commentaire admin (Ctrl+Entrée pour envoyer)…"}
            disabled={posting}
            className="min-h-[60px] resize-none"
          />
          <div className="flex justify-end">
            <Button size="sm" className="gap-1.5" onClick={handlePost} disabled={posting || !newText.trim()}>
              {posting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              {replyTo ? "Répondre" : "Commenter"}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ── helpers ─────────────────────────────────────────────────────────────────

function countCommentsDeep(list: CommentDTO[]): number {
  let total = 0;
  for (const c of list) {
    total += 1;
    if (c.replies && c.replies.length > 0) total += countCommentsDeep(c.replies);
  }
  return total;
}

function removeCommentDeep(list: CommentDTO[], id: string): CommentDTO[] {
  return list
    .filter((c) => c.id !== id)
    .map((c) => (c.replies && c.replies.length > 0
      ? { ...c, replies: removeCommentDeep(c.replies, id) }
      : c));
}
